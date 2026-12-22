import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, StyleProp, View, ViewStyle } from 'react-native';
import MapView, { Marker, Polyline } from 'react-native-maps';
import { Home, LocateFixed, School } from 'lucide-react-native';
import { radio, TACTIL, useTema } from '../tema';
import type { Coordenada, Parada } from '../tipos';
import { interpolar } from '../servicios/gps';
import { distanciaM, regionDe, rumboEntre } from '../utils';
import { BusetaArriba } from './buseta';
import { useMovimientoReducido } from './movimiento';

const ESTILO_OSCURO = [
  { elementType: 'geometry', stylers: [{ color: '#1B1F29' }] },
  { elementType: 'labels.text.fill', stylers: [{ color: '#AEB4C0' }] },
  { elementType: 'labels.text.stroke', stylers: [{ color: '#101218' }] },
  { featureType: 'road', elementType: 'geometry', stylers: [{ color: '#333947' }] },
  { featureType: 'water', elementType: 'geometry', stylers: [{ color: '#17242F' }] },
  { featureType: 'poi', stylers: [{ visibility: 'off' }] },
];
const ESTILO_CLARO = [
  { elementType: 'geometry', stylers: [{ color: '#F0F1F3' }] },
  { elementType: 'labels.icon', stylers: [{ visibility: 'off' }] },
  { elementType: 'labels.text.fill', stylers: [{ color: '#5E6675' }] },
  { elementType: 'labels.text.stroke', stylers: [{ color: '#FFFFFF' }] },
  { featureType: 'road', elementType: 'geometry', stylers: [{ color: '#FFFFFF' }] },
  { featureType: 'road.highway', elementType: 'geometry', stylers: [{ color: '#E3E5EA' }] },
  { featureType: 'water', elementType: 'geometry', stylers: [{ color: '#D5E4EA' }] },
  { featureType: 'poi', stylers: [{ visibility: 'off' }] },
  { featureType: 'poi.school', elementType: 'labels.text', stylers: [{ visibility: 'on' }] },
  { featureType: 'transit', stylers: [{ visibility: 'off' }] },
];

const SALTO_M = 2000;

function MarcadorBuseta({ destino, vieja }: { destino: Coordenada; vieja: boolean }) {
  const reducido = useMovimientoReducido();
  const [rumbo, setRumbo] = useState(0);
  const [punto, setPunto] = useState(destino);
  const visible = useRef(destino);
  const llegada = useRef(0);
  const [refrescar, setRefrescar] = useState(false);

  useEffect(() => {
    const desde = visible.current;
    const ahora = Date.now();
    const pausa = ahora - llegada.current;
    llegada.current = ahora;
    const metros = distanciaM(desde, destino);
    if (metros < 0.5) return;
    if (metros > 6) setRumbo(rumboEntre(desde, destino));
    if (reducido || metros > SALTO_M) {
      visible.current = destino;
      setPunto(destino);
      return;
    }
    const duracion = pausa > 20000 ? 1200 : Math.max(200, Math.min(pausa, 5000));
    let cuadro = 0;
    let previo = 0;
    const paso = () => {
      const t = Math.min(1, (Date.now() - ahora) / duracion);
      if (t === 1 || Date.now() - previo >= 33) {
        previo = Date.now();
        visible.current = interpolar(desde, destino, t);
        setPunto(visible.current);
      }
      if (t < 1) cuadro = requestAnimationFrame(paso);
    };
    cuadro = requestAnimationFrame(paso);
    return () => cancelAnimationFrame(cuadro);
  }, [destino.latitude, destino.longitude, reducido]); // eslint-disable-line react-hooks/exhaustive-deps

  // El mapa nativo guarda una foto del marcador: hay que pedirle otra cuando gira o cambia de color.
  useEffect(() => {
    setRefrescar(true);
    const t = setTimeout(() => setRefrescar(false), 600);
    return () => clearTimeout(t);
  }, [vieja, rumbo]);

  return (
    <Marker coordinate={punto} anchor={{ x: 0.5, y: 0.5 }} tracksViewChanges={refrescar} title="Buseta" zIndex={10}>
      <View style={{ width: 54, height: 54, transform: [{ rotate: `${rumbo}deg` }] }}>
        <BusetaArriba tam={54} apagada={vieja} />
      </View>
    </Marker>
  );
}

interface Propiedades {
  paradas?: Parada[];
  linea?: Coordenada[];
  recorrido?: Coordenada[];
  aproximacion?: Coordenada[] | null;
  buseta?: Coordenada | null;
  busetaVieja?: boolean;
  margenes?: { top: number; bottom: number };
  destacadas?: string[];
  hechas?: string[];
  alto?: number;
  seguir?: boolean;
  enfocar?: Coordenada | null;
  estilo?: StyleProp<ViewStyle>;
  redondeado?: boolean;
  interactivo?: boolean;
}

