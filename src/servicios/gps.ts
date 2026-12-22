import type { Coordenada } from '../tipos';
import { distanciaM } from '../utils';

export interface Lectura {
  timestamp: number;
  coords: { latitude: number; longitude: number; accuracy?: number | null };
}

export const PRECISION_MAX_M = 50;
export const PRECISION_MAX_BAJO_M = 120;
const VELOCIDAD_MAX = 35;
const RECHAZOS_PARA_REINICIAR = 3;

export function crearFiltroGps() {
  let ultima: Lectura | null = null;
  let rechazos = 0;
  return {
    reiniciar() { ultima = null; rechazos = 0; },
    filtrar<T extends Lectura>(lecturas: T[], precisionMax = PRECISION_MAX_M): T[] {
      const buenas: T[] = [];
      for (const l of lecturas) {
        if (l.coords.accuracy != null && l.coords.accuracy > precisionMax) continue;
        if (ultima) {
          const segundos = (l.timestamp - ultima.timestamp) / 1000;
          if (segundos <= 0) continue;
          const margen = (l.coords.accuracy ?? 0) + (ultima.coords.accuracy ?? 0);
          const metros = distanciaM(ultima.coords, l.coords) - margen;
          if (metros / segundos > VELOCIDAD_MAX && ++rechazos < RECHAZOS_PARA_REINICIAR) continue;
        }
        ultima = l;
        rechazos = 0;
        buenas.push(l);
      }
      return buenas;
    },
  };
}

export const VIGENCIA_MS = 45000;

export function ajustarDesfase(actual: number | null, grabada: string, recibida: number): number {
  const d = recibida - new Date(grabada).getTime();
  return actual == null ? d : Math.min(actual, d);
}

export function esPosicionVieja(grabada: string, ahora: number, desfase: number | null): boolean {
  return ahora - (desfase ?? 0) - new Date(grabada).getTime() > VIGENCIA_MS;
}

export function interpolar(a: Coordenada, b: Coordenada, t: number): Coordenada {
  return { latitude: a.latitude + (b.latitude - a.latitude) * t, longitude: a.longitude + (b.longitude - a.longitude) * t };
}
