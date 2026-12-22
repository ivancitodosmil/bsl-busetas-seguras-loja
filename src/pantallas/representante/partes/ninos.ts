import { PALETA, type Colores } from '../../../tema';
import { type OpcionHijo } from '../../../ui';
import type { HijoResumen, NinoEnRuta, RutaRepresentante, Sentido } from '../../../tipos';
import { hora } from '../../../utils';

export function colorDe(h: HijoResumen | undefined, i = 0): string {
  return h?.school?.color ?? PALETA[i % PALETA.length];
}

export function opcionesHijos(hijos: HijoResumen[]): OpcionHijo[] {
  return hijos.map((h, i) => ({ id: h.id, nombre: h.name, color: colorDe(h, i) }));
}

export const leyendaSentido = (s: Sentido) => (s === 'pickup' ? 'ida' : 'vuelta');

export function estadoNino(n: NinoEnRuta, ruta: RutaRepresentante, hijo?: HijoResumen): { texto: string; tono: 'normal' | 'vivo' | 'ok' | 'apagado' } {
  if (n.absent) return { texto: `No va hoy, ${leyendaSentido(ruta.direction)}`, tono: 'apagado' };
  if (n.status === 'delivered') return { texto: `Llegó ${hora(n.delivered_at)}`, tono: 'ok' };
  if (n.status === 'boarded') return { texto: `Abordó a las ${hora(n.boarded_at)}`, tono: 'ok' };
  if (n.status === 'near') return { texto: 'La buseta está a menos de 1 km', tono: 'vivo' };
  if (ruta.direction === 'pickup') return { texto: ruta.trip ? 'En camino. Te avisamos a 1 km y a 500 m' : 'Te avisamos cuando la buseta salga', tono: 'normal' };
  return { texto: hijo?.school?.exit_time ? `Sale del colegio ${hijo.school.exit_time}` : 'Pendiente', tono: 'normal' };
}

export function horaGrande(n: NinoEnRuta, ruta: RutaRepresentante): { hora: string; leyenda: string } {
  return ruta.direction === 'pickup'
    ? { hora: n.school_time ?? n.estimated_time ?? '', leyenda: 'llega al colegio' }
    : { hora: n.estimated_time ?? '', leyenda: 'llega a casa' };
}

export function colorTono(tono: 'normal' | 'vivo' | 'ok' | 'apagado', c: Colores): string {
  return tono === 'ok' ? c.exitoTinta : tono === 'vivo' ? c.acentoTinta : tono === 'apagado' ? c.texto3 : c.texto2;
}

export const conductorDe = (r: RutaRepresentante) => r.substitute ?? r.driver;
