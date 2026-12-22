import type { Coordenada, Parada } from '../tipos';
import { aMinutos, deMinutos, distanciaM } from '../utils';

function decodificar(codificado: string): Coordenada[] {
  let i = 0, lat = 0, lng = 0;
  const puntos: Coordenada[] = [];
  while (i < codificado.length) {
    let b: number, shift = 0, r = 0;
    do { b = codificado.charCodeAt(i++) - 63; r |= (b & 0x1f) << shift; shift += 5; } while (b >= 0x20);
    lat += r & 1 ? ~(r >> 1) : r >> 1;
    shift = 0; r = 0;
    do { b = codificado.charCodeAt(i++) - 63; r |= (b & 0x1f) << shift; shift += 5; } while (b >= 0x20);
    lng += r & 1 ? ~(r >> 1) : r >> 1;
    puntos.push({ latitude: lat / 1e5, longitude: lng / 1e5 });
  }
  return puntos;
}

export interface Trazado {
  linea: Coordenada[];
  tramosM: number[];
}

export async function trazar(puntos: Coordenada[]): Promise<Trazado> {
  const v = puntos.filter((p) => p && typeof p.latitude === 'number' && typeof p.longitude === 'number');
  const recto: Trazado = { linea: v, tramosM: v.slice(1).map((p, i) => distanciaM(v[i], p) * 1.3) };
  if (v.length < 2) return recto;
  const control = new AbortController();
  const reloj = setTimeout(() => control.abort(), 8000);
  try {
    const coords = v.map((p) => `${p.longitude},${p.latitude}`).join(';');
    const r = await fetch(`https://router.project-osrm.org/route/v1/driving/${coords}?overview=full&geometries=polyline`, { signal: control.signal });
    const d = await r.json();
    const ruta = d?.routes?.[0];
    if (d?.code !== 'Ok' || !ruta?.geometry) return recto;
    return { linea: decodificar(ruta.geometry), tramosM: (ruta.legs ?? []).map((l: { distance: number }) => l.distance) };
  } catch {
    return recto;
  } finally {
    clearTimeout(reloj);
  }
}

export function calcularHorarios(salida: string, tramosM: number[], nParadas: number, desdeGaraje = 8): string[] {
  const horas: string[] = [];
  let t = aMinutos(salida) + desdeGaraje;
  for (let i = 0; i < nParadas; i++) {
    if (i > 0) t += ((tramosM[i - 1] ?? 0) / 1000 / 25) * 60 + 1;
    horas.push(deMinutos(t));
  }
  return horas;
}

export function ordenSugerido<T extends { kind: Parada['kind']; school_id: string | null; latitude: number | null; longitude: number | null }>(paradas: T[], sentido: 'pickup' | 'dropoff'): T[] {
  const conPunto = (p: T) => p.latitude != null && p.longitude != null;
  const escuelas = paradas.filter((p) => p.kind === 'dropoff_school' || p.kind === 'pickup_school');
  const casas = paradas.filter((p) => p.kind === 'pickup_home' || p.kind === 'dropoff_home');
  const d = (a: T, b: T) => (conPunto(a) && conPunto(b) ? distanciaM(a as unknown as Coordenada, b as unknown as Coordenada) : 0);
  const orden: T[] = [];
  const resto = new Set(casas);
  const esc = [...escuelas];
  if (sentido === 'pickup') {
    for (const e of esc) {
      const suyas = [...resto].filter((c) => c.school_id === e.school_id);
      let actual: T = orden[orden.length - 1] ?? suyas.reduce((lejos, c) => (d(c, e) > d(lejos, e) ? c : lejos), suyas[0] ?? e);
      while (suyas.length > 0) {
        suyas.sort((a, b) => d(actual, a) - d(actual, b));
        actual = suyas.shift() as T;
        resto.delete(actual);
        orden.push(actual);
      }
      orden.push(e);
    }
    orden.push(...resto);
  } else {
    for (const e of esc) {
      orden.push(e);
      const suyas = [...resto].filter((c) => c.school_id === e.school_id);
      let actual: T = e;
      while (suyas.length > 0) {
        suyas.sort((a, b) => d(actual, a) - d(actual, b));
        actual = suyas.shift() as T;
        resto.delete(actual);
        orden.push(actual);
      }
    }
    orden.push(...resto);
  }
  return orden;
}

