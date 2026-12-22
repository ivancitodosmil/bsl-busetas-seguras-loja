import React, { useState } from 'react';
import { ActivityIndicator, Pressable, View } from 'react-native';
import { useRoute, type RouteProp } from '@react-navigation/native';
import { ArrowDownUp, ChevronDown, ChevronUp, Home, MapPinOff, Plus, School, X } from 'lucide-react-native';
import {
    Avatar, BannerAlerta, Boton, ChipEscuela, EsqueletoLista, EstadoError, EstadoVacio, HojaInferior, MapaRecorrido, ModalConfirmar,
    Pantalla, Tarjeta, Texto
} from '../../ui';
import { esp, fuentes, useTema } from '../../tema';
import type { PilaChofer } from '../../navegacion/tipos';
import { hhmm, mensajeError, textoSentido } from '../../utils';
import { esCasa, mismoSitio, useEditorParadas } from '../../hooks/useEditorParadas';

export default function Paradas() {
  const { rutaId } = useRoute<RouteProp<PilaChofer, 'Paradas'>>().params;
  const { c } = useTema();
  const [hoja, setHoja] = useState<'nino' | 'escuela' | null>(null);
  const [salir, setSalir] = useState(false);
  const {
    navegacion, ruta, elementos, estudiantes, escuelas, cargando, error, sucio, horas, linea, calculando,
    guardando, ida, cargar, optimizando, optimizar, cambiar, mover, agregarNino, agregarEscuela,
    ninosLibres, escuelasLibres, avisos, guardar, paradasMapa,
  } = useEditorParadas(rutaId);

  const atras = () => (sucio ? setSalir(true) : navegacion.goBack());
  return (
    <>
      <Pantalla
        titulo={`Paradas de ${ruta ? textoSentido(ruta.direction).toLowerCase() : 'la ruta'}`}
        subtitulo={ruta ? `${ruta.name}, sale ${hhmm(ruta.departure_time)}` : undefined}
        onAtras={atras}
        pie={cargando || error ? undefined : <Boton titulo="Guardar cambios" cargando={guardando} deshabilitado={elementos.length === 0} onPress={guardar} />}
      >
        {cargando ? (
          <EsqueletoLista filas={3} mapa />
        ) : error ? (
          <Tarjeta><EstadoError texto={mensajeError(error)} onReintentar={cargar} /></Tarjeta>
        ) : (
          <>
            <Tarjeta estilo={{ gap: esp.md }}>
              <View style={{ flexDirection: 'row', gap: 8 }}>
                <Boton titulo="Niño" icono={Plus} variante="secundario" estilo={{ flex: 1 }} onPress={() => setHoja('nino')} />
                <Boton titulo="Escuela" icono={Plus} variante="secundario" estilo={{ flex: 1 }} onPress={() => setHoja('escuela')} />
                <Boton
                  titulo="Optimizar"
                  icono={ArrowDownUp}
                  variante="fantasma"
                  estilo={{ flex: 1.1, paddingHorizontal: 8 }}
                  deshabilitado={elementos.length < 3}
                  cargando={optimizando}
                  onPress={optimizar}
                />
              </View>
              {elementos.some((i) => i.latitude != null) ? (
                <MapaRecorrido paradas={paradasMapa} linea={linea} alto={180} interactivo={false} />
              ) : null}
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 20 }}>
                {calculando ? <ActivityIndicator size="small" color={c.principal} /> : null}
                <Texto v="nota" color="texto2" style={{ flex: 1 }}>
                  {calculando ? 'Calculando horario…' : `${elementos.length} de 50 paradas, horario a 25 km/h por calles + 1 min por parada`}
                </Texto>
              </View>
            </Tarjeta>

            {avisos.slice(0, 4).map((a, i) => (
              <BannerAlerta
                key={i}
                tipo="aviso"
                icono={a.estudianteId ? MapPinOff : undefined}
                titulo={a.titulo}
                texto={a.texto}
                accion={a.estudianteId ? 'Ficha' : undefined}
                onAccion={a.estudianteId ? () => navegacion.navigate('FichaEstudiante', { estudianteId: a.estudianteId! }) : undefined}
              />
            ))}
            {avisos.length > 4 ? <Texto v="nota" color="alertaTinta">Y {avisos.length - 4} avisos más.</Texto> : null}

            {elementos.length === 0 ? (
              <Tarjeta>
                <EstadoVacio
                  icono={Home}
                  titulo="Esta ruta no tiene paradas"
                  texto={ida ? 'Agrega primero a los niños y luego la escuela donde bajan.' : 'Agrega la escuela donde suben y luego la casa de cada niño.'}
                  accion={ida ? 'Agregar niño' : 'Agregar escuela'}
                  onAccion={() => setHoja(ida ? 'nino' : 'escuela')}
                  compacto
                />
              </Tarjeta>
            ) : (
              <Tarjeta estilo={{ paddingVertical: esp.sm, paddingRight: esp.sm }}>
                {elementos.map((elemento, i) => {
                  const junto = mismoSitio(elementos[i - 1], elemento);
                  const casa = esCasa(elemento.kind);
                  const tipo = elemento.kind === 'pickup_home' || elemento.kind === 'pickup_school' ? 'Recogida' : 'Entrega';
                  return (
                    <View key={elemento.clave} style={{ flexDirection: 'row', gap: 10, minHeight: junto ? 56 : 76 }}>
                      <View style={{ width: 34, alignItems: 'center' }}>
                        <View style={{ width: 2, height: junto ? 14 : 12, backgroundColor: i === 0 ? 'transparent' : c.borde }} />
                        <View
                          style={{
                            width: casa ? 28 : 34, height: casa ? 28 : 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center',
                            backgroundColor: casa ? c.principalSuave : elemento.escuelaColor ?? c.neutro,
                          }}
                        >
                          {casa ? (
                            <Texto style={{ fontFamily: fuentes.titulo, fontSize: 13 }} color="principal">{i + 1}</Texto>
                          ) : (
                            <School size={17} color="#FFFFFF" strokeWidth={2.2} />
                          )}
                        </View>
                        <View style={{ width: 2, flex: 1, backgroundColor: i === elementos.length - 1 ? 'transparent' : c.borde }} />
                      </View>

                      <View style={{ flex: 1, paddingVertical: 10, gap: 3, borderTopWidth: i === 0 || junto ? 0 : 1, borderTopColor: c.borde }}>
                        {junto ? null : (
                          <>
                            <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 8 }}>
                              <Texto v="cifra" style={{ fontSize: 17, lineHeight: 22 }} color={horas[i] ? 'texto' : 'texto3'}>{horas[i] ?? '--:--'}</Texto>
                              <Texto v="fuerte" style={{ flex: 1 }} numberOfLines={1}>{elemento.etiqueta}</Texto>
                            </View>
                            <Texto v="nota" color="texto2" numberOfLines={1}>
                              {tipo}{elemento.calle ? `, ${elemento.calle}` : ''}{!casa && elemento.horaEscuela ? `, ${ida ? 'entra' : 'sale'} ${elemento.horaEscuela}` : ''}
                            </Texto>
                          </>
                        )}
                        {casa ? (
                          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: junto ? 0 : 2 }}>
                            <Avatar nombre={elemento.nombre} color={elemento.escuelaColor} tam={26} />
                            <Texto v="medioFuerte" numberOfLines={1} style={{ flexShrink: 1 }}>{elemento.nombre}</Texto>
                            <ChipEscuela nombre={elemento.escuelaCorta} color={elemento.escuelaColor} />
                          </View>
                        ) : null}
                      </View>

                      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                        <View>
                          <BotonFila icono={ChevronUp} alto={38} etiqueta={`Subir ${elemento.nombre}`} deshabilitado={i === 0} onPress={() => mover(i, -1)} />
                          <BotonFila icono={ChevronDown} alto={38} etiqueta={`Bajar ${elemento.nombre}`} deshabilitado={i === elementos.length - 1} onPress={() => mover(i, 1)} />
                        </View>
                        <BotonFila icono={X} etiqueta={`Quitar ${elemento.nombre}`} peligro onPress={() => cambiar(elementos.filter((x) => x.clave !== elemento.clave))} />
                      </View>
                    </View>
                  );
                })}
              </Tarjeta>
            )}

            <Texto v="nota" color="texto2">
              Usa las flechas para reordenar. Mínimo 1, máximo 50 paradas. {ida ? 'Cada niño sube antes de llegar a su escuela.' : 'Cada niño baja después de pasar por su escuela.'}
            </Texto>
          </>
        )}
      </Pantalla>

      <HojaInferior
        visible={hoja === 'nino'}
        onCerrar={() => setHoja(null)}
        titulo="Agregar niño"
        texto={ida ? 'Se agrega la casa donde lo recoges.' : 'Se agrega la casa donde lo dejas.'}
      >
        {ninosLibres.length === 0 ? (
          <EstadoVacio
            icono={Home}
            titulo={estudiantes.length === 0 ? 'Aún no tienes estudiantes' : 'Todos tus estudiantes ya están en esta ruta'}
            accion={estudiantes.length === 0 ? 'Registrar estudiante' : undefined}
            onAccion={() => { setHoja(null); navegacion.navigate('EditarEstudiante'); }}
            compacto
          />
        ) : (
          ninosLibres.map((e) => (
            <FilaElegir
              key={e.id}
              titulo={`${e.first_name} ${e.last_name}`.trim()}
              texto={e.grade ?? undefined}
              color={e.school?.color}
              escuela={e.school?.short_name}
              onPress={() => agregarNino(e)}
            />
          ))
        )}
      </HojaInferior>

      <HojaInferior
        visible={hoja === 'escuela'}
        onCerrar={() => setHoja(null)}
        titulo="Agregar escuela"
        texto={ida ? 'Parada de entrega: aquí bajan sus niños.' : 'Parada de recogida: aquí suben sus niños.'}
      >
        {escuelasLibres.length === 0 ? (
          <EstadoVacio
            icono={School}
            titulo={escuelas.length === 0 ? 'Aún no tienes escuelas' : 'Todas tus escuelas ya están en esta ruta'}
            accion={escuelas.length === 0 ? 'Registrar escuela' : undefined}
            onAccion={() => { setHoja(null); navegacion.navigate('EditarEscuela'); }}
            compacto
          />
        ) : (
          escuelasLibres.map((e) => (
            <FilaElegir
              key={e.id}
              titulo={e.name}
              texto={`${ida ? 'Entrada' : 'Salida'} ${hhmm(ida ? e.entry_time : e.exit_time)}`}
              color={e.color}
              esEscuela
              onPress={() => { agregarEscuela(e); setHoja(null); }}
            />
          ))
        )}
      </HojaInferior>

      <ModalConfirmar
        visible={salir}
        titulo="¿Salir sin guardar?"
        mensaje="Perderás los cambios en el orden de las paradas."
        confirmar="Salir"
        cancelar="Seguir editando"
        peligro
        onConfirmar={() => { setSalir(false); navegacion.goBack(); }}
        onCancelar={() => setSalir(false)}
      />
    </>
  );
}

