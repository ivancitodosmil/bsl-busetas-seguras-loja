import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Linking, Platform } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import NetInfo from '@react-native-community/netinfo';
import * as Haptics from 'expo-haptics';
import { simulador } from '../config/demo';
import { useNotificador } from '../ui';
import { chofer as servChofer } from '../servicios/chofer';
import { agruparParadas, trazar } from '../servicios/trazado';
import { alMoverse, transmision } from '../servicios/transmision';
import { RADIO_ENTREGA_M, RETRASO_MIN, viaje } from '../servicios/viaje';
import { useSesion } from '../estado/sesion';
import type { Coordenada, EstadoViaje, EventoViaje, Parada, Ruta, Viaje } from '../tipos';
import type { NavChofer } from '../navegacion/tipos';
import {
    distanciaARuta, distanciaM, hora, mensajeError
} from '../utils';

export type TipoMarca = 'boarded' | 'dropped' | 'school_arrival';

export type Grupo = ReturnType<typeof agruparParadas>[number];

export const TIPOS_MARCA: string[] = ['boarded', 'dropped', 'school_arrival'];

export const clave = (estudianteId: string, tipo: string) => `${estudianteId}:${tipo}`;

export const esEscuela = (p: Parada) => p.kind === 'dropoff_school' || p.kind === 'pickup_school';

export interface Nino { student_id: string; nombre: string; completo: string; color: string | null; school_id: string | null; notas: string | null; parada: Parada }

