import React from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { useRoute, type RouteProp } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { useKeepAwake } from 'expo-keep-awake';
import {
    ArrowLeft, CircleCheck, Flag, Navigation, Pause, Play, School,
    SkipForward
} from 'lucide-react-native';
import {
    BannerAlerta, BannerSinConexion, Boton, BotonIcono, EsqueletoLista, EstadoError, HojaInferior,
    MapaRecorrido, ModalConfirmar, Tarjeta, Texto
} from '../../ui';
import { esp, fuentes, margen, radio, sombra, TACTIL_CONDUCCION, useTema, EnCabecera } from '../../tema';
import { MENSAJES_FIJOS } from '../../servicios/chofer';
import { RADIO_ENTREGA_M, RADIO_ESCUELA_M } from '../../servicios/viaje';
import type { PilaChofer } from '../../navegacion/tipos';
import { distanciaTexto, hora, listaNombres } from '../../utils';
import { type TipoMarca, esEscuela, useRecorridoActivo } from '../../hooks/useRecorridoActivo';
import { BotonHecho, FilaNino, SelloAusente } from './partes/FilaNino';
import { ListaParadas } from './partes/ListaParadas';

export default function RutaActiva() {
  useKeepAwake();
  const { c, oscuro } = useTema();
  const bordes = useSafeAreaInsets();
  const { viajeId } = useRoute<RouteProp<PilaChofer, 'RutaActiva'>>().params;
  const {
    navegacion, notificador, choferSesion, bajoConsumo, viajeActual, ruta, falla, estado, saltadas,
    setSaltadas, retraso, pos, conectado, pendientes, sinPermiso, hojaEscuela, setHojaEscuela, hojaPausa,
    setHojaPausa, confirmarFin, setConfirmarFin, finalizando, forzar, setForzar, deshacerDe, setDeshacerDe,
    enviando, cargar, ida, paradas, grupos, tiene, entregado, aBordo, ninosDeEscuela, ninosDeGrupo,
    grupoHecho, hechas, proxima, puntoProxima, metros, aproximacion, deshacer, marcar, entregarEnCasa,
    confirmarTodos, navegar, enviarMensaje, pausar, reanudar, finalizar, salir,
  } = useRecorridoActivo(viajeId);

  const indicador = !conectado
    ? { texto: `Sin conexión${pendientes ? `, ${pendientes} ${pendientes === 1 ? 'pendiente' : 'pendientes'}` : ''}`, color: c.alerta }
    : sinPermiso
      ? { texto: 'Sin permiso de ubicación', color: c.peligro }
      : estado === 'paused'
        ? { texto: 'En pausa', color: c.alerta }
        : { texto: bajoConsumo ? 'Transmitiendo tu ubicación cada 15 s' : 'Transmitiendo tu ubicación', color: c.exito };
  const tituloTarjeta = (t: string) => (
    <Text accessibilityRole="header" maxFontSizeMultiplier={1.3} style={{ fontFamily: fuentes.titulo, fontSize: 14, color: c.texto2, marginBottom: 4 }}>{t}</Text>
  );

  const accionesProxima = () => {
    if (!proxima) return null;
    const p = proxima.principal;
    const suyos = ninosDeGrupo(proxima);
    if (!esEscuela(p)) {
      const tipo: TipoMarca = ida ? 'boarded' : 'dropped';
      const lejos = !ida && metros != null && metros > RADIO_ENTREGA_M;
      return (
        <View>
          {tituloTarjeta(ida ? 'Suben aquí' : 'Bajan aquí')}
          {suyos.map((n) => {
            if (n.parada.absent) return <FilaNino key={n.student_id} nino={n} accion={<SelloAusente nombre={n.nombre} />} detalle="No va hoy" apagada />;
            const cuando = tiene(n.student_id, tipo);
            const sinSubir = !ida && !tiene(n.student_id, 'boarded');
            return (
              <FilaNino
                key={n.student_id}
                nino={n}
                detalle={n.notas ?? (sinSubir ? 'No se marcó que subió en la escuela' : null)}
                accion={cuando ? <BotonHecho nino={n} cuando={cuando} onDeshacer={() => deshacer(n, tipo)} /> : (
                <Boton
                  titulo={ida ? 'Subió' : 'Entregado'}
                  variante={lejos ? 'secundario' : 'exito'}
                  tamano="conduccion"
                  ancho={false}
                  estilo={{ minWidth: 120, height: TACTIL_CONDUCCION }}
                  etiqueta={`${ida ? 'Subió' : 'Entregado'} ${n.nombre}`}
                  onPress={() => (ida ? marcar(n, 'boarded', n.parada) : entregarEnCasa(n))}
                />
              )}
              />
            );
          })}
          {lejos ? <Texto v="medio" color="alertaTinta">A {distanciaTexto(metros as number)}, acércate a la parada para entregar</Texto> : null}
        </View>
      );
    }
    if (ida) {
      const esperando = suyos.filter((n) => tiene(n.student_id, 'boarded') && !tiene(n.student_id, 'school_arrival'));
      return (
        <View style={{ gap: esp.sm }}>
          {tituloTarjeta('Bajan aquí')}
          <Boton
            titulo={`Entregar en ${p.school_short ?? p.label} (${esperando.length})`}
            icono={School}
            variante="exito"
            tamano="conduccion"
            deshabilitado={esperando.length === 0}
            onPress={() => setHojaEscuela(proxima)}
          />
          {esperando.length === 0 ? <Texto v="medio" color="texto2">Todavía no hay niños de esta escuela a bordo.</Texto> : null}
        </View>
      );
    }
    return (
      <View>
        {tituloTarjeta('Suben aquí')}
        {suyos.map((n) => {
          if (n.parada.absent) return <FilaNino key={n.student_id} nino={n} accion={<SelloAusente nombre={n.nombre} />} detalle="No va hoy" apagada />;
          const cuando = tiene(n.student_id, 'boarded');
          return (
            <FilaNino
              key={n.student_id}
              nino={n}
              detalle={n.notas}
              accion={cuando ? <BotonHecho nino={n} cuando={cuando} onDeshacer={() => deshacer(n, 'boarded')} /> : (
              <Boton titulo="Subió" variante="exito" tamano="conduccion" ancho={false} estilo={{ minWidth: 120, height: TACTIL_CONDUCCION }} etiqueta={`Subió ${n.nombre}`} onPress={() => marcar(n, 'boarded', p)} />
            )}
            />
          );
        })}
      </View>
    );
  };

  if (falla) {
    return (
      <View style={{ flex: 1, backgroundColor: c.fondo, justifyContent: 'center' }}>
        <EstadoError titulo="No pudimos abrir el recorrido" onReintentar={cargar} />
        <Boton titulo="Volver al inicio" variante="fantasma" ancho={false} estilo={{ alignSelf: 'center' }} onPress={salir} />
      </View>
    );
  }
  const cercaDeEscuela = !!proxima && esEscuela(proxima.principal) && ida && metros != null && metros <= RADIO_ESCUELA_M
    && ninosDeGrupo(proxima).some((n) => tiene(n.student_id, 'boarded') && !tiene(n.student_id, 'school_arrival'));
  const mensajes = [...MENSAJES_FIJOS.map((m) => ({ clave: m.clave as string | undefined, texto: m.texto as string })), ...(choferSesion?.quick_messages ?? []).map((t) => ({ clave: undefined, texto: t }))];
  const indiceProxima = proxima ? grupos.findIndex((g) => g.clave === proxima.clave) : -1;
  const textoAvance = grupos.length === 0 ? '' : proxima ? `Parada ${indiceProxima + 1} de ${grupos.length}` : `Las ${grupos.length} paradas están listas`;
  return (
    <View style={{ flex: 1, backgroundColor: c.fondo }}>
      <StatusBar style={oscuro ? 'light' : 'dark'} />
      <View style={{ backgroundColor: c.cabecera, paddingTop: bordes.top + 6, paddingHorizontal: margen, paddingBottom: 16, borderBottomLeftRadius: radio.cabecera, borderBottomRightRadius: radio.cabecera }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          <EnCabecera><BotonIcono icono={ArrowLeft} etiqueta="Volver al inicio. El recorrido sigue" sobreCabecera onPress={salir} /></EnCabecera>
          <View style={{ flex: 1 }}>
            <Text accessibilityRole="header" numberOfLines={1} maxFontSizeMultiplier={1.3} style={{ fontFamily: fuentes.titulo, fontSize: 21, lineHeight: 26, letterSpacing: -0.4, color: c.sobreCabecera }}>
              {ruta?.name ?? 'Recorrido'}
            </Text>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 2 }} accessibilityLiveRegion="polite">
              <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: indicador.color }} />
              <Text numberOfLines={1} maxFontSizeMultiplier={1.3} style={{ flex: 1, fontFamily: fuentes.medio, fontSize: 13.5, color: c.sobreCabecera2 }}>{indicador.texto}</Text>
            </View>
          </View>
          <View style={{ height: 28, paddingHorizontal: 11, borderRadius: 14, backgroundColor: c.cabeceraActivo, justifyContent: 'center' }}>
            <Text maxFontSizeMultiplier={1.2} style={{ fontFamily: 'Inter_700Bold', fontSize: 12.5, color: c.sobreCabeceraActivo }}>{aBordo.length} a bordo</Text>
          </View>
        </View>
        {grupos.length > 0 ? (
          <View accessible accessibilityRole="progressbar" accessibilityLabel={textoAvance} accessibilityValue={{ min: 0, max: grupos.length, now: grupos.filter(grupoHecho).length }}>
            <View style={{ flexDirection: 'row', gap: grupos.length > 14 ? 2 : 4, marginTop: 14 }}>
              {grupos.map((g) => (
                <View
                  key={g.clave}
                  style={{ flex: 1, height: 8, borderRadius: 4, backgroundColor: grupoHecho(g) ? c.exito : g.clave === proxima?.clave ? c.cabeceraActivo : c.cabeceraLinea }}
                />
              ))}
            </View>
            <Text maxFontSizeMultiplier={1.3} style={{ fontFamily: fuentes.medio, fontSize: 13, color: c.sobreCabecera2, marginTop: 6 }}>{textoAvance}</Text>
          </View>
        ) : null}
      </View>
      {!conectado ? <BannerSinConexion pendientes={pendientes} /> : null}

      {!viajeActual ? (
        <View style={{ padding: margen }}><EsqueletoLista filas={2} mapa /></View>
      ) : (
        <ScrollView contentContainerStyle={{ paddingBottom: esp.xl }} showsVerticalScrollIndicator={false}>
          <View style={{ paddingHorizontal: margen, gap: esp.md, paddingTop: esp.lg }}>
            <Tarjeta elevacion={2}>
              {proxima ? (
                <View style={{ gap: esp.md }}>
                  <View>
                    <Texto v="nota" color="texto3" style={{ fontFamily: fuentes.medio }}>Próxima parada</Texto>
                    <Text accessibilityRole="header" numberOfLines={2} maxFontSizeMultiplier={1.3} style={{ fontFamily: fuentes.titulo, fontSize: 26, lineHeight: 31, letterSpacing: -0.5, color: c.texto, marginTop: 2 }}>
                      {proxima.principal.label}
                    </Text>
                    {proxima.principal.street || proxima.principal.reference ? (
                      <Texto v="medio" color="texto2" style={{ fontSize: 16, lineHeight: 22, marginTop: 2 }}>
                        {[proxima.principal.street, proxima.principal.reference].filter(Boolean).join('. ')}
                      </Texto>
                    ) : null}
                  </View>
                  {metros != null ? (
                    <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 8 }} accessible accessibilityLabel={`A ${distanciaTexto(metros)} de distancia`}>
                      <Text maxFontSizeMultiplier={1.2} style={{ fontFamily: fuentes.titulo, fontSize: 44, lineHeight: 50, letterSpacing: -1.3, color: c.texto, fontVariant: ['tabular-nums'] }}>
                        {distanciaTexto(metros)}
                      </Text>
                      <Texto v="nota" color="texto3" style={{ fontFamily: fuentes.medio, marginBottom: 9 }}>de distancia</Texto>
                    </View>
                  ) : (
                    <Texto v="medioFuerte" color="texto2">Esperando tu ubicación para medir la distancia</Texto>
                  )}
                  <View style={{ flexDirection: 'row', gap: 10 }}>
                    <Boton titulo="Navegar" icono={Navigation} variante="secundario" tamano="conduccion" estilo={{ flex: 1 }} onPress={navegar} deshabilitado={!puntoProxima} />
                    <Boton
                      titulo="Saltar"
                      icono={SkipForward}
                      variante="secundario"
                      tamano="conduccion"
                      estilo={{ flex: 1 }}
                      etiqueta="Saltar esta parada"
                      onPress={() => {
                        const k = proxima.clave;
                        setSaltadas((s) => [...s, k]);
                        notificador.mostrar(`Saltaste ${proxima.principal.label}`, { deshacer: () => setSaltadas((s) => s.filter((x) => x !== k)) });
                      }}
                    />
                  </View>
                </View>
              ) : (
                <View style={{ alignItems: 'center', gap: esp.sm, paddingVertical: esp.sm }}>
                  <CircleCheck size={36} color={c.exito} strokeWidth={2} />
                  <Texto v="titulo" centro>Todas las paradas están listas</Texto>
                  <Texto v="cuerpo" color="texto2" centro>Toca Finalizar para cerrar el recorrido y avisar a los representantes.</Texto>
                </View>
              )}
            </Tarjeta>

            {sinPermiso ? (
              <BannerAlerta tipo="urgente" titulo="BSL no puede ver tu ubicación" texto="Los representantes no ven la buseta." accion="Activar" onAccion={() => navegacion.navigate('PermisoUbicacion')} />
            ) : null}
            {retraso ? (
              <BannerAlerta tipo="aviso" titulo="Avisaste un retraso" texto="Los representantes ya recibieron el aviso" />
            ) : null}
            {cercaDeEscuela && proxima ? (
              <BannerAlerta
                tipo="exito"
                icono={Flag}
                titulo={`Estás a menos de 100 m de ${proxima.principal.school_short ?? proxima.principal.label}`}
                texto="¿Confirmar la entrega de los niños de esta escuela?"
                accion="Confirmar"
                onAccion={() => setHojaEscuela(proxima)}
              />
            ) : null}

            {proxima ? <Tarjeta elevacion={2}>{accionesProxima()}</Tarjeta> : null}

            <View style={{ gap: esp.sm }}>
              <Text accessibilityRole="header" maxFontSizeMultiplier={1.3} style={{ fontFamily: fuentes.titulo, fontSize: 14, color: c.texto2 }}>Mensajes rápidos a las familias</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingRight: margen }} style={{ marginRight: -margen }}>
                {mensajes.map((m) => (
                  <Pressable
                    key={m.texto}
                    onPress={() => enviarMensaje(m.texto, m.clave)}
                    disabled={!!enviando}
                    accessibilityRole="button"
                    accessibilityLabel={`Enviar mensaje: ${m.texto}`}
                    android_ripple={{ color: 'rgba(128,128,128,0.2)' }}
                    style={{ height: TACTIL_CONDUCCION, paddingHorizontal: 18, borderRadius: radio.pill, backgroundColor: c.superficie, borderWidth: 1.5, borderColor: c.borde, justifyContent: 'center', overflow: 'hidden', opacity: enviando && enviando !== m.texto ? 0.5 : 1 }}
                  >
                    <Text maxFontSizeMultiplier={1.3} style={{ fontFamily: 'Inter_700Bold', fontSize: 15, color: c.texto }}>{enviando === m.texto ? 'Enviando…' : m.texto}</Text>
                  </Pressable>
                ))}
              </ScrollView>
            </View>

            <View style={{ borderRadius: radio.grande, overflow: 'hidden', ...sombra(c, 1) }}>
              <MapaRecorrido
                paradas={paradas}
                linea={ruta?.polyline ?? undefined}
                aproximacion={aproximacion}
                buseta={pos}
                hechas={hechas}
                destacadas={proxima ? proxima.paradas.map((p) => p.stop_id) : []}
                alto={200}
                seguir
              />
            </View>

            <ListaParadas
              grupos={grupos} ida={ida} proxima={proxima} saltadas={saltadas} grupoHecho={grupoHecho} ninosDeGrupo={ninosDeGrupo}
              entregado={entregado} tiene={tiene} onDeshacer={(nino, tipo) => setDeshacerDe({ nino, tipo })}
              onRetomar={(k) => setSaltadas((s) => s.filter((x) => x !== k))}
            />
          </View>
        </ScrollView>
      )}

      {viajeActual ? (
        <View style={{ flexDirection: 'row', gap: esp.sm, paddingHorizontal: margen, paddingTop: esp.md, paddingBottom: bordes.bottom + esp.md, backgroundColor: c.superficie, borderTopWidth: 1, borderTopColor: c.borde }}>
          {estado === 'paused' ? (
            <Boton titulo="Reanudar" icono={Play} tamano="conduccion" estilo={{ flex: 1 }} onPress={reanudar} />
          ) : (
            <Boton titulo="Pausar" icono={Pause} variante="secundario" tamano="conduccion" estilo={{ flex: 1 }} onPress={() => setHojaPausa(true)} />
          )}
          <Boton titulo="Finalizar" icono={Flag} variante={proxima ? 'peligro' : 'primario'} tamano="conduccion" estilo={{ flex: 1 }} onPress={() => setConfirmarFin(true)} />
        </View>
      ) : null}

      <HojaInferior
        visible={!!hojaEscuela}
        onCerrar={() => setHojaEscuela(null)}
        titulo={hojaEscuela ? `Entregar en ${hojaEscuela.principal.school_name ?? hojaEscuela.principal.label}` : undefined}
        texto={hojaEscuela ? [hojaEscuela.principal.reference, `llegada ${hora(new Date())}`].filter(Boolean).join(', ') : undefined}
        pie={hojaEscuela ? (() => {
          const faltan = ninosDeEscuela(hojaEscuela.principal.school_id).filter((n) => tiene(n.student_id, 'boarded') && !tiene(n.student_id, 'school_arrival')).length;
          return (
            <>
              <Boton titulo={`Confirmar todos (${faltan})`} variante="exito" tamano="conduccion" deshabilitado={faltan === 0} onPress={() => confirmarTodos(hojaEscuela)} />
              <Boton titulo={faltan === 0 ? 'Listo' : 'Todavía no'} variante="secundario" tamano="conduccion" onPress={() => setHojaEscuela(null)} />
            </>
          );
        })() : undefined}
      >
        {hojaEscuela ? ninosDeEscuela(hojaEscuela.principal.school_id).filter((n) => tiene(n.student_id, 'boarded')).map((n) => {
          const cuando = tiene(n.student_id, 'school_arrival');
          return (
            <FilaNino
              key={n.student_id}
              nino={{ ...n, nombre: n.completo }}
              detalle={n.notas}
              accion={cuando ? <BotonHecho nino={n} cuando={cuando} onDeshacer={() => deshacer(n, 'school_arrival')} /> : (
              <Boton titulo="Entregado" variante="exito" tamano="conduccion" ancho={false} estilo={{ minWidth: 132 }} etiqueta={`Entregado ${n.nombre}`} onPress={() => marcar(n, 'school_arrival', hojaEscuela.principal)} />
            )}
            />
          );
        }) : null}
      </HojaInferior>

      <HojaInferior visible={hojaPausa} onCerrar={() => setHojaPausa(false)} titulo="Pausar el recorrido" texto="Elige el motivo. Los representantes reciben el aviso al instante.">
        <View style={{ gap: esp.sm }}>
          {MOTIVOS_PAUSA.map((m) => (
            <Boton key={m} titulo={m} variante="secundario" tamano="conduccion" onPress={() => pausar(m)} />
          ))}
        </View>
      </HojaInferior>

      <ModalConfirmar
        visible={confirmarFin}
        titulo={aBordo.length > 0 ? `${aBordo.length === 1 ? 'Queda 1 niño' : `Quedan ${aBordo.length} niños`} sin entregar` : '¿Finalizar el recorrido?'}
        mensaje={aBordo.length > 0
          ? `${listaNombres(aBordo.map((n) => n.nombre))}. Si finalizas ahora, ${aBordo.length === 1 ? 'quedará como pendiente' : 'quedarán como pendientes'} en el resumen.`
          : 'Se avisa a los representantes y BSL deja de transmitir tu ubicación.'}
        confirmar={aBordo.length > 0 ? 'Finalizar igual' : 'Finalizar'}
        cancelar="Volver"
        peligro={aBordo.length > 0}
        cargando={finalizando}
        onConfirmar={finalizar}
        onCancelar={() => setConfirmarFin(false)}
      />

      <ModalConfirmar
        visible={!!forzar}
        titulo={forzar ? `Estás a ${distanciaTexto(forzar.metros)} de la parada` : ''}
        mensaje={forzar ? `«Entregado» se marca a menos de ${RADIO_ENTREGA_M} m de la parada. ¿Entregaste a ${forzar.nino.nombre} en otro lugar?` : undefined}
        confirmar="Sí, entregado"
        cancelar="Volver"
        onConfirmar={() => { if (forzar) marcar(forzar.nino, 'dropped', forzar.nino.parada); setForzar(null); }}
        onCancelar={() => setForzar(null)}
      />

      <ModalConfirmar
        visible={!!deshacerDe}
        titulo={deshacerDe ? `¿Deshacer lo de ${deshacerDe.nino.nombre}?` : ''}
        mensaje={deshacerDe ? `Se quita ${deshacerDe.tipo === 'boarded' ? 'el abordaje' : 'la entrega'} y el aviso que recibieron sus representantes.` : undefined}
        confirmar="Deshacer"
        cancelar="Volver"
        peligro
        onConfirmar={() => { if (deshacerDe) deshacer(deshacerDe.nino, deshacerDe.tipo); setDeshacerDe(null); }}
        onCancelar={() => setDeshacerDe(null)}
      />
    </View>
  );
}

const MOTIVOS_PAUSA = ['Combustible', 'Tráfico', 'Mecánico', 'Otro'];

