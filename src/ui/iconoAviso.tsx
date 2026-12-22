import React from 'react';
import { View } from 'react-native';
import {
    AlertTriangle, Bell, Bus, CalendarX, Check, CircleCheck, CirclePause, Info, MessageSquare,
    Route, UserCheck, type LucideIcon
} from 'lucide-react-native';
import { useTema, type Colores } from '../tema';
import { tonoDeAviso } from '../estado/avisos';
import type { Aviso } from '../tipos';

export function estiloAviso(a: Pick<Aviso, 'type' | 'channel'>, c: Colores): { fondo: string; tinta: string; icono: LucideIcon } {
  const verde = { fondo: c.exitoSuave, tinta: c.exito };
  const rojo = { fondo: c.peligroSuave, tinta: c.peligro };
  const naranja = { fondo: c.alertaSuave, tinta: c.alerta };
  const azul = { fondo: c.principalSuave, tinta: c.principal };
  switch (a.type) {
    case 'student_boarded': return { ...verde, icono: Bus };
    case 'student_dropped':
    case 'school_arrival':
    case 'trip_finished': return { ...verde, icono: Check };
    case 'guardian_linked':
    case 'substitute_accepted': return { ...verde, icono: UserCheck };
    case 'service_restored': return { ...verde, icono: CircleCheck };
    case 'bus_arriving': return { ...rojo, icono: Bell };
    case 'bus_near': return { ...naranja, icono: Bell };
    case 'deviation': return { ...rojo, icono: AlertTriangle };
    case 'delay': return { ...naranja, icono: AlertTriangle };
    case 'trip_paused': return { ...naranja, icono: CirclePause };
    case 'trip_started':
    case 'trip_resumed': return { ...azul, icono: Route };
    case 'message': return { ...azul, icono: MessageSquare };
    case 'service_cancelled': return { ...rojo, icono: CalendarX };
    default:
      if (a.type.startsWith('absence_')) return { fondo: c.superficie2, tinta: c.principal, icono: CalendarX };
      if (a.type.startsWith('substitute_')) return { ...azul, icono: UserCheck };
  }
  const tono = tonoDeAviso(a);
  return tono === 'exito' ? { ...verde, icono: CircleCheck } : tono === 'urgente' ? { ...rojo, icono: Bell } : tono === 'aviso' ? { ...naranja, icono: Bell } : { ...azul, icono: Info };
}

export function IconoAviso({ aviso, tam = 40 }: { aviso: Pick<Aviso, 'type' | 'channel'>; tam?: number }) {
  const { c } = useTema();
  const { fondo, tinta, icono: Icono } = estiloAviso(aviso, c);
  return (
    <View style={{ width: tam, height: tam, borderRadius: 12, backgroundColor: fondo, alignItems: 'center', justifyContent: 'center' }}>
      <Icono size={tam * 0.5} color={tinta} strokeWidth={2.2} />
    </View>
  );
}
