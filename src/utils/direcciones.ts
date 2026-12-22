import type { Direccion } from '../tipos';

export function calleDe(d: Pick<Direccion, 'main_street' | 'cross_street' | 'house_number'> | null | undefined): string | null {
  if (!d) return null;
  let t = d.main_street || '';
  if (d.cross_street) t += ` y ${d.cross_street}`;
  if (d.house_number) t += `, Casa ${d.house_number}`;
  return t.trim() || null;
}

export function detalleDe(d: Pick<Direccion, 'neighborhood' | 'reference'> | null | undefined): string | null {
  if (!d) return null;
  return [d.neighborhood, d.reference].filter(Boolean).join(', ') || null;
}
