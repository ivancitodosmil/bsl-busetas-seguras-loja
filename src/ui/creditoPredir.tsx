import React from 'react';
import { Pressable, StyleProp, Text, ViewStyle } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NavAcceso } from '../navegacion/tipos';
import { fuentes, useTema } from '../tema';

export function CreditoPredir({ estilo }: { estilo?: StyleProp<ViewStyle> }) {
  const { c } = useTema();
  const navegacion = useNavigation<NavAcceso>();
  return (
    <Pressable
      onPress={() => navegacion.navigate('AcercaDe')}
      accessibilityRole="button"
      accessibilityLabel="Hecho por Predir. Acerca de nosotros"
      hitSlop={8}
      style={({ pressed }) => [{ minHeight: 44, alignItems: 'center', justifyContent: 'center', opacity: pressed ? 0.6 : 1 }, estilo]}
    >
      <Text maxFontSizeMultiplier={1.3} style={{ fontFamily: fuentes.cuerpo, fontSize: 14, color: c.texto2 }}>
        Hecho por <Text style={{ fontFamily: fuentes.semi, color: c.principal }}>Predir</Text>
      </Text>
    </Pressable>
  );
}
