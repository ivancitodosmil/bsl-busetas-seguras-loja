import React from 'react';
import { Pressable, Text, View } from 'react-native';
import { type LucideIcon } from 'lucide-react-native';
import { fuentes, radio, tintaDe, useEnCabecera, useTema } from '../tema';

export function Chip({
  texto, seleccionado, onPress, color, icono: Icono, sobreCabecera, izquierda, deshabilitado,
}: {
  texto: string; seleccionado?: boolean; onPress?: () => void; color?: string; icono?: LucideIcon;
  sobreCabecera?: boolean; izquierda?: React.ReactNode; deshabilitado?: boolean;
}) {
  const { c } = useTema();
  const enCabecera = useEnCabecera();
  sobreCabecera = !!sobreCabecera && enCabecera;
  const fondo = sobreCabecera
    ? seleccionado ? c.cabeceraActivo : c.cabeceraChip
    : seleccionado ? (color ?? c.principal) : c.superficie;
  const tinta = sobreCabecera
    ? seleccionado ? c.sobreCabeceraActivo : c.sobreCabecera
    : seleccionado ? (color ? '#FFFFFF' : c.sobrePrincipal) : c.texto;
  const borde = sobreCabecera ? (seleccionado ? c.cabeceraActivo : 'transparent') : seleccionado ? fondo : c.borde;
  return (
    <Pressable
      onPress={deshabilitado ? undefined : onPress}
      accessibilityRole="button"
      accessibilityState={{ selected: !!seleccionado, disabled: !!deshabilitado }}
      hitSlop={{ top: 4, bottom: 4 }}
      style={({ pressed }) => ({
        minHeight: 44, borderRadius: radio.pill, borderWidth: 1.5, borderColor: borde, backgroundColor: fondo,
        paddingLeft: izquierda ? 5 : 14, paddingRight: 14, flexDirection: 'row', alignItems: 'center', gap: 7,
        opacity: deshabilitado ? 0.4 : pressed ? 0.8 : 1,
      })}
    >
      {izquierda}
      {Icono ? <Icono size={16} color={tinta} strokeWidth={2.2} /> : null}
      <Text maxFontSizeMultiplier={1.3} style={{ fontFamily: fuentes.semi, fontSize: 14, color: tinta }}>{texto}</Text>
    </Pressable>
  );
}

export function ChipEscuela({ nombre, color }: { nombre: string | null | undefined; color?: string | null }) {
  const { c } = useTema();
  if (!nombre) return null;
  const { fondo, tinta } = tintaDe(color, c);
  return (
    <View style={{ backgroundColor: fondo, borderRadius: radio.pill, paddingHorizontal: 8, height: 22, justifyContent: 'center', alignSelf: 'flex-start' }}>
      <Text numberOfLines={1} maxFontSizeMultiplier={1.2} style={{ fontFamily: fuentes.semi, fontSize: 12, color: tinta }}>{nombre}</Text>
    </View>
  );
}

export type Estado =
  | 'programado' | 'en_curso' | 'en_pausa' | 'finalizado' | 'cancelado' | 'vinculado' | 'pendiente'
  | 'expirado' | 'verificado' | 'en_revision' | 'rechazado' | 'pagado' | 'ausente' | 'sin_servicio';

const TEXTO_ESTADO: Record<Estado, string> = {
  programado: 'Programado', en_curso: 'En curso', en_pausa: 'En pausa', finalizado: 'Finalizado', cancelado: 'Cancelado',
  vinculado: 'Vinculado', pendiente: 'Pendiente', expirado: 'Expirado', verificado: 'Verificado',
  en_revision: 'En revisión', rechazado: 'Rechazado', pagado: 'Pagado', ausente: 'No va hoy', sin_servicio: 'Hoy no pasa',
};

export function EtiquetaEstado({ estado, texto }: { estado: Estado; texto?: string }) {
  const { c } = useTema();
  const tono: Record<Estado, [string, string]> = {
    programado: [c.superficie2, c.texto2],
    en_curso: [c.acentoSuave, c.acentoTinta],
    en_pausa: [c.alertaSuave, c.alertaTinta],
    finalizado: [c.exitoSuave, c.exitoTinta],
    cancelado: [c.peligroSuave, c.peligroTinta],
    vinculado: [c.exitoSuave, c.exitoTinta],
    pendiente: [c.alertaSuave, c.alertaTinta],
    expirado: [c.peligroSuave, c.peligroTinta],
    verificado: [c.exitoSuave, c.exitoTinta],
    en_revision: [c.alertaSuave, c.alertaTinta],
    rechazado: [c.peligroSuave, c.peligroTinta],
    pagado: [c.exitoSuave, c.exitoTinta],
    ausente: [c.superficie2, c.texto2],
    sin_servicio: [c.superficie2, c.texto2],
  };
  const [fondo, tinta] = tono[estado];
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, height: 28, paddingHorizontal: 10, borderRadius: radio.pill, backgroundColor: fondo, alignSelf: 'flex-start' }}>
      {estado === 'en_curso' ? <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: c.acento }} /> : null}
      <Text maxFontSizeMultiplier={1.2} style={{ fontFamily: fuentes.tituloSuave, fontSize: 12.5, color: tinta }}>{texto ?? TEXTO_ESTADO[estado]}</Text>
    </View>
  );
}
