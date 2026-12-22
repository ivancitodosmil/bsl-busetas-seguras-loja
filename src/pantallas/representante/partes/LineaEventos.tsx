import React from 'react';
import { View } from 'react-native';
import {
    AlertTriangle, Bus, CircleCheck, CirclePause, CirclePlay, Clock, Flag, MapPin, MessageSquare, Route, School, UserCheck,
    type LucideIcon,
} from 'lucide-react-native';
import { useTema } from '../../../tema';
import { Texto } from '../../../ui';
import type { EventoViaje } from '../../../tipos';
import { hora } from '../../../utils';

export interface EventoTexto { titulo: string; detalle?: string; icono: LucideIcon; tono: 'primario' | 'exito' | 'aviso' | 'urgente' | 'acento' }

export function textoEvento(e: EventoViaje, nombres: Record<string, string>, escuelas: Record<string, string> = {}): EventoTexto {
  const nino = (e.student_id && nombres[e.student_id]) || 'Tu hijo';
  const lugar = e.payload?.place;
  switch (e.type) {
    case 'trip_started': return { titulo: 'La buseta salió', icono: Bus, tono: 'primario' };
    case 'bus_near': return { titulo: `A 1 km de ${lugar ?? 'tu parada'}`, detalle: `Aviso enviado para ${nino}`, icono: MapPin, tono: 'acento' };
    case 'bus_arriving': return { titulo: `A 500 m de ${lugar ?? 'tu parada'}`, detalle: `Aviso enviado para ${nino}`, icono: MapPin, tono: 'urgente' };
    case 'boarded': return { titulo: `${nino} abordó`, detalle: lugar, icono: UserCheck, tono: 'exito' };
    case 'dropped': return { titulo: `${nino} llegó a ${lugar ?? 'su destino'}`, icono: Flag, tono: 'exito' };
    case 'school_arrival': return { titulo: `${nino} llegó a ${(e.school_id && escuelas[e.school_id]) || 'la escuela'}`, icono: School, tono: 'exito' };
    case 'paused': return { titulo: 'Recorrido en pausa', detalle: e.payload?.reason, icono: CirclePause, tono: 'aviso' };
    case 'resumed': return { titulo: 'El recorrido continúa', icono: CirclePlay, tono: 'primario' };
    case 'delay': return { titulo: 'El chofer avisó un retraso', detalle: 'La buseta va más tarde de lo previsto', icono: Clock, tono: 'aviso' };
    case 'deviation': return { titulo: 'La buseta cambió de camino', detalle: 'Se apartó más de 300 m de la ruta', icono: AlertTriangle, tono: 'urgente' };
    case 'message': return { titulo: `Mensaje: «${e.payload?.body ?? ''}»`, detalle: 'Del chofer', icono: MessageSquare, tono: 'primario' };
    case 'trip_finished': return { titulo: 'Recorrido terminado', icono: CircleCheck, tono: 'exito' };
    default: return { titulo: 'Evento del recorrido', icono: Route, tono: 'primario' };
  }
}

export function LineaEventos({
  eventos, nombres, escuelas, activoHasta,
}: { eventos: EventoViaje[]; nombres: Record<string, string>; escuelas?: Record<string, string>; activoHasta?: number }) {
  const { c } = useTema();
  const tonos = {
    primario: [c.principalSuave, c.principal], exito: [c.exitoSuave, c.exitoTinta], aviso: [c.alertaSuave, c.alertaTinta],
    urgente: [c.peligroSuave, c.peligroTinta], acento: [c.acentoSuave, c.acentoTinta],
  } as const;
  return (
    <View>
      {eventos.map((e, i) => {
        const t = textoEvento(e, nombres, escuelas);
        const [fondo, tinta] = tonos[t.tono];
        const Icono = t.icono;
        const apagado = activoHasta != null && new Date(e.created_at).getTime() > activoHasta;
        return (
          <View key={e.id} style={{ flexDirection: 'row', gap: 12, opacity: apagado ? 0.4 : 1 }} accessible accessibilityLabel={`${hora(e.created_at)}, ${t.titulo}${t.detalle ? ', ' + t.detalle : ''}`}>
            <Texto v="medioFuerte" color="texto2" style={{ width: 46, paddingTop: 8, fontVariant: ['tabular-nums'] }}>{hora(e.created_at)}</Texto>
            <View style={{ alignItems: 'center' }}>
              <View style={{ width: 36, height: 36, borderRadius: 18, backgroundColor: fondo, alignItems: 'center', justifyContent: 'center' }}>
                <Icono size={18} color={tinta} strokeWidth={2} />
              </View>
              {i < eventos.length - 1 ? <View style={{ width: 2, flex: 1, minHeight: 18, backgroundColor: c.borde }} /> : null}
            </View>
            <View style={{ flex: 1, paddingTop: 7, paddingBottom: 16 }}>
              <Texto v="fuerte" style={{ fontSize: 15 }}>{t.titulo}</Texto>
              {t.detalle ? <Texto v="nota" color="texto2">{t.detalle}</Texto> : null}
            </View>
          </View>
        );
      })}
    </View>
  );
}
