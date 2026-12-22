import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Linking, Pressable, ScrollView, Text, View } from 'react-native';
import { useFocusEffect, useNavigation, useRoute, type RouteProp } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Bell, Clock, ListChecks, MessageCircle, Phone, Users, type LucideIcon } from 'lucide-react-native';
import { pedir, supabase } from '../../config/supabase';
import type { NavRep, PestanasRep } from '../../navegacion/tipos';
import { ajustarDesfase, esPosicionVieja } from '../../servicios/gps';
import { viaje } from '../../servicios/viaje';
import { esp, fuentes, margen, radio, sombra, useTema } from '../../tema';
import type { Coordenada, Parada, PosicionViaje, RutaRepresentante } from '../../tipos';
import {
    ALTO_BARRA, Avatar, BannerAlerta, Boton, Esqueleto, EstadoError, EstadoVacio, MapaRecorrido, SelectorHijo, Texto,
    useNotificador,
} from '../../ui';
import { distanciaM, distanciaTexto, hhmm, hora } from '../../utils';
import { colorDe, colorTono, conductorDe, estadoNino, opcionesHijos } from './partes/ninos';
import { useResumen } from '../../hooks/useResumen';

const ALARMAS = [
  { metros: 1000, clave: '1km', titulo: 'La buseta está a menos de 1 km', prepara: 'Prepara a', luego: ' Te avisamos otra vez a 500 m.' },
  { metros: 500, clave: '500m', titulo: 'La buseta está a menos de 500 m', prepara: 'Sal con', luego: '' },
] as const;
type Alarma = (typeof ALARMAS)[number];

function elegirRuta(rutas: RutaRepresentante[], hijo: string | null): RutaRepresentante | null {
  const mias = rutas.filter((r) => r.runs_today && r.children.some((n) => !hijo || n.student_id === hijo));
  return (
    mias.find((r) => r.trip && r.trip.status !== 'finished') ??
    mias.find((r) => !r.trip && !r.cancellation) ??
    mias[mias.length - 1] ??
    rutas.find((r) => r.children.some((n) => !hijo || n.student_id === hijo)) ??
    null
  );
}

