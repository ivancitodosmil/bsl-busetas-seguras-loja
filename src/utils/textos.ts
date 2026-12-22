import type { AlcanceAusencia, Sentido } from '../tipos';

export const textoSentido = (s: Sentido) => (s === 'pickup' ? 'Ida' : 'Vuelta');

export const textoAlcance = (a: AlcanceAusencia) =>
  a === 'pickup' ? 'Solo ida' : a === 'dropoff' ? 'Solo vuelta' : 'Todo el día';

export function nombreCompleto(u: { first_name?: string | null; last_name?: string | null } | null | undefined): string {
  return `${u?.first_name ?? ''} ${u?.last_name ?? ''}`.trim();
}

export function iniciales(nombre: string | null | undefined): string {
  const partes = (nombre ?? '').trim().split(/\s+/).filter(Boolean);
  if (partes.length === 0) return '?';
  if (partes.length === 1) return partes[0].charAt(0).toUpperCase();
  return (partes[0].charAt(0) + partes[partes.length - 1].charAt(0)).toUpperCase();
}

export function listaNombres(nombres: string[]): string {
  if (nombres.length <= 1) return nombres[0] ?? '';
  return `${nombres.slice(0, -1).join(', ')} y ${nombres[nombres.length - 1]}`;
}

export function dinero(n: number): string {
  return '$' + Number(n).toFixed(2).replace('.', ',');
}

export function celularE164(texto: string): string | null {
  let d = texto.replace(/\D/g, '');
  if (d.startsWith('593')) d = d.slice(3);
  if (d.startsWith('0')) d = d.slice(1);
  return /^9\d{8}$/.test(d) ? `+593${d}` : null;
}

export function celularBonito(e164: string | null | undefined): string {
  if (!e164) return '';
  const m = e164.match(/^\+593(\d{2})(\d{3})(\d{4})$/);
  return m ? `+593 ${m[1]} ${m[2]} ${m[3]}` : e164;
}

export const correoValido = (t: string) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(t.trim());

export function placaValida(texto: string): string | null {
  const t = texto.toUpperCase().replace(/[^A-Z0-9]/g, '');
  const m = t.match(/^([A-Z]{3})(\d{3,4})$/);
  return m ? `${m[1]}-${m[2]}` : null;
}

export function uuid(): string {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (ch) => {
    const r = (Math.random() * 16) | 0;
    return (ch === 'x' ? r : (r & 0x3) | 0x8).toString(16);
  });
}