export function useRecorridoActivo(viajeId: string) {
  const navegacion = useNavigation<NavChofer>();
  const notificador = useNotificador();
  const usuario = useSesion((s) => s.usuario);
  const choferSesion = useSesion((s) => s.chofer);
  const bajoConsumo = !!choferSesion?.low_power_mode;
  const [viajeActual, setViajeActual] = useState<Viaje | null>(null);
  const [ruta, setRuta] = useState<Ruta | null>(null);
  const [falla, setFalla] = useState(false);
  const [estado, setEstado] = useState<EstadoViaje>('in_progress');
  const [marcas, setMarcas] = useState<Record<string, string>>({});
  const [saltadas, setSaltadas] = useState<string[]>([]);
  const [retraso, setRetraso] = useState<number | null>(null);
  const [pos, setPos] = useState<Coordenada | null>(null);
  const [conectado, setConectado] = useState(true);
  const [pendientes, setPendientes] = useState(0);
  const [sinPermiso, setSinPermiso] = useState(false);
  const [tic, setTic] = useState(0);
  const [hojaEscuela, setHojaEscuela] = useState<Grupo | null>(null);
  const [hojaPausa, setHojaPausa] = useState(false);
  const [confirmarFin, setConfirmarFin] = useState(false);
  const [finalizando, setFinalizando] = useState(false);
  const [forzar, setForzar] = useState<{ nino: Nino; metros: number } | null>(null);
  const [deshacerDe, setDeshacerDe] = useState<{ nino: Nino; tipo: TipoMarca } | null>(null);
  const [enviando, setEnviando] = useState<string | null>(null);
  const idAClave = useRef(new Map<string, string>());
  const retrasoEnviado = useRef(false);
  const desvioEnviado = useRef(false);
  const lecturasFuera = useRef(0);
  const cargar = useCallback(async () => {
    setFalla(false);
    try {
      const [v, evs] = await Promise.all([viaje.obtener(viajeId), viaje.eventos(viajeId)]);
      if (v.status === 'finished') {
        navegacion.replace('Resumen', { viajeId });
        return;
      }
      const m: Record<string, string> = {};
      for (const e of evs) {
        if (e.student_id && TIPOS_MARCA.includes(e.type)) {
          m[clave(e.student_id, e.type)] = e.created_at;
          idAClave.current.set(e.id, clave(e.student_id, e.type));
        }
        if (e.type === 'delay') { retrasoEnviado.current = true; setRetraso(e.payload?.minutes ?? RETRASO_MIN); }
        if (e.type === 'deviation') desvioEnviado.current = true;
      }
      setMarcas((previas) => ({ ...m, ...previas }));
      setViajeActual(v);
      setEstado(v.status);
      servChofer.ruta(v.route_id).then(setRuta).catch(() => {});
    } catch {
      setFalla(true);
    }
  }, [viajeId, navegacion]);

  useEffect(() => { cargar(); }, [cargar]);
  useEffect(() => {
    if (!viajeActual) return;
    let vivo = true;
    transmision.iniciar(viajeActual.id, bajoConsumo).then((modo) => { if (vivo) setSinPermiso(modo === 'sin_permiso'); }).catch(() => {});
    transmision.posicionActual().then((p) => { if (vivo && p) setPos((actual) => actual ?? p); });
    const dejarPos = alMoverse((p) => setPos({ latitude: p.latitude, longitude: p.longitude }));
    const dejarVivo = viaje.suscribir(viajeActual.id, {
      onEvento: (e: EventoViaje, borrado) => {
        if (borrado) {
          const k = idAClave.current.get(e.id);
          if (k) setMarcas((m) => { const n = { ...m }; delete n[k]; return n; });
          return;
        }
        if (e.student_id && TIPOS_MARCA.includes(e.type)) {
          const k = clave(e.student_id, e.type);
          idAClave.current.set(e.id, k);
          setMarcas((m) => (m[k] ? m : { ...m, [k]: e.created_at }));
        }
        if (e.type === 'delay') { retrasoEnviado.current = true; setRetraso(e.payload?.minutes ?? RETRASO_MIN); }
      },
      onViaje: (v) => {
        if (v.status === 'finished') navegacion.replace('Resumen', { viajeId: v.id });
        else setEstado(v.status);
      },
    });
    const dejarRed = NetInfo.addEventListener((e) => setConectado(e.isConnected !== false));
    viaje.pendientes().then(setPendientes).catch(() => {});
    const dejarCola = viaje.alCambiarCola(setPendientes);
    const reloj = setInterval(() => setTic((t) => t + 1), 30000);
    return () => { vivo = false; dejarPos(); dejarVivo(); dejarRed(); dejarCola(); clearInterval(reloj); };
  }, [viajeActual?.id]); // eslint-disable-line react-hooks/exhaustive-deps // eslint-disable-line react-hooks/exhaustive-deps

  const ida = viajeActual?.direction === 'pickup';
  const paradas = useMemo(() => viajeActual?.planned_stops_snapshot ?? [], [viajeActual]);
  const grupos = useMemo(() => agruparParadas(paradas), [paradas]);
  const ninos = useMemo<Nino[]>(
    () => paradas.filter((p) => p.student_id).map((p) => ({
      student_id: p.student_id as string, nombre: p.student_name ?? 'Estudiante', completo: p.student_full_name ?? p.student_name ?? 'Estudiante',
      color: p.school_color, school_id: p.school_id, notas: p.notes, parada: p,
    })),
    [paradas],
  );

  const tiene = useCallback((id: string, tipo: TipoMarca) => marcas[clave(id, tipo)] ?? null, [marcas]);
  const entregado = useCallback((id: string) => tiene(id, ida ? 'school_arrival' : 'dropped'), [tiene, ida]);
  const aBordo = useMemo(() => ninos.filter((n) => tiene(n.student_id, 'boarded') && !tiene(n.student_id, 'school_arrival') && !tiene(n.student_id, 'dropped')), [ninos, tiene]);
  const ninosDeEscuela = useCallback((escuelaId: string | null) => ninos.filter((n) => n.school_id === escuelaId), [ninos]);
  const ninosDeGrupo = useCallback(
    (g: Grupo) => (esEscuela(g.principal) ? ninosDeEscuela(g.principal.school_id) : ninos.filter((n) => g.paradas.some((p) => p.stop_id === n.parada.stop_id))),
    [ninos, ninosDeEscuela],
  );

  const grupoHecho = useCallback((g: Grupo) => {
    const p = g.principal;
    const suyos = ninosDeGrupo(g);
    if (!esEscuela(p)) return suyos.every((n) => tiene(n.student_id, ida ? 'boarded' : 'dropped'));
    if (ida) {
      const llegaron = suyos.filter((n) => tiene(n.student_id, 'school_arrival')).length;
      const esperando = suyos.filter((n) => tiene(n.student_id, 'boarded') && !tiene(n.student_id, 'school_arrival')).length;
      return llegaron > 0 && esperando === 0;
    }
    return suyos.length > 0 && suyos.every((n) => tiene(n.student_id, 'boarded') || tiene(n.student_id, 'dropped'));
  }, [ninosDeGrupo, tiene, ida]);

  const hechas = useMemo(() => grupos.filter(grupoHecho).flatMap((g) => g.paradas.map((p) => p.stop_id)), [grupos, grupoHecho]);
  useEffect(() => { if (simulador) simulador.saltadas = saltadas; }, [saltadas]);
  const proxima = useMemo(() => grupos.find((g) => !grupoHecho(g) && !saltadas.includes(g.clave)) ?? null, [grupos, grupoHecho, saltadas]);
  const puntoProxima = proxima && proxima.principal.latitude != null && proxima.principal.longitude != null
    ? { latitude: proxima.principal.latitude, longitude: proxima.principal.longitude } : null;
  const metros = pos && puntoProxima ? distanciaM(pos, puntoProxima) : null;
  const [aproximacion, setAproximacion] = useState<Coordenada[] | null>(null);
  const origenAprox = useRef<{ clave: string; desde: Coordenada } | null>(null);
  const turnoAprox = useRef(0);
  useEffect(() => {
    if (!pos || !puntoProxima || !proxima || estado !== 'in_progress' || (metros != null && metros < 40)) {
      origenAprox.current = null;
      setAproximacion(null);
      return;
    }
    const o = origenAprox.current;
    if (o && o.clave === proxima.clave && distanciaM(o.desde, pos) < 150) return;
    origenAprox.current = { clave: proxima.clave, desde: pos };
    const miTurno = ++turnoAprox.current;
    trazar([pos, puntoProxima]).then((t) => { if (miTurno === turnoAprox.current) setAproximacion(t.linea); });
  }, [pos?.latitude, pos?.longitude, proxima?.clave, puntoProxima?.latitude, puntoProxima?.longitude, estado]); // eslint-disable-line react-hooks/exhaustive-deps // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    const linea = ruta?.polyline;
    if (!viajeActual || !pos || !linea || linea.length < 2 || desvioEnviado.current || estado !== 'in_progress') return;
    lecturasFuera.current = distanciaARuta(pos, linea) > 300 ? lecturasFuera.current + 1 : 0;
    if (lecturasFuera.current >= 3) {
      desvioEnviado.current = true;
      viaje.registrar({ trip_id: viajeActual.id, type: 'deviation', latitude: pos.latitude, longitude: pos.longitude }).catch(() => {});
    }
  }, [pos, ruta, viajeActual, estado]);

  const quitarMarca = (k: string) => setMarcas((m) => { const n = { ...m }; delete n[k]; return n; });
  const deshacer = useCallback(async (nino: Nino, tipo: TipoMarca) => {
    if (!viajeActual) return;
    const k = clave(nino.student_id, tipo);
    const previa = marcas[k];
    quitarMarca(k);
    try {
      await viaje.deshacer(viajeActual.id, nino.student_id, tipo);
      notificador.mostrar(`Se deshizo lo de ${nino.nombre}`);
    } catch (e) {
      if (previa) setMarcas((m) => ({ ...m, [k]: previa }));
      notificador.mostrar(mensajeError(e), { tipo: 'error' });
    }
  }, [viajeActual, marcas, notificador]);

  const marcar = useCallback(async (nino: Nino, tipo: TipoMarca, en: Parada, silencioso = false) => {
    if (!viajeActual) return;
    const k = clave(nino.student_id, tipo);
    const cuando = new Date().toISOString();
    setMarcas((m) => ({ ...m, [k]: cuando }));
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    try {
      const llego = await viaje.registrar({
        trip_id: viajeActual.id, type: tipo, student_id: nino.student_id, stop_id: en.stop_id,
        school_id: esEscuela(en) ? en.school_id : null,
        payload: { place: esEscuela(en) ? en.school_short ?? en.label : en.label },
        latitude: pos?.latitude ?? null, longitude: pos?.longitude ?? null,
      });
      if (!silencioso) {
        const verbo = tipo === 'boarded' ? 'abordó' : tipo === 'dropped' ? 'fue entregado' : 'llegó a la escuela';
        notificador.mostrar(`${nino.nombre} ${verbo}, ${hora(cuando)}${llego ? '' : ', se enviará al volver la señal'}`, { tipo: 'exito', deshacer: () => deshacer(nino, tipo) });
      }
    } catch (e) {
      quitarMarca(k);
      notificador.mostrar(mensajeError(e), { tipo: 'error' });
    }
  }, [viajeActual, pos, notificador, deshacer]);

  const entregarEnCasa = (nino: Nino) => {
    const p = nino.parada;
    const d = pos && p.latitude != null && p.longitude != null ? distanciaM(pos, { latitude: p.latitude, longitude: p.longitude }) : null;
    if (d != null && d > RADIO_ENTREGA_M) setForzar({ nino, metros: d });
    else marcar(nino, 'dropped', p);
  };

  const confirmarTodos = async (g: Grupo) => {
    const lista = ninosDeEscuela(g.principal.school_id).filter((n) => tiene(n.student_id, 'boarded') && !tiene(n.student_id, 'school_arrival'));
    setHojaEscuela(null);
    await Promise.all(lista.map((n) => marcar(n, 'school_arrival', g.principal, true)));
    notificador.mostrar(`${lista.length} ${lista.length === 1 ? 'niño entregado' : 'niños entregados'} en ${g.principal.school_short ?? g.principal.label}`, { tipo: 'exito' });
  };

  const navegar = async () => {
    if (!puntoProxima) return;
    const q = `${puntoProxima.latitude},${puntoProxima.longitude}`;
    const web = `https://www.google.com/maps/dir/?api=1&destination=${q}&travelmode=driving`;
    try {
      if (Platform.OS === 'android') await Linking.openURL(`google.navigation:q=${q}`);
      else await Linking.openURL(web);
    } catch {
      Linking.openURL(web).catch(() => notificador.mostrar('No pudimos abrir la navegación.', { tipo: 'error' }));
    }
    notificador.mostrar('BSL sigue transmitiendo en segundo plano');
  };

  const enviarMensaje = async (texto: string, k?: string) => {
    if (!viajeActual || !usuario || enviando) return;
    setEnviando(texto);
    try {
      const m = await servChofer.enviarMensaje(viajeActual.route_id, viajeActual.id, usuario.id, texto, k);
      Haptics.selectionAsync().catch(() => {});
      notificador.mostrar(`«${texto}» enviado a ${m.recipients} ${m.recipients === 1 ? 'representante' : 'representantes'}`, { tipo: 'exito' });
    } catch (e) {
      notificador.mostrar(mensajeError(e, 'No se pudo enviar el mensaje.'), { tipo: 'error' });
    } finally {
      setEnviando(null);
    }
  };

  const pausar = async (motivo: string) => {
    if (!viajeActual) return;
    setHojaPausa(false);
    setEstado('paused');
    try {
      await viaje.registrar({ trip_id: viajeActual.id, type: 'paused', payload: { reason: motivo } });
      notificador.mostrar('Recorrido en pausa. Los representantes ya fueron avisados.');
    } catch (e) {
      setEstado('in_progress');
      notificador.mostrar(mensajeError(e), { tipo: 'error' });
    }
  };

  const reanudar = async () => {
    if (!viajeActual) return;
    setEstado('in_progress');
    try {
      await viaje.registrar({ trip_id: viajeActual.id, type: 'resumed' });
    } catch (e) {
      setEstado('paused');
      notificador.mostrar(mensajeError(e), { tipo: 'error' });
    }
  };

  const finalizar = async () => {
    if (!viajeActual) return;
    setFinalizando(true);
    try {
      await viaje.registrar({ trip_id: viajeActual.id, type: 'trip_finished' });
      await transmision.detener();
      setConfirmarFin(false);
      navegacion.replace('Resumen', { viajeId: viajeActual.id });
    } catch (e) {
      notificador.mostrar(mensajeError(e, 'No se pudo finalizar. Inténtalo de nuevo.'), { tipo: 'error' });
    } finally {
      setFinalizando(false);
    }
  };

  const salir = () => {
    if (navegacion.canGoBack()) navegacion.goBack();
    else navegacion.navigate('Pestanas', { screen: 'Inicio' });
  };

  return {
    navegacion, notificador, choferSesion, bajoConsumo, viajeActual, ruta, falla, estado, saltadas,
    setSaltadas, retraso, pos, conectado, pendientes, sinPermiso, hojaEscuela, setHojaEscuela, hojaPausa,
    setHojaPausa, confirmarFin, setConfirmarFin, finalizando, forzar, setForzar, deshacerDe, setDeshacerDe,
    enviando, cargar, ida, paradas, grupos, tiene, entregado, aBordo, ninosDeEscuela, ninosDeGrupo,
    grupoHecho, hechas, proxima, puntoProxima, metros, aproximacion, deshacer, marcar, entregarEnCasa,
    confirmarTodos, navegar, enviarMensaje, pausar, reanudar, finalizar, salir,
  };
}
