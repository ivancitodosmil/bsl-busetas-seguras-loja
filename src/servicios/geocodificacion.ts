import type { Coordenada } from '../tipos';

export interface Sugerencia { id: string; titulo: string; detalle: string; latitude: number; longitude: number; calle: string | null; barrio: string | null }

const ZONA = { oeste: -79.3, sur: -4.1, este: -79.12, norte: -3.9 };

// Photon encuentra lugares por nombre parcial ("Unidad Educativa La…"), que Nominatim no encuentra.
async function buscarPhoton(texto: string, senal: AbortSignal): Promise<Sugerencia[]> {
  const url =
    'https://photon.komoot.io/api/?limit=6&lat=-3.99&lon=-79.2' +
    `&bbox=${ZONA.oeste},${ZONA.sur},${ZONA.este},${ZONA.norte}&q=` + encodeURIComponent(texto);
  const r = await fetch(url, { signal: senal });
  if (!r.ok) throw new Error(`Photon ${r.status}`);
  const datos = (await r.json()) as { features?: any[] };
  return (datos.features ?? []).map((f) => {
    const p = f.properties ?? {};
    const titulo = p.name || [p.street, p.housenumber].filter(Boolean).join(' ') || texto;
    const detalle = [p.name ? p.street : null, p.district ?? p.locality, p.city].filter(Boolean).join(', ');
    return {
      id: `photon-${p.osm_type}-${p.osm_id}`,
      titulo,
      detalle,
      latitude: Number(f.geometry?.coordinates?.[1]),
      longitude: Number(f.geometry?.coordinates?.[0]),
      calle: p.street ?? (p.osm_key === 'highway' ? p.name : null) ?? null,
      barrio: p.district ?? p.locality ?? null,
    };
  });
}

async function buscarNominatim(texto: string, senal: AbortSignal): Promise<Sugerencia[]> {
  const url =
    'https://nominatim.openstreetmap.org/search?format=json&addressdetails=1&limit=5&countrycodes=ec' +
    `&viewbox=${ZONA.oeste},${ZONA.norte},${ZONA.este},${ZONA.sur}&bounded=1&q=` + encodeURIComponent(`${texto} Loja`);
  const r = await fetch(url, { signal: senal, headers: { 'User-Agent': 'BSL-Busetas-Seguras-Loja/1.0', 'Accept-Language': 'es' } });
  if (!r.ok) throw new Error(`Nominatim ${r.status}`);
  const datos = (await r.json()) as any[];
  if (!Array.isArray(datos)) return [];
  return datos.map((d) => {
    const partes = String(d.display_name ?? '').split(',').map((p: string) => p.trim());
    return {
      id: `nominatim-${d.place_id}`,
      titulo: partes[0] || texto,
      detalle: partes.slice(1, 3).join(', '),
      latitude: Number(d.lat),
      longitude: Number(d.lon),
      calle: d.address?.road ?? null,
      barrio: d.address?.neighbourhood ?? d.address?.suburb ?? null,
    };
  });
}

export async function direccionDe(p: Coordenada): Promise<{ calle: string | null; barrio: string | null } | null> {
  const control = new AbortController();
  const reloj = setTimeout(() => control.abort(), 8000);
  try {
    const r = await fetch(
      `https://nominatim.openstreetmap.org/reverse?format=json&zoom=18&addressdetails=1&lat=${p.latitude}&lon=${p.longitude}`,
      { signal: control.signal, headers: { 'User-Agent': 'BSL-Busetas-Seguras-Loja/1.0', 'Accept-Language': 'es' } },
    );
    const d = (await r.json()) as any;
    const a = d?.address ?? {};
    const calle = a.road ?? a.pedestrian ?? a.residential ?? null;
    if (calle) return { calle, barrio: a.neighbourhood ?? a.suburb ?? a.quarter ?? null };
  } catch { /* se intenta con Photon */ }
  try {
    const r = await fetch(`https://photon.komoot.io/reverse?lat=${p.latitude}&lon=${p.longitude}`, { signal: control.signal });
    const d = (await r.json()) as { features?: any[] };
    const pr = d.features?.[0]?.properties ?? {};
    return { calle: pr.street ?? (pr.osm_key === 'highway' ? pr.name : null) ?? null, barrio: pr.district ?? pr.locality ?? null };
  } catch {
    return null;
  } finally {
    clearTimeout(reloj);
  }
}

export async function buscar(texto: string, control: AbortController): Promise<Sugerencia[]> {
  const [photon, nominatim] = await Promise.allSettled([buscarPhoton(texto, control.signal), buscarNominatim(texto, control.signal)]);
  if (photon.status === 'rejected' && nominatim.status === 'rejected') throw photon.reason;
  const todas = [...(photon.status === 'fulfilled' ? photon.value : []), ...(nominatim.status === 'fulfilled' ? nominatim.value : [])];
  const vistas = new Set<string>();
  return todas.filter((s) => {
    if (!Number.isFinite(s.latitude) || !Number.isFinite(s.longitude)) return false;
    const clave = `${s.titulo.toLowerCase()}|${s.latitude.toFixed(3)}|${s.longitude.toFixed(3)}`;
    if (vistas.has(clave)) return false;
    vistas.add(clave);
    return true;
  }).slice(0, 6);
}
