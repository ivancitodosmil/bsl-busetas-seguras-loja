import React from 'react';
import {
    ActivityIndicator, Platform, Pressable, StyleProp, StyleSheet, Text, View, ViewStyle
} from 'react-native';
import { type LucideIcon } from 'lucide-react-native';
import { fuentes, radio, TACTIL_CONDUCCION, useEnCabecera, useTema } from '../tema';

type VarianteBoton = 'primario' | 'tinta' | 'secundario' | 'peligro' | 'fantasma' | 'exito';

interface PropiedadesBoton {
  titulo: string;
  onPress?: () => void;
  variante?: VarianteBoton;
  tamano?: 'normal' | 'conduccion' | 'compacto';
  icono?: LucideIcon;
  cargando?: boolean;
  deshabilitado?: boolean;
  estilo?: StyleProp<ViewStyle>;
  ancho?: boolean;
  etiqueta?: string;
  colores?: { fondo: string; tinta: string; borde?: string };
}

export function Boton({
  titulo, onPress, variante = 'primario', tamano = 'normal', icono: Icono, cargando, deshabilitado, estilo, ancho, etiqueta, colores,
}: PropiedadesBoton) {
  const { c } = useTema();
  const pal: Record<VarianteBoton, { fondo: string; tinta: string; borde?: string }> = {
    primario: { fondo: c.acento, tinta: c.sobreAcento },
    tinta: { fondo: c.cabeceraActivo, tinta: c.sobreCabeceraActivo },
    exito: { fondo: c.exito, tinta: '#FFFFFF' },
    secundario: { fondo: c.superficie, tinta: c.texto, borde: c.principal },
    peligro: { fondo: c.peligroSuave, tinta: c.peligroTinta },
    fantasma: { fondo: 'transparent', tinta: c.principal },
  };
  const p = colores ?? pal[variante];
  const alto = tamano === 'conduccion' ? TACTIL_CONDUCCION + 4 : tamano === 'compacto' ? 40 : 56;
  const inactivo = deshabilitado || cargando;
  const lleno = ancho ?? tamano !== 'compacto';
  return (
    <Pressable
      onPress={inactivo ? undefined : onPress}
      disabled={inactivo}
      accessibilityRole="button"
      accessibilityLabel={etiqueta ?? titulo}
      accessibilityState={{ disabled: !!inactivo, busy: !!cargando }}
      android_ripple={{ color: 'rgba(0,0,0,0.12)' }}
      hitSlop={tamano === 'compacto' ? 6 : 0}
      style={({ pressed }) => [
        {
          height: alto,
          borderRadius: radio.pill,
          backgroundColor: p.fondo,
          borderWidth: p.borde ? 1.5 : 0,
          borderColor: p.borde,
          paddingHorizontal: tamano === 'compacto' ? 16 : 20,
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 8,
          overflow: 'hidden',
          alignSelf: lleno ? 'stretch' : 'flex-start',
          opacity: deshabilitado ? 0.45 : 1,
          transform: [{ scale: pressed && !inactivo ? 0.98 : 1 }],
        },
        estilo,
      ]}
    >
      {cargando ? (
        <ActivityIndicator color={p.tinta} />
      ) : (
        <>
          {Icono ? <Icono size={tamano === 'compacto' ? 17 : 20} color={p.tinta} strokeWidth={2.2} /> : null}
          <Text
            numberOfLines={1}
            maxFontSizeMultiplier={1.3}
            style={{
              fontFamily: fuentes.tituloSuave,
              fontSize: tamano === 'conduccion' ? 18 : tamano === 'compacto' ? 14 : 16.5,
              color: p.tinta,
            }}
          >
            {titulo}
          </Text>
        </>
      )}
    </Pressable>
  );
}

export function BotonIcono({
  icono: Icono, onPress, etiqueta, sobreCabecera, contador, tam = 44, color,
}: {
  icono: LucideIcon; onPress?: () => void; etiqueta: string; sobreCabecera?: boolean; contador?: number; tam?: number; color?: string;
}) {
  const { c } = useTema();
  const enCabecera = useEnCabecera();
  sobreCabecera = !!sobreCabecera && enCabecera;
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={contador ? `${etiqueta}, ${contador} sin leer` : etiqueta}
      hitSlop={6}
      android_ripple={{ color: 'rgba(128,128,128,0.25)', borderless: true, radius: tam / 2 }}
      style={({ pressed }) => ({
        width: tam, height: tam, borderRadius: tam / 2, alignItems: 'center', justifyContent: 'center',
        backgroundColor: sobreCabecera ? c.cabeceraChip : c.superficie2,
        opacity: pressed && Platform.OS === 'ios' ? 0.7 : 1,
      })}
    >
      <Icono size={21} color={color ?? (sobreCabecera ? c.sobreCabecera : c.texto)} strokeWidth={2} />
      {contador ? (
        <View style={[estilos.contador, { backgroundColor: c.peligro, borderColor: sobreCabecera ? c.cabecera : c.fondo }]}>
          <Text allowFontScaling={false} style={[estilos.contadorTexto]}>{contador > 9 ? '9+' : contador}</Text>
        </View>
      ) : null}
    </Pressable>
  );
}

const estilos = StyleSheet.create({
  contador: { position: 'absolute', top: -3, right: -3, minWidth: 20, height: 20, borderRadius: 10, borderWidth: 2, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 4 },
  contadorTexto: { fontFamily: fuentes.tituloSuave, fontSize: 11, color: '#FFFFFF' },
});
