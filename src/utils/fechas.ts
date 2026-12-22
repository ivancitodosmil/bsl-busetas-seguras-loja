const DIAS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];

const DIAS_CORTOS = ['dom', 'lun', 'mar', 'mié', 'jue', 'vie', 'sáb'];

export const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];

export const LETRAS_DIA = ['L', 'M', 'M', 'J', 'V', 'S', 'D'];

export const NOMBRES_DIA_ISO = ['lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado', 'domingo'];

const DESFASE_MS = 5 * 60 * 60 * 1000;

function enLoja(d: Date | string | number = new Date()): Date {
  return new Date(new Date(d).getTime() - DESFASE_MS);
}

const p2 = (n: number) => String(n).padStart(2, '0');

export function hoyISO(): string {
  return aISO(enLoja());
}

function aISO(d: Date): string {
  return `${d.getUTCFullYear()}-${p2(d.getUTCMonth() + 1)}-${p2(d.getUTCDate())}`;
}

export function sumarDias(iso: string, dias: number): string {
  const d = new Date(iso + 'T00:00:00Z');
  d.setUTCDate(d.getUTCDate() + dias);
  return aISO(d);
}

export function diaISO(iso: string): number {
  const n = new Date(iso + 'T00:00:00Z').getUTCDay();
  return n === 0 ? 7 : n;
}

export function fechaLarga(iso: string = hoyISO(), mayuscula = true): string {
  const d = new Date(iso + 'T00:00:00Z');
  const t = `${DIAS[d.getUTCDay()]} ${d.getUTCDate()} de ${MESES[d.getUTCMonth()]}`;
  return mayuscula ? t.charAt(0).toUpperCase() + t.slice(1) : t;
}

export function fechaCorta(iso: string): string {
  const d = new Date(iso + 'T00:00:00Z');
  const t = `${DIAS_CORTOS[d.getUTCDay()]} ${d.getUTCDate()} ${MESES[d.getUTCMonth()].slice(0, 3)}`;
  return t.charAt(0).toUpperCase() + t.slice(1);
}

export function diaRelativo(iso: string): string {
  const hoy = hoyISO();
  if (iso === hoy) return 'hoy';
  if (iso === sumarDias(hoy, 1)) return 'mañana';
  const d = new Date(iso + 'T00:00:00Z');
  return `el ${DIAS[d.getUTCDay()]} ${d.getUTCDate()}`;
}

export function hora(ts: string | Date | number | null | undefined): string {
  if (!ts) return '';
  const d = enLoja(ts);
  return `${p2(d.getUTCHours())}:${p2(d.getUTCMinutes())}`;
}

export function hhmm(t: string | null | undefined): string {
  return t ? t.slice(0, 5) : '';
}

export function aMinutos(t: string | null | undefined): number {
  if (!t) return 0;
  const [h, m] = t.split(':').map(Number);
  return h * 60 + (m || 0);
}

export function deMinutos(min: number): string {
  const m = ((Math.round(min) % 1440) + 1440) % 1440;
  return `${p2(Math.floor(m / 60))}:${p2(m % 60)}`;
}

export function minutosAhora(): number {
  const d = enLoja();
  return d.getUTCHours() * 60 + d.getUTCMinutes();
}

export function fechaDe(ts: string | Date | number): string {
  return aISO(enLoja(ts));
}

export function haceCuanto(ts: string): string {
  const min = Math.floor((Date.now() - new Date(ts).getTime()) / 60000);
  if (min < 1) return 'ahora';
  if (min < 60) return `hace ${min} min`;
  if (fechaDe(ts) === hoyISO()) return hora(ts);
  return fechaCorta(fechaDe(ts));
}

export function edad(nacimiento: string | null | undefined): number | null {
  if (!nacimiento) return null;
  const hoy = hoyISO();
  let a = Number(hoy.slice(0, 4)) - Number(nacimiento.slice(0, 4));
  if (hoy.slice(5) < nacimiento.slice(5)) a -= 1;
  return a >= 0 ? a : null;
}

export function diasTexto(dias: number[]): string {
  const o = [...dias].sort((a, b) => a - b);
  if (o.length === 7) return 'Todos los días';
  if (o.join() === '1,2,3,4,5') return 'Lunes a viernes';
  return o.map((d) => LETRAS_DIA[d - 1]).join(' ');
}
