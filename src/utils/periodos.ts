import { fechaCorta, hoyISO, sumarDias } from './fechas';

export function opcionesFecha(): { iso: string; texto: string }[] {
  const hoy = hoyISO();
  return [
    { iso: hoy, texto: 'Hoy' },
    { iso: sumarDias(hoy, 1), texto: `Mañana, ${fechaCorta(sumarDias(hoy, 1)).toLowerCase()}` },
    { iso: sumarDias(hoy, 2), texto: fechaCorta(sumarDias(hoy, 2)) },
  ];
}

export function mesISO(base: string, desplazar = 0): string {
  const a = Number(base.slice(0, 4));
  const m = Number(base.slice(5, 7)) - 1 + desplazar;
  const d = new Date(Date.UTC(a, m, 1));
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}-01`;
}

export function finDeMes(primero: string): string {
  return sumarDias(mesISO(primero, 1), -1);
}
