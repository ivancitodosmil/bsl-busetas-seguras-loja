import React, { useEffect, useRef, useState } from 'react';
import { Animated, Easing, KeyboardAvoidingView, Modal, Pressable, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { X } from 'lucide-react-native';
import { esp, fuentes, margen, radio, useTema } from '../tema';
import { useMovimientoReducido } from './movimiento';
import { Boton } from './botones';
import { Texto } from './texto';

export function HojaInferior({
  visible, onCerrar, titulo, texto, children, pie,
}: { visible: boolean; onCerrar: () => void; titulo?: string; texto?: string; children?: React.ReactNode; pie?: React.ReactNode }) {
  const { c } = useTema();
  const bordes = useSafeAreaInsets();
  const reducido = useMovimientoReducido();
  const y = useRef(new Animated.Value(1)).current;
  const [montada, setMontada] = useState(visible);

  useEffect(() => {
    if (visible) {
      setMontada(true);
      Animated.timing(y, { toValue: 0, duration: reducido ? 0 : 280, easing: Easing.out(Easing.poly(4)), useNativeDriver: true }).start();
    } else if (montada) {
      Animated.timing(y, { toValue: 1, duration: reducido ? 0 : 180, easing: Easing.in(Easing.quad), useNativeDriver: true }).start(() => setMontada(false));
    }
  }, [visible]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!montada) return null;
  return (
    <Modal transparent visible statusBarTranslucent navigationBarTranslucent animationType="none" onRequestClose={onCerrar}>
      <KeyboardAvoidingView style={{ flex: 1, justifyContent: 'flex-end' }} behavior="padding">
        <Animated.View style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: c.velo, opacity: y.interpolate({ inputRange: [0, 1], outputRange: [1, 0] }) }}>
          <Pressable style={{ flex: 1 }} onPress={onCerrar} accessibilityLabel="Cerrar" accessibilityRole="button" />
        </Animated.View>
        <Animated.View
          accessibilityViewIsModal
          style={{
            backgroundColor: c.superficie, borderTopLeftRadius: radio.hoja, borderTopRightRadius: radio.hoja, maxHeight: '88%',
            paddingBottom: bordes.bottom + esp.lg, transform: [{ translateY: y.interpolate({ inputRange: [0, 1], outputRange: [0, 640] }) }],
          }}
        >
          <View style={{ alignItems: 'center', paddingTop: 10, paddingBottom: 6 }}>
            <View style={{ width: 40, height: 4, borderRadius: 2, backgroundColor: c.borde }} />
          </View>
          {titulo ? (
            <View style={{ flexDirection: 'row', alignItems: 'flex-start', paddingHorizontal: margen, paddingTop: 6, gap: 12 }}>
              <View style={{ flex: 1, gap: 4 }}>
                <Text accessibilityRole="header" maxFontSizeMultiplier={1.3} style={{ fontFamily: fuentes.titulo, fontSize: 22, lineHeight: 28, letterSpacing: -0.4, color: c.texto }}>{titulo}</Text>
                {texto ? <Texto v="medio" color="texto2">{texto}</Texto> : null}
              </View>
              <Pressable onPress={onCerrar} hitSlop={12} accessibilityRole="button" accessibilityLabel="Cerrar" style={{ width: 36, height: 36, borderRadius: 18, backgroundColor: c.superficie2, alignItems: 'center', justifyContent: 'center' }}>
                <X size={18} color={c.texto2} />
              </Pressable>
            </View>
          ) : null}
          <ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: margen, paddingTop: esp.lg, gap: esp.md }}>
            {children}
          </ScrollView>
          {pie ? <View style={{ paddingHorizontal: margen, paddingTop: esp.lg, gap: esp.sm }}>{pie}</View> : null}
        </Animated.View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

export function ModalConfirmar({
  visible, titulo, mensaje, confirmar = 'Confirmar', cancelar = 'Cancelar', peligro, cargando, onConfirmar, onCancelar, children,
}: {
  visible: boolean; titulo: string; mensaje?: string; confirmar?: string; cancelar?: string; peligro?: boolean; cargando?: boolean;
  onConfirmar: () => void; onCancelar: () => void; children?: React.ReactNode;
}) {
  const apilar = confirmar.length > 12 || cancelar.length > 12;
  const { c } = useTema();
  return (
    <Modal transparent visible={visible} statusBarTranslucent navigationBarTranslucent animationType="fade" onRequestClose={onCancelar}>
      <View style={{ flex: 1, backgroundColor: c.velo, alignItems: 'center', justifyContent: 'center', padding: 24 }}>
        <View accessibilityViewIsModal accessibilityRole="alert" style={{ width: '100%', maxWidth: 400, backgroundColor: c.superficie, borderRadius: radio.hoja, padding: esp.xl, gap: esp.md }}>
          <Texto v="subtitulo" accessibilityRole="header">{titulo}</Texto>
          {mensaje ? <Texto v="cuerpo" color="texto2">{mensaje}</Texto> : null}
          {children}
          <View style={{ flexDirection: apilar ? 'column-reverse' : 'row', gap: esp.sm, marginTop: esp.sm }}>
            <Boton titulo={cancelar} variante="secundario" onPress={onCancelar} estilo={apilar ? undefined : { flex: 1 }} deshabilitado={cargando} />
            <Boton titulo={confirmar} variante={peligro ? 'peligro' : 'primario'} onPress={onConfirmar} cargando={cargando} estilo={apilar ? undefined : { flex: 1 }} />
          </View>
        </View>
      </View>
    </Modal>
  );
}
