import { ViewStyle } from 'react-native';
import { type Colores } from './colores';

export const fuentes = {
  titulo: 'Manrope_800ExtraBold',
  tituloSuave: 'Manrope_700Bold',
  cuerpo: 'Inter_400Regular',
  medio: 'Inter_500Medium',
  semi: 'Inter_600SemiBold',
  fuerte: 'Inter_600SemiBold',
} as const;

export const esp = { xs: 4, sm: 8, md: 12, lg: 16, xl: 20, xxl: 24, xxxl: 32 } as const;

export const radio = { campo: 12, tarjeta: 14, grande: 16, hoja: 24, cabecera: 24, pill: 999 } as const;

export const margen = 20;

export const TACTIL = 48;

export const TACTIL_CONDUCCION = 56;

export function sombra(c: Colores, _nivel: 1 | 2 = 1): ViewStyle {
  return { borderWidth: 1, borderColor: c.borde };
}
