import React from 'react';
import { Platform, Pressable, StyleProp, View, ViewStyle } from 'react-native';
import { esp, radio, sombra, useTema } from '../tema';
import { Texto } from './texto';

export function Tarjeta({
  children, onPress, estilo, elevacion = 1, etiqueta, plano,
}: {
  children: React.ReactNode; onPress?: () => void; estilo?: StyleProp<ViewStyle>; elevacion?: 1 | 2; etiqueta?: string; plano?: boolean;
}) {
  const { c } = useTema();
  const base: ViewStyle = {
    backgroundColor: plano ? c.superficie2 : c.superficie,
    borderRadius: radio.grande,
    padding: esp.lg,
    ...(plano ? {} : sombra(c, elevacion)),
  };
  if (!onPress) return <View style={[base, estilo]}>{children}</View>;
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={etiqueta}
      android_ripple={{ color: 'rgba(128,128,128,0.15)' }}
      style={({ pressed }) => [base, { overflow: Platform.OS === 'android' ? 'hidden' : 'visible', opacity: pressed && Platform.OS === 'ios' ? 0.9 : 1 }, estilo]}
    >
      {children}
    </Pressable>
  );
}

export function TituloSeccion({ titulo, accion, onAccion, estilo }: { titulo: string; accion?: string; onAccion?: () => void; estilo?: StyleProp<ViewStyle> }) {
  return (
    <View style={[{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: 32 }, estilo]}>
      <Texto v="seccion" accessibilityRole="header">{titulo}</Texto>
      {accion ? (
        <Pressable onPress={onAccion} hitSlop={12} accessibilityRole="button">
          <Texto v="medioFuerte" color="principal">{accion}</Texto>
        </Pressable>
      ) : null}
    </View>
  );
}
