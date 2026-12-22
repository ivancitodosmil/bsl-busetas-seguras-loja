import React from 'react';
import { Text, TextProps, TextStyle } from 'react-native';
import { Colores, fuentes, useTema } from '../tema';

const VARIANTES = {
  display: { fontFamily: fuentes.titulo, fontSize: 32, lineHeight: 36, letterSpacing: -1 },
  titulo: { fontFamily: fuentes.tituloSuave, fontSize: 22, lineHeight: 28, letterSpacing: -0.4 },
  subtitulo: { fontFamily: fuentes.tituloSuave, fontSize: 18, lineHeight: 24, letterSpacing: -0.2 },
  seccion: { fontFamily: fuentes.tituloSuave, fontSize: 17, lineHeight: 22 },
  cuerpo: { fontFamily: fuentes.cuerpo, fontSize: 16, lineHeight: 24 },
  fuerte: { fontFamily: fuentes.semi, fontSize: 16, lineHeight: 22 },
  medio: { fontFamily: fuentes.cuerpo, fontSize: 15, lineHeight: 21 },
  medioFuerte: { fontFamily: fuentes.semi, fontSize: 15, lineHeight: 21 },
  nota: { fontFamily: fuentes.cuerpo, fontSize: 13, lineHeight: 18 },
  cifra: { fontFamily: fuentes.titulo, fontSize: 26, lineHeight: 30, letterSpacing: -0.6, fontVariant: ['tabular-nums'] },
} satisfies Record<string, TextStyle>;

export type VarianteTexto = keyof typeof VARIANTES;

interface PropiedadesTexto extends TextProps {
  v?: VarianteTexto;
  color?: keyof Colores | (string & {});
  centro?: boolean;
}

export function Texto({ v = 'cuerpo', color = 'texto', centro, style, ...resto }: PropiedadesTexto) {
  const { c } = useTema();
  const tono = (c as Record<string, string>)[color] ?? color;
  return (
    <Text
      maxFontSizeMultiplier={1.4}
      {...resto}
      style={[VARIANTES[v] as TextStyle, { color: tono }, centro && { textAlign: 'center' }, style]}
    />
  );
}
