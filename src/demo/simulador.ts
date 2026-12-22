import type { Coordenada, Parada } from '../tipos';
import { distanciaM } from '../utils';
import { demo, servidorDemo } from './cliente';

/* eslint-disable @typescript-eslint/no-explicit-any */
export const ritmo = { ticMs: 1400, metrosPorTic: 75 };
const LLEGADA_M = 28;
const ESPERA_TICS = 2;

interface Opciones {
  trazar: (puntos: Coordenada[]) => Promise<{ linea: Coordenada[] }>;
  alMover?: (p: Coordenada) => void;
}

let reloj: ReturnType<typeof setInterval> | null = null;
let viajeId: string | null = null;
let pos: Coordenada | null = null;
let camino: Coordenada[] = [];
let destinoId: string | null = null;
let trazando = false;
let espera = 0;
let opciones: Opciones | null = null;
let recorrido: Coordenada[] = [];

const eventos = (tripId: string) => demo.tablas().trip_events.filter((e) => e.trip_id === tripId);
const punto = (p: Parada): Coordenada => ({ latitude: p.latitude as number, longitude: p.longitude as number });
const esCasa = (p: Parada) => p.kind === 'pickup_home' || p.kind === 'dropoff_home';

function hecha(p: Parada, copia: Parada[], evento: any[]): boolean {
  const tiene = (sid: string | null, tipo: string) => evento.some((e) => e.student_id === sid && e.type === tipo);
  const deLaEscuela = () => copia.filter((s) => esCasa(s) && s.school_id === p.school_id && s.student_id);
  switch (p.kind) {
    case 'pickup_home': return tiene(p.student_id, 'boarded');
    case 'dropoff_home': return tiene(p.student_id, 'dropped');
    case 'dropoff_school': return deLaEscuela().filter((s) => tiene(s.student_id, 'boarded')).every((s) => tiene(s.student_id, 'school_arrival'));
    case 'pickup_school': return deLaEscuela().every((s) => tiene(s.student_id, 'boarded'));
  }
}

function saltada(p: Parada, copia: Parada[]): boolean {
  return simulador.saltadas.some((id) => {
    const s = copia.find((x) => x.stop_id === id);
    return !!s && s.kind === p.kind && s.latitude != null && p.latitude != null && distanciaM(punto(s), punto(p)) < 30;
  });
}

function atender(viajeActual: any, p: Parada, copia: Parada[], evento: any[]) {
  const registrar = (type: string, s: Parada, extra: Record<string, unknown> = {}) => {
    try {
      servidorDemo.insertar('trip_events', { trip_id: viajeActual.id, type, student_id: s.student_id, stop_id: p.stop_id, latitude: pos?.latitude, longitude: pos?.longitude, ...extra });
    } catch {  }
  };
  const aqui = copia.filter((s) => s.kind === p.kind && s.latitude != null && distanciaM(punto(s), punto(p)) < 30);
  const deLaEscuela = copia.filter((s) => esCasa(s) && s.school_id === p.school_id && s.student_id);
  servidorDemo.como(viajeActual.driver_id, () => {
    if (p.kind === 'pickup_home') aqui.forEach((s) => registrar('boarded', s, { payload: { place: s.label } }));
    if (p.kind === 'dropoff_home') aqui.forEach((s) => registrar('dropped', s, { payload: { place: s.label } }));
    if (p.kind === 'pickup_school') deLaEscuela.forEach((s) => registrar('boarded', s, { school_id: p.school_id, payload: { place: p.school_short ?? p.label } }));
    if (p.kind === 'dropoff_school') {
      deLaEscuela.filter((s) => evento.some((e) => e.student_id === s.student_id && e.type === 'boarded'))
        .forEach((s) => registrar('school_arrival', s, { school_id: p.school_id, payload: { place: p.school_short ?? p.label } }));
    }
  });
}

function avanzar(metros: number) {
  if (!pos) return;
  let resto = metros;
  while (resto > 0 && camino.length > 0) {
    const d = distanciaM(pos, camino[0]);
    if (d <= resto) {
      pos = camino.shift() as Coordenada;
      resto -= d;
    } else {
      const f = resto / d;
      pos = { latitude: pos.latitude + (camino[0].latitude - pos.latitude) * f, longitude: pos.longitude + (camino[0].longitude - pos.longitude) * f };
      resto = 0;
    }
  }
}

function publicar(viajeActual: any) {
  if (!pos) return;
  recorrido.push(pos);
  const p = pos;
  servidorDemo.como(viajeActual.driver_id, () => {
    try {
      servidorDemo.insertar('trip_locations', { trip_id: viajeActual.id, latitude: p.latitude, longitude: p.longitude, speed: 8, heading: null });
    } catch {  }
  });
  opciones?.alMover?.(p);
}

function tic() {
  const viajeActual = demo.tablas().trips.find((t) => t.id === viajeId);
  if (!viajeActual || viajeActual.status === 'finished') return simulador.detener();
  if (viajeActual.status === 'paused') return;

  const copia = (viajeActual.planned_stops_snapshot as Parada[]).filter((p) => p.latitude != null);
  const evento = eventos(viajeActual.id);
  const automatico = demo.usuarioActual() !== viajeActual.driver_id;
  const destino = copia.find((p) => !hecha(p, copia, evento) && !saltada(p, copia));

  if (!destino) {
    if (automatico) {
      servidorDemo.como(viajeActual.driver_id, () => {
        try { servidorDemo.insertar('trip_events', { trip_id: viajeActual.id, type: 'trip_finished' }); } catch {  }
      });
      simulador.detener();
    }
    return;
  }

  if (!pos) {
    pos = { latitude: destino.latitude as number - 0.011, longitude: destino.longitude as number + 0.003 };
  }

  if (destinoId !== destino.stop_id) {
    destinoId = destino.stop_id;
    camino = [punto(destino)];
    espera = 0;
    if (!trazando && opciones) {
      trazando = true;
      const pedido = destino.stop_id;
      opciones.trazar([pos, punto(destino)])
        .then((t) => {
          if (destinoId === pedido && t.linea.length > 1) camino = [...t.linea.slice(1), punto(destino)];
        })
        .catch(() => {})
        .finally(() => { trazando = false; });
    }
  }

  const falta = distanciaM(pos, punto(destino));
  if (falta > LLEGADA_M) {
    avanzar(Math.min(ritmo.metrosPorTic, falta));
    publicar(viajeActual);
    return;
  }

  pos = punto(destino);
  publicar(viajeActual);
  if (automatico) {
    espera += 1;
    if (espera >= ESPERA_TICS) atender(viajeActual, destino, copia, evento);
  }
}

export const simulador = {
  saltadas: [] as string[],

  iniciar(tripId: string, o: Opciones) {
    opciones = o;
    if (viajeId === tripId && reloj) return;
    this.detener();
    viajeId = tripId;
    pos = null;
    camino = [];
    destinoId = null;
    espera = 0;
    recorrido = [];
    this.saltadas = [];
    const previas = demo.tablas().trip_locations.filter((l) => l.trip_id === tripId);
    const ultima = previas[previas.length - 1];
    if (ultima) pos = { latitude: ultima.latitude, longitude: ultima.longitude };
    reloj = setInterval(tic, ritmo.ticMs);
    tic();
  },

  detener() {
    if (reloj) clearInterval(reloj);
    reloj = null;
    viajeId = null;
    destinoId = null;
  },

  posicion: () => pos,
  viaje: () => viajeId,
  activo: () => reloj !== null,
};
