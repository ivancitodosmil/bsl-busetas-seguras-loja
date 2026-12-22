import React from 'react';
import { View } from 'react-native';
import {
    AlertTriangle, CircleCheck, Info, WifiOff, type LucideIcon
} from 'lucide-react-native';
import { margen, radio, useTema } from '../tema';
import { Boton } from './botones';
import { Texto } from './texto';

export function BannerAlerta({
  tipo = 'info', titulo, texto, accion, onAccion, icono,
}: { tipo?: 'urgente' | 'aviso' | 'info' | 'exito'; titulo: string; texto?: string; accion?: string; onAccion?: () => void; icono?: LucideIcon }) {
  const { c } = useTema();
  const tono = {
    urgente: [c.peligroSuave, c.peligroTinta, AlertTriangle],
    aviso: [c.alertaSuave, c.alertaTinta, AlertTriangle],
    info: [c.principalSuave, c.principal, Info],
    exito: [c.exitoSuave, c.exitoTinta, CircleCheck],
  } as const;
  const [fondo, tinta, IconoBase] = tono[tipo];
  const Icono = icono ?? IconoBase;
  return (
    <View accessibilityRole="alert" style={{ flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: fondo, borderRadius: radio.tarjeta, paddingVertical: 12, paddingLeft: 14, paddingRight: accion ? 10 : 14 }}>
      <Icono size={22} color={tinta} strokeWidth={2.2} />
      <View style={{ flex: 1 }}>
        <Texto v="fuerte" style={{ fontSize: 15 }}>{titulo}</Texto>
        {texto ? <Texto v="nota" color="texto2">{texto}</Texto> : null}
      </View>
      {accion ? <Boton titulo={accion} variante="secundario" tamano="compacto" onPress={onAccion} /> : null}
    </View>
  );
}

export function BannerSinConexion({ pendientes = 0 }: { pendientes?: number }) {
  const { c } = useTema();
  return (
    <View accessibilityRole="alert" style={{ flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: c.alertaSuave, paddingVertical: 10, paddingHorizontal: margen }}>
      <WifiOff size={18} color={c.alertaTinta} strokeWidth={2.2} />
      <Texto v="medioFuerte" color="alertaTinta" style={{ flex: 1 }}>
        {pendientes > 0 ? `Sin conexión, ${pendientes} ${pendientes === 1 ? 'acción pendiente' : 'acciones pendientes'}` : 'Sin conexión. Seguimos guardando lo que hagas'}
      </Texto>
    </View>
  );
}
