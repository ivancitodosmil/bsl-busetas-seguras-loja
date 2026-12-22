import React from 'react';
import { Pressable, Text, View } from 'react-native';
import { Check } from 'lucide-react-native';
import type { Nino } from '../../../hooks/useRecorridoActivo';
import { fuentes, radio, TACTIL_CONDUCCION, useTema } from '../../../tema';
import { Avatar, Texto } from '../../../ui';
import { hora } from '../../../utils';

export function FilaNino({ nino, accion, detalle, apagada }: { nino: Nino; accion: React.ReactNode; detalle?: string | null; apagada?: boolean }) {
  const { c } = useTema();
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 68, paddingVertical: 6, opacity: apagada ? 0.75 : 1 }}>
      <Avatar nombre={nino.nombre} color={nino.color} tam={44} />
      <View style={{ flex: 1 }}>
        <Text maxFontSizeMultiplier={1.3} numberOfLines={1} style={{ fontFamily: 'Inter_700Bold', fontSize: 17, lineHeight: 22, color: c.texto }}>{nino.nombre}</Text>
        {detalle ? <Texto v="medio" color="texto3" numberOfLines={2} style={{ fontSize: 14, lineHeight: 19 }}>{detalle}</Texto> : null}
      </View>
      {accion}
    </View>
  );
}

export function BotonHecho({ nino, cuando, onDeshacer }: { nino: Nino; cuando: string; onDeshacer: () => void }) {
  const { c } = useTema();
  return (
    <Pressable
      onPress={onDeshacer}
      accessibilityRole="button"
      accessibilityLabel={`${nino.nombre}, ${hora(cuando)}. Toca para deshacer`}
      style={{ minHeight: TACTIL_CONDUCCION, minWidth: 132, borderRadius: radio.tarjeta, backgroundColor: c.exitoSuave, paddingHorizontal: 12, alignItems: 'center', justifyContent: 'center' }}
    >
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
        <Check size={18} color={c.exitoTinta} strokeWidth={2.4} />
        <Texto v="subtitulo" color="exitoTinta" style={{ fontVariant: ['tabular-nums'] }}>{hora(cuando)}</Texto>
      </View>
      <Texto v="nota" color="exitoTinta">toca para deshacer</Texto>
    </Pressable>
  );
}

export function SelloAusente({ nombre }: { nombre: string }) {
  const { c } = useTema();
  return (
    <View
      accessible
      accessibilityLabel={`${nombre} no va hoy`}
      style={{ borderWidth: 1.5, borderColor: c.alerta, borderRadius: 6, paddingHorizontal: 8, paddingVertical: 3, transform: [{ rotate: '-2deg' }] }}
    >
      <Text maxFontSizeMultiplier={1.2} style={{ fontFamily: fuentes.titulo, fontSize: 12, letterSpacing: 0.4, color: c.alerta }}>NO VA</Text>
    </View>
  );
}