function BotonFila({
  icono: Icono, etiqueta, onPress, deshabilitado, peligro, alto = 48,
}: { icono: typeof ChevronUp; etiqueta: string; onPress: () => void; deshabilitado?: boolean; peligro?: boolean; alto?: number }) {
  const { c } = useTema();
  return (
    <Pressable
      onPress={deshabilitado ? undefined : onPress}
      disabled={deshabilitado}
      accessibilityRole="button"
      accessibilityLabel={etiqueta}
      accessibilityState={{ disabled: !!deshabilitado }}
      android_ripple={{ color: 'rgba(128,128,128,0.2)', borderless: true, radius: 22 }}
      style={{ width: 44, height: alto, alignItems: 'center', justifyContent: 'center', opacity: deshabilitado ? 0.25 : 1 }}
    >
      <Icono size={20} color={peligro ? c.peligroTinta : c.texto2} strokeWidth={2} />
    </Pressable>
  );
}

function FilaElegir({
  titulo, texto, color, escuela, esEscuela, onPress,
}: { titulo: string; texto?: string; color?: string | null; escuela?: string | null; esEscuela?: boolean; onPress: () => void }) {
  const { c } = useTema();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`Agregar ${titulo}`}
      android_ripple={{ color: 'rgba(128,128,128,0.15)' }}
      style={{ flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 60, paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: c.borde }}
    >
      {esEscuela ? (
        <View style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: color ?? c.neutro, alignItems: 'center', justifyContent: 'center' }}>
          <School size={19} color="#FFFFFF" strokeWidth={2.2} />
        </View>
      ) : (
        <Avatar nombre={titulo} color={color} tam={40} />
      )}
      <View style={{ flex: 1, gap: 2 }}>
        <Texto v="fuerte">{titulo}</Texto>
        {texto ? <Texto v="nota" color="texto2">{texto}</Texto> : null}
      </View>
      {escuela ? <ChipEscuela nombre={escuela} color={color} /> : null}
      <Plus size={20} color={c.principal} strokeWidth={2.2} />
    </Pressable>
  );
}