export default function Mapa() {
  const { c, oscuro } = useTema();
  const bordes = useSafeAreaInsets();
  const navegacion = useNavigation<NavRep>();
  const notificador = useNotificador();
  const parametros = useRoute<RouteProp<PestanasRep, 'Mapa'>>().params;
  const { datos, cargando, error, recargar } = useResumen(true);
  const [hijoSel, setHijoSel] = useState<string | null>(parametros?.estudianteId ?? null);
  const [paradas, setParadas] = useState<Parada[]>([]);
  const [buseta, setBuseta] = useState<(Coordenada & { cuando: string }) | null>(null);
  const [alarma, setAlarma] = useState<Alarma | null>(null);
  const [ahora, setAhora] = useState(() => Date.now());
  const [altoHoja, setAltoHoja] = useState(0);
  const desfase = useRef<number | null>(null);
  const alarmasRevisadas = useRef(new Set<string>());

  useEffect(() => {
    if (parametros?.estudianteId) setHijoSel(parametros.estudianteId);
  }, [parametros?.estudianteId]);

  const hijos = datos?.children ?? [];
  const porId = useMemo(() => Object.fromEntries(hijos.map((h, i) => [h.id, { h, i }])), [hijos]);
  const ruta = useMemo(() => elegirRuta(datos?.routes ?? [], hijoSel), [datos, hijoSel]);
  const viajeId = ruta?.trip?.id ?? null;
  const enVivo = !!ruta?.trip && ruta.trip.status !== 'finished';
  const ninos = useMemo(() => (ruta?.children ?? []).filter((n) => !hijoSel || n.student_id === hijoSel), [ruta, hijoSel]);
  const otros = useMemo(
    () => (hijoSel ? [] : hijos.filter((h) => ruta && !ruta.children.some((n) => n.student_id === h.id))),
    [hijos, ruta, hijoSel],
  );

  const rutaId = ruta?.id;
  useEffect(() => {
    if (!rutaId) {
      setParadas([]);
      return;
    }
    let vivo = true;
    pedir<Parada[]>(supabase.rpc('paradas_de_ruta', { p_route: rutaId }))
      .then((p) => { if (vivo) setParadas(p ?? []); })
      .catch(() => {});
    return () => { vivo = false; };
  }, [rutaId]);

  useFocusEffect(
    useCallback(() => {
      setBuseta(null);
      desfase.current = null;
      if (!viajeId) return;
      let vivo = true;
      let cuando = 0;
      const mostrar = (p: PosicionViaje) => {
        const t = new Date(p.recorded_at).getTime();
        if (!vivo || t < cuando) return; // nunca retroceder a una posición anterior
        cuando = t;
        setBuseta({ latitude: p.latitude, longitude: p.longitude, cuando: p.recorded_at });
        setAhora(Date.now());
      };
      const consultar = () => {
        viaje.ultimaPosicion(viajeId).then((p) => { if (p) mostrar(p); }).catch(() => {});
      };
      consultar();
      const reloj = setInterval(() => {
        setAhora(Date.now());
        if (cuando && esPosicionVieja(new Date(cuando).toISOString(), Date.now(), desfase.current)) consultar();
      }, 15000);
      const cancelar = viaje.suscribir(viajeId, {
        onPosicion: (p) => {
          desfase.current = ajustarDesfase(desfase.current, p.recorded_at, Date.now());
          mostrar(p);
        },
        onViaje: () => recargar(),
      });
      return () => { vivo = false; clearInterval(reloj); cancelar(); };
    }, [viajeId, recargar]),
  );

  const misParadas = useMemo(() => paradas.filter((p) => p.student_id && ninos.some((n) => n.student_id === p.student_id)), [paradas, ninos]);
  const objetivo = useMemo(() => {
    if (!ruta) return null;
    const pendiente = ninos.find((n) => !n.absent && (ruta.direction === 'pickup' ? n.status === 'pending' || n.status === 'near' : n.status !== 'delivered'));
    return pendiente ? misParadas.find((p) => p.student_id === pendiente.student_id && p.latitude != null) ?? null : null;
  }, [ruta, ninos, misParadas]);

  const casa = useMemo(() => (objetivo ? { latitude: objetivo.latitude as number, longitude: objetivo.longitude as number } : null), [objetivo]);
  const vieja = !!buseta && esPosicionVieja(buseta.cuando, ahora, desfase.current);
  const metros = buseta && casa ? distanciaM(buseta, casa) : null;

  useEffect(() => {
    if (!viajeId || !enVivo || metros == null || vieja) return; // con un dato viejo no se avisa cercanía
    const indice = ALARMAS.reduce((hallada, a, i) => (metros <= a.metros ? i : hallada), -1);
    if (indice < 0) return;
    const etapa = ALARMAS[indice];
    const clave = `bsl_alarma_${viajeId}_${etapa.clave}`;
    if (alarmasRevisadas.current.has(clave)) return;
    ALARMAS.slice(0, indice + 1).forEach((a) => alarmasRevisadas.current.add(`bsl_alarma_${viajeId}_${a.clave}`));
    AsyncStorage.getItem(clave)
      .then((ya) => {
        if (ya) return;
        ALARMAS.slice(0, indice + 1).forEach((a) => AsyncStorage.setItem(`bsl_alarma_${viajeId}_${a.clave}`, '1').catch(() => {}));
        setAlarma(etapa);
      })
      .catch(() => {});
  }, [viajeId, enVivo, metros, vieja]);

  useEffect(() => { setAlarma(null); }, [viajeId]);

  const conductor = ruta ? conductorDe(ruta) : null;
  const fondoHoja = ALTO_BARRA + bordes.bottom + 8;
  const pausado = ruta?.trip?.status === 'paused';
  const nombresPendientes = ninos.filter((n) => !n.absent).map((n) => porId[n.student_id]?.h.name).filter(Boolean).join(' y ') || 'tu hijo';
  const abrir = (url: string) => Linking.openURL(url).catch(() => notificador.mostrar('No se pudo abrir la aplicación', { tipo: 'error' }));

  const chipFlotante = (contenido: React.ReactNode) => (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 30, paddingHorizontal: 10, borderRadius: 10, backgroundColor: c.superficie, flexShrink: 1, ...sombra(c, 2) }}>
      {contenido}
    </View>
  );

  return (
    <View style={{ flex: 1, backgroundColor: c.fondo }}>
      <StatusBar style={oscuro ? 'light' : 'dark'} />

      {cargando && !datos ? (
        <View style={{ flex: 1, padding: margen, paddingTop: bordes.top + margen, gap: esp.md }}>
          <Esqueleto alto={280} redondeo={radio.grande} />
          <Esqueleto alto={120} redondeo={radio.grande} />
        </View>
      ) : error && !datos ? (
        <View style={{ flex: 1, justifyContent: 'center' }}>
          <EstadoError titulo="No pudimos cargar el mapa" texto="Revisa tu conexión a internet y vuelve a intentar." onReintentar={() => recargar(true)} onSoporte={() => navegacion.navigate('Soporte')} />
        </View>
      ) : !ruta ? (
        <View style={{ flex: 1, justifyContent: 'center' }}>
          <EstadoVacio
            icono={Users}
            titulo={hijos.length === 0 ? 'Vincula a tu hijo' : 'Sin ruta asignada'}
            texto={hijos.length === 0 ? 'Con el código del chofer verás aquí la buseta en vivo.' : 'El chofer aún no agrega a tu hijo a una ruta.'}
            accion={hijos.length === 0 ? 'Vincular con un código' : undefined}
            onAccion={() => navegacion.navigate('Vincular')}
          />
        </View>
      ) : (
        <View style={{ flex: 1 }}>
          <MapaRecorrido
            paradas={paradas}
            buseta={enVivo ? buseta : null}
            busetaVieja={vieja}
            margenes={{ top: bordes.top + 56, bottom: altoHoja }}
            destacadas={misParadas.map((p) => p.stop_id)}
            seguir={enVivo}
            enfocar={casa}
            redondeado={false}
          />

          <View pointerEvents="box-none" style={{ position: 'absolute', left: 16, right: 16, top: bordes.top + 8, gap: 10 }}>
            {alarma ? (
              <View
                accessibilityRole="alert"
                style={{ flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: c.alertaSuave, borderRadius: radio.tarjeta, paddingVertical: 10, paddingLeft: 14, paddingRight: 6, ...sombra(c, 2) }}
              >
                <Bell size={20} color={c.alerta} strokeWidth={2.2} />
                <View style={{ flex: 1 }}>
                  <Text maxFontSizeMultiplier={1.3} style={{ fontFamily: 'Inter_700Bold', fontSize: 14, lineHeight: 19, color: c.alertaTinta }}>{alarma.titulo}</Text>
                  <Text maxFontSizeMultiplier={1.3} style={{ fontFamily: fuentes.medio, fontSize: 12.5, lineHeight: 17, color: c.alertaTinta }}>
                    {`${alarma.prepara} ${nombresPendientes}.${alarma.luego}`}
                  </Text>
                </View>
                <Pressable
                  onPress={() => setAlarma(null)}
                  accessibilityRole="button"
                  accessibilityLabel="Entendido, cerrar el aviso"
                  hitSlop={4}
                  style={({ pressed }) => ({ minHeight: 44, paddingHorizontal: 10, justifyContent: 'center', borderRadius: 10, opacity: pressed ? 0.6 : 1 })}
                >
                  <Text maxFontSizeMultiplier={1.2} style={{ fontFamily: 'Inter_700Bold', fontSize: 13.5, color: c.alertaTinta }}>Entendido</Text>
                </Pressable>
              </View>
            ) : null}
            {error ? <BannerAlerta tipo="aviso" titulo="Sin conexión" texto={buseta ? `Última posición conocida a las ${hora(buseta.cuando)}` : 'Mostramos lo último que cargó.'} /> : null}
            {hijos.length > 1 ? <SelectorHijo hijos={opcionesHijos(hijos)} seleccionado={hijoSel} onSeleccionar={setHijoSel} sobreCabecera={false} /> : null}
            {enVivo ? (
              <View pointerEvents="none" style={{ flexDirection: 'row' }}>
                {chipFlotante(
                  <>
                    <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: pausado || vieja ? c.alerta : buseta ? c.exito : c.texto3 }} />
                    <Text maxFontSizeMultiplier={1.2} accessibilityLiveRegion="polite" style={{ fontFamily: fuentes.semi, fontSize: 13, color: vieja ? c.alertaTinta : c.texto }}>
                      {pausado ? 'En pausa' : !buseta ? 'Esperando ubicación' : vieja ? `Última ubicación a las ${hora(buseta.cuando)}` : 'En vivo'}
                    </Text>
                  </>,
                )}
              </View>
            ) : null}
          </View>

          <View
            onLayout={(e) => setAltoHoja(Math.round(e.nativeEvent.layout.height))}
            style={{
              position: 'absolute', left: 0, right: 0, bottom: 0, paddingTop: 14, paddingBottom: fondoHoja, maxHeight: '62%', backgroundColor: c.superficie,
              borderTopLeftRadius: 22, borderTopRightRadius: 22, ...sombra(c, 2),
            }}
          >
            <ScrollView contentContainerStyle={{ paddingHorizontal: 18, paddingTop: 6, paddingBottom: 4, gap: esp.md }} showsVerticalScrollIndicator={false}>
              {ruta.cancellation ? (
                <View style={{ gap: 2 }}>
                  <Texto v="seccion">Servicio cancelado hoy</Texto>
                  <Texto v="medio" color="texto2">Motivo: {ruta.cancellation.reason.toLowerCase()}.</Texto>
                </View>
              ) : !ruta.trip ? (
                <View style={{ flexDirection: 'row', gap: 12, alignItems: 'center' }}>
                  <View style={{ width: 40, height: 40, borderRadius: 12, backgroundColor: c.principalSuave, alignItems: 'center', justifyContent: 'center' }}>
                    <Clock size={20} color={c.principal} strokeWidth={2} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Texto v="seccion">El recorrido aún no inicia</Texto>
                    <Texto v="medio" color="texto2">Sale a las {hhmm(ruta.departure_time)}. Te avisaremos cuando la buseta salga.</Texto>
                  </View>
                </View>
              ) : ruta.trip.status === 'finished' ? (
                <View style={{ gap: 2 }}>
                  <Texto v="seccion">Recorrido terminado</Texto>
                  <Texto v="medio" color="texto2">Finalizó a las {hora(ruta.trip.finished_at)}.</Texto>
                </View>
              ) : objetivo ? (
                <View>
                  <View accessible accessibilityLabel={metros != null ? `Distancia a tu casa: ${distanciaTexto(metros)}${vieja && buseta ? `, a las ${hora(buseta.cuando)}` : ''}` : 'Esperando la ubicación de la buseta'}>
                    {metros != null ? (
                      <>
                        <Text maxFontSizeMultiplier={1.2} style={{ fontFamily: fuentes.titulo, fontSize: 40, lineHeight: 46, letterSpacing: -1.2, color: vieja ? c.texto3 : c.texto, fontVariant: ['tabular-nums'] }}>
                          {distanciaTexto(metros)}
                        </Text>
                        <Texto v="medio" color="texto2">
                          {vieja ? 'de tu casa en su última ubicación. No llegan datos nuevos.' : 'de tu casa, en línea recta'}
                        </Texto>
                      </>
                    ) : (
                      <Texto v="seccion">Esperando la ubicación de la buseta</Texto>
                    )}
                  </View>
                </View>
              ) : (
                <Texto v="medio" color="texto2">La buseta sigue su recorrido. Tus hijos ya no tienen paradas pendientes.</Texto>
              )}

              {ninos.map((n) => {
                const info = porId[n.student_id];
                const est = estadoNino(n, ruta, info?.h);
                return (
                  <View key={n.student_id} style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                    <Avatar nombre={info?.h.name} color={colorDe(info?.h, info?.i)} tam={32} />
                    <View style={{ flex: 1 }}>
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                        <Texto v="medioFuerte">{info?.h.name ?? 'Tu hijo'}</Texto>
                      </View>
                      <Texto v="nota" style={{ color: colorTono(est.tono, c) }}>{est.texto}</Texto>
                    </View>
                  </View>
                );
              })}

              {conductor ? (
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, borderTopWidth: 1, borderTopColor: c.borde, paddingTop: 12 }}>
                  <Pressable
                    onPress={() => navegacion.navigate('PerfilChofer', { chofer: conductor, sustituto: !!ruta.substitute, ruta: ruta.name })}
                    accessibilityRole="button"
                    accessibilityLabel={`Chofer ${conductor.name}. Ver su perfil`}
                    style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 48 }}
                  >
                    <Avatar nombre={conductor.name} foto={conductor.photo_url} tam={40} />
                    <View style={{ flex: 1 }}>
                      <Texto v="medioFuerte" numberOfLines={1} style={{ fontFamily: 'Inter_700Bold' }}>{conductor.name}{ruta.substitute ? ' (sustituto)' : ''}</Texto>
                      <Texto v="nota" color="texto3" numberOfLines={2} style={{ fontFamily: fuentes.medio }}>{[[conductor.vehicle, conductor.color?.toLowerCase()].filter(Boolean).join(' '), conductor.plate].filter(Boolean).join(', ')}</Texto>
                    </View>
                  </Pressable>
                  {conductor.phone ? (
                    <>
                      <BotonContacto icono={Phone} etiqueta={`Llamar a ${conductor.name}`} onPress={() => abrir(`tel:${conductor.phone}`)} />
                      <BotonContacto icono={MessageCircle} etiqueta={`Escribir a ${conductor.name} por WhatsApp`} onPress={() => abrir(`https://wa.me/${(conductor.phone ?? '').replace(/\D/g, '')}`)} />
                    </>
                  ) : null}
                </View>
              ) : null}

              {viajeId ? (
                <Boton titulo="Ver paradas del viaje" variante="fantasma" icono={ListChecks} onPress={() => navegacion.navigate('LineaTiempo', { viajeId, titulo: ruta.name })} />
              ) : null}

              {otros.length > 0 ? (
                <Texto v="nota" color="texto3">
                  {otros.map((h) => h.name).join(' y ')} {otros.length === 1 ? 'va' : 'van'} en otra buseta. Toca su nombre arriba para verla.
                </Texto>
              ) : null}
            </ScrollView>
          </View>
        </View>
      )}
    </View>
  );
}

function BotonContacto({ icono: Icono, etiqueta, onPress }: { icono: LucideIcon; etiqueta: string; onPress: () => void }) {
  const { c } = useTema();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={etiqueta}
      style={({ pressed }) => ({ width: 48, height: 48, borderRadius: 12, backgroundColor: c.superficie2, alignItems: 'center', justifyContent: 'center', opacity: pressed ? 0.7 : 1 })}
    >
      <Icono size={20} color={c.principal} strokeWidth={2} />
    </Pressable>
  );
}
