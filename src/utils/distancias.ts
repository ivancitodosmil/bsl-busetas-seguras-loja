import type { Coordenada } from '../tipos';

export function distanciaM(a: Coordenada, b: Coordenada): number {
  const R = 6371000;
  const r = (g: number) => (g * Math.PI) / 180;
  const h =
    Math.sin(r(b.latitude - a.latitude) / 2) ** 2 +
    Math.cos(r(a.latitude)) * Math.cos(r(b.latitude)) * Math.sin(r(b.longitude - a.longitude) / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

export function distanciaTexto(m: number): string {
  if (m < 950) return `${Math.max(10, Math.round(m / 10) * 10)} m`;
  return `${(m / 1000).toFixed(1).replace('.', ',')} km`;
}

export function minutosDeViaje(metros: number): number {
  return Math.max(1, Math.round(((metros * 1.3) / 1000 / 25) * 60));
}

export function distanciaARuta(p: Coordenada, linea: Coordenada[]): number {
  if (linea.length === 0) return 0;
  let min = Infinity;
  const kLat = 111320;
  const kLon = 111320 * Math.cos((p.latitude * Math.PI) / 180);
  for (let i = 0; i < linea.length - 1; i++) {
    const ax = (linea[i].longitude - p.longitude) * kLon;
    const ay = (linea[i].latitude - p.latitude) * kLat;
    const bx = (linea[i + 1].longitude - p.longitude) * kLon;
    const by = (linea[i + 1].latitude - p.latitude) * kLat;
    const dx = bx - ax;
    const dy = by - ay;
    const l2 = dx * dx + dy * dy;
    const t = l2 === 0 ? 0 : Math.max(0, Math.min(1, -(ax * dx + ay * dy) / l2));
    min = Math.min(min, Math.hypot(ax + t * dx, ay + t * dy));
  }
  return linea.length === 1 ? distanciaM(p, linea[0]) : min;
}

export function regionDe(puntos: Coordenada[]) {
  const v = puntos.filter((x) => x && typeof x.latitude === 'number');
  if (v.length === 0) return { ...LOJA, latitudeDelta: 0.06, longitudeDelta: 0.06 };
  const lats = v.map((x) => x.latitude);
  const lons = v.map((x) => x.longitude);
  const minLa = Math.min(...lats), maxLa = Math.max(...lats), minLo = Math.min(...lons), maxLo = Math.max(...lons);
  return {
    latitude: (minLa + maxLa) / 2,
    longitude: (minLo + maxLo) / 2,
    latitudeDelta: Math.max(0.008, (maxLa - minLa) * 1.5),
    longitudeDelta: Math.max(0.008, (maxLo - minLo) * 1.5),
  };
}

export const LOJA: Coordenada = { latitude: -3.99313, longitude: -79.20422 };

/** Rumbo en grados (0 = norte, 90 = este), redondeado de 5 en 5. */
export function rumboEntre(a: Coordenada, b: Coordenada): number {
  const este = (b.longitude - a.longitude) * Math.cos((a.latitude * Math.PI) / 180);
  const norte = b.latitude - a.latitude;
  const grados = (Math.atan2(este, norte) * 180) / Math.PI;
  return (Math.round(grados / 5) * 5 + 360) % 360;
}