export function MapaRecorrido({
  paradas = [], linea, recorrido, aproximacion, buseta, busetaVieja, margenes, destacadas = [], hechas = [], alto, seguir, enfocar, estilo, redondeado = true, interactivo = true,
}: Propiedades) {
  const { c, oscuro } = useTema();
  const [libre, setLibre] = useState(false);
  const sigue = !!seguir && !libre;
  const referencia = useRef<MapView>(null);
  const puntos = useMemo(
    () => paradas.filter((p) => p.latitude != null && p.longitude != null).map((p) => ({ latitude: p.latitude as number, longitude: p.longitude as number })),
    [paradas],
  );
  const inicial = useMemo(() => regionDe([...puntos, ...(buseta ? [buseta] : [])]), []); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    const todos = [...puntos, ...(buseta ? [buseta] : [])];
    if (todos.length > 1 && !(sigue && buseta && enfocar)) {
      const t = setTimeout(() => referencia.current?.fitToCoordinates(todos, { edgePadding: alto && alto < 280 ? { top: 26, right: 30, bottom: 26, left: 30 } : { top: 60, right: 50, bottom: 60, left: 50 }, animated: true }), 350);
      return () => clearTimeout(t);
    }
  }, [puntos.length]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!sigue || !buseta) return;
    if (enfocar && distanciaM(buseta, enfocar) > 80) {
      const t = setTimeout(() => referencia.current?.fitToCoordinates([buseta, enfocar], { edgePadding: { top: 50, right: 50, bottom: 50, left: 50 }, animated: true }), 400);
      return () => clearTimeout(t);
    }
    referencia.current?.animateCamera({ center: buseta }, { duration: 800 });
  }, [sigue, buseta?.latitude, buseta?.longitude, enfocar?.latitude, enfocar?.longitude, margenes?.bottom]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <View style={[{ height: alto, borderRadius: redondeado ? radio.grande : 0, overflow: 'hidden', backgroundColor: c.superficie2 }, alto ? null : { flex: 1 }, estilo]}>
      <MapView
        ref={referencia}
        style={{ flex: 1 }}
        initialRegion={inicial}
        customMapStyle={oscuro ? ESTILO_OSCURO : ESTILO_CLARO}
        userInterfaceStyle={oscuro ? 'dark' : 'light'}
        toolbarEnabled={false}
        maxZoomLevel={18}
        showsCompass={false}
        showsMyLocationButton={false}
        scrollEnabled={interactivo}
        zoomEnabled={interactivo}
        rotateEnabled={false}
        mapPadding={margenes ? { top: margenes.top, right: 0, bottom: margenes.bottom, left: 0 } : undefined}
        onPanDrag={seguir && interactivo ? () => { if (!libre) setLibre(true); } : undefined}
        pitchEnabled={false}
        accessibilityLabel="Mapa del recorrido"
      >
        {linea && linea.length > 1 ? <Polyline coordinates={linea} strokeColor={c.principal} strokeWidth={6} lineCap="round" lineJoin="round" /> : null}
        {recorrido && recorrido.length > 1 ? <Polyline coordinates={recorrido} strokeColor={c.asfalto} strokeWidth={10} lineCap="round" lineJoin="round" zIndex={3} /> : null}
        {recorrido && recorrido.length > 1 ? <Polyline coordinates={recorrido} strokeColor={c.acento} strokeWidth={5} lineCap="round" lineJoin="round" zIndex={4} /> : null}
        {aproximacion && aproximacion.length > 1 ? <Polyline coordinates={aproximacion} strokeColor={c.principalFuerte} strokeWidth={5} lineDashPattern={[12, 8]} lineCap="round" lineJoin="round" zIndex={5} /> : null}
        {paradas.map((p) => {
          if (p.latitude == null || p.longitude == null) return null;
          const escuela = p.kind === 'dropoff_school' || p.kind === 'pickup_school';
          const mia = destacadas.includes(p.stop_id);
          const hecha = hechas.includes(p.stop_id);
          const fondo = hecha ? c.exito : escuela ? p.school_color ?? c.neutro : mia ? c.acento : c.superficie;
          const tinta = hecha || escuela ? '#FFFFFF' : mia ? c.sobreAcento : c.principal;
          const tam = escuela || mia ? 34 : 26;
          const Icono = escuela ? School : Home;
          return (
            <Marker
              key={p.stop_id}
              coordinate={{ latitude: p.latitude, longitude: p.longitude }}
              anchor={{ x: 0.5, y: 0.5 }}
              tracksViewChanges={false}
              title={p.label}
              description={p.street ?? undefined}
            >
              <View style={{ width: tam, height: tam, borderRadius: tam / 2, backgroundColor: fondo, borderWidth: 2.5, borderColor: escuela || mia || hecha ? '#FFFFFF' : c.principal, alignItems: 'center', justifyContent: 'center' }}>
                <Icono size={tam * 0.5} color={tinta} strokeWidth={2.4} />
              </View>
            </Marker>
          );
        })}
        {buseta ? <MarcadorBuseta destino={buseta} vieja={!!busetaVieja} /> : null}
      </MapView>
      {seguir && libre && buseta ? (
        <Pressable
          onPress={() => setLibre(false)}
          accessibilityRole="button"
          accessibilityLabel="Centrar el mapa en la buseta"
          style={({ pressed }) => ({
            position: 'absolute', right: 16, bottom: (margenes?.bottom ?? 0) + 16, width: TACTIL, height: TACTIL, borderRadius: TACTIL / 2,
            backgroundColor: c.superficie, borderWidth: 1, borderColor: c.borde, alignItems: 'center', justifyContent: 'center', opacity: pressed ? 0.7 : 1,
          })}
        >
          <LocateFixed size={22} color={c.principal} strokeWidth={2} />
        </Pressable>
      ) : null}
    </View>
  );
}
