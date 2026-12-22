import React from 'react';
import {
    KeyboardAvoidingView, RefreshControl,
    ScrollView, StyleProp, Text, View, ViewStyle
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { ArrowLeft } from 'lucide-react-native';
import { EnCabecera, esp, fuentes, margen, radio, useTema } from '../tema';
import { BotonIcono } from './botones';
import { Texto } from './texto';

interface PropiedadesPantalla {
  titulo: string;
  sobretitulo?: string;
  subtitulo?: string;
  onAtras?: () => void;
  derecha?: React.ReactNode;
  bajoTitulo?: React.ReactNode;
  children: React.ReactNode;
  desplazable?: boolean;
  refrescando?: boolean;
  onRefrescar?: () => void;
  pie?: React.ReactNode;
  conBarra?: boolean;
  estiloContenido?: StyleProp<ViewStyle>;
  solape?: number;
}

export const ALTO_BARRA = 68;

export function Pantalla({
  titulo, sobretitulo, subtitulo, onAtras, derecha, bajoTitulo, children, desplazable = true, refrescando, onRefrescar,
  pie, conBarra, estiloContenido, solape = 0,
}: PropiedadesPantalla) {
  const { c, oscuro } = useTema();
  const bordes = useSafeAreaInsets();
  const raiz = !onAtras;
  const fondoInferior = (conBarra ? ALTO_BARRA : 0) + bordes.bottom + esp.xxl;
  const lineaBajo = [sobretitulo, subtitulo].filter(Boolean).join('. ');

  const encabezadoRaiz = (
    <EnCabecera>
      <View style={{ backgroundColor: c.cabecera, paddingTop: bordes.top + esp.md, paddingHorizontal: margen, paddingBottom: (bajoTitulo ? 18 : 22) + solape, borderBottomLeftRadius: radio.cabecera, borderBottomRightRadius: radio.cabecera }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <View style={{ flex: 1, gap: 2 }}>
            <Text
              accessibilityRole="header"
              numberOfLines={2}
              maxFontSizeMultiplier={1.3}
              style={{ fontFamily: fuentes.titulo, fontSize: 28, lineHeight: 34, letterSpacing: -0.6, color: c.sobreCabecera }}
            >
              {titulo}
            </Text>
            {lineaBajo ? (
              <Text maxFontSizeMultiplier={1.3} style={{ fontFamily: fuentes.medio, fontSize: 13.5, lineHeight: 19, color: c.sobreCabecera2 }}>{lineaBajo}</Text>
            ) : null}
          </View>
          {derecha}
        </View>
        {bajoTitulo ? <View style={{ marginTop: esp.lg }}>{bajoTitulo}</View> : null}
      </View>
    </EnCabecera>
  );

  const encabezado = raiz ? encabezadoRaiz : (
    <View style={{ paddingTop: bordes.top + esp.sm, paddingHorizontal: margen, paddingBottom: esp.sm, backgroundColor: c.fondo }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 48 }}>
        <BotonIcono icono={ArrowLeft} onPress={onAtras} etiqueta="Volver" />
        <View style={{ flex: 1 }}>
          <Texto v="subtitulo" accessibilityRole="header" numberOfLines={1}>{titulo}</Texto>
          {lineaBajo ? <Texto v="nota" color="texto2" numberOfLines={1}>{lineaBajo}</Texto> : null}
        </View>
        {derecha}
      </View>
      {bajoTitulo ? <View style={{ marginTop: esp.md }}>{bajoTitulo}</View> : null}
    </View>
  );

  const cuerpo = (
    <View style={[{ paddingHorizontal: margen, gap: raiz ? esp.md : esp.lg, marginTop: raiz ? (solape ? -solape : esp.lg) : esp.md }, estiloContenido]}>{children}</View>
  );

  return (
    <View style={{ flex: 1, backgroundColor: c.fondo }}>
      <StatusBar style={oscuro ? 'light' : 'dark'} />
      {desplazable ? (
        <ScrollView
          contentContainerStyle={{ paddingBottom: pie ? esp.xl : fondoInferior }}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
          refreshControl={onRefrescar ? <RefreshControl refreshing={!!refrescando} onRefresh={onRefrescar} tintColor={c.principal} colors={[c.principal]} progressViewOffset={bordes.top} /> : undefined}
        >
          {encabezado}
          {cuerpo}
        </ScrollView>
      ) : (
        <>
          {encabezado}
          <View style={{ flex: 1 }}>{cuerpo}</View>
        </>
      )}
      {pie ? (
        <View style={{ paddingHorizontal: margen, paddingTop: esp.md, paddingBottom: bordes.bottom + esp.md, backgroundColor: c.superficie, borderTopWidth: 1, borderTopColor: c.borde, gap: esp.sm }}>
          {pie}
        </View>
      ) : null}
    </View>
  );
}

export function ConTeclado({ children }: { children: React.ReactNode }) {
  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior="padding">
      {children}
    </KeyboardAvoidingView>
  );
}
