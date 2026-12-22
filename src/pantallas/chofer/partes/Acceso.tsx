import React from 'react';
import { Pressable, View } from 'react-native';
import type { LucideIcon } from 'lucide-react-native';
import { Texto } from '../../../ui';
import { useTema } from '../../../tema';

export function Acceso({ icono: Icono, texto, onPress }: { icono: LucideIcon; texto: string; onPress: () => void }) {
  const { c } = useTema();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={texto}
      android_ripple={{ color: 'rgba(128,128,128,0.15)' }}
      style={({ pressed }) => ({ flex: 1, minHeight: 72, alignItems: 'center', justifyContent: 'center', gap: 6, opacity: pressed ? 0.75 : 1 })}
    >
      <View style={{ width: 40, height: 40, borderRadius: 12, backgroundColor: c.principalSuave, alignItems: 'center', justifyContent: 'center' }}>
        <Icono size={20} color={c.principal} strokeWidth={2} />
      </View>
      <Texto v="nota" color="texto" style={{ textAlign: 'center' }} numberOfLines={1}>{texto}</Texto>
    </Pressable>
  );
}