type ParadaOrdenable = { kind: Parada['kind']; school_id: string | null; latitude: number | null; longitude: number | null };

const esEscuelaParada = (k: Parada['kind']) => k === 'dropoff_school' || k === 'pickup_school';

const tienePunto = (p: ParadaOrdenable) => p.latitude != null && p.longitude != null;

async function ordenarTramo<T extends ParadaOrdenable>(inicio: T | null, casas: T[], fin: T | null): Promise<T[] | null> {
  const conPunto = casas.filter(tienePunto);
  const sinPunto = casas.filter((p) => !tienePunto(p));
  if (conPunto.length < 2) return [...conPunto, ...sinPunto];
  const ini = inicio && tienePunto(inicio) ? inicio : null;
  const fn = fin && tienePunto(fin) ? fin : null;
  if (!ini && !fn) return null; // OSRM no resuelve un tramo abierto por los dos lados
  const lista = [...(ini ? [ini] : []), ...conPunto, ...(fn ? [fn] : [])];
  const coords = lista.map((p) => `${p.longitude},${p.latitude}`).join(';');
  const control = new AbortController();
  const reloj = setTimeout(() => control.abort(), 10000);
  try {
    const r = await fetch(
      `https://router.project-osrm.org/trip/v1/driving/${coords}?roundtrip=false&source=${ini ? 'first' : 'any'}&destination=${fn ? 'last' : 'any'}&overview=false`,
      { signal: control.signal },
    );
    const d = await r.json();
    if (d?.code !== 'Ok' || !Array.isArray(d.waypoints) || d.waypoints.length !== lista.length) return null;
    const posicion = new Map<T, number>(lista.map((p, i) => [p, Number(d.waypoints[i].waypoint_index)]));
    return [...conPunto.sort((a, b) => (posicion.get(a) ?? 0) - (posicion.get(b) ?? 0)), ...sinPunto];
  } catch {
    return null;
  } finally {
    clearTimeout(reloj);
  }
}

export async function optimizarOrden<T extends ParadaOrdenable>(paradas: T[], sentido: 'pickup' | 'dropoff'): Promise<{ orden: T[]; porCalles: boolean }> {
  const base = ordenSugerido(paradas, sentido);
  const orden: T[] = [];
  let porCalles = true;
  let i = 0;
  while (i < base.length) {
    if (esEscuelaParada(base[i].kind)) {
      orden.push(base[i]);
      i++;
      continue;
    }
    let j = i;
    while (j < base.length && !esEscuelaParada(base[j].kind)) j++;
    const casas = base.slice(i, j);
    const inicio = i > 0 ? base[i - 1] : null;
    const fin = j < base.length ? base[j] : null;
    const ordenadas = casas.length > 1 ? await ordenarTramo(inicio, casas, fin) : casas;
    if (!ordenadas) porCalles = false;
    orden.push(...(ordenadas ?? casas));
    i = j;
  }
  return { orden, porCalles };
}

export function agruparParadas(paradas: Parada[]): { clave: string; principal: Parada; paradas: Parada[] }[] {
  const grupos: { clave: string; principal: Parada; paradas: Parada[] }[] = [];
  for (const p of paradas) {
    const ultimo = grupos[grupos.length - 1];
    const esCasa = p.kind === 'pickup_home' || p.kind === 'dropoff_home';
    if (
      ultimo && esCasa && ultimo.principal.kind === p.kind && p.latitude != null && ultimo.principal.latitude != null &&
      distanciaM({ latitude: p.latitude, longitude: p.longitude as number }, { latitude: ultimo.principal.latitude, longitude: ultimo.principal.longitude as number }) < 30
    ) {
      ultimo.paradas.push(p);
    } else {
      grupos.push({ clave: p.stop_id, principal: p, paradas: [p] });
    }
  }
  return grupos;
}
