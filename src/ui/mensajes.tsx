import React, { createContext, useCallback, useContext, useMemo, useRef, useState } from 'react';
import {
    AccessibilityInfo, Animated, Easing, Pressable, Text, View
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { fuentes, radio, sombra, useTema } from '../tema';

interface OpcionesNotificacion { deshacer?: () => void; tipo?: 'exito' | 'error' | 'info'; duracion?: number }

interface Notificador { mostrar: (texto: string, o?: OpcionesNotificacion) => void }

const ContextoNotificador = createContext<Notificador>({ mostrar: () => {} });

export const useNotificador = () => useContext(ContextoNotificador);

export function ProveedorNotificador({ children }: { children: React.ReactNode }) {
  const { c } = useTema();
  const bordes = useSafeAreaInsets();
  const [t, setT] = useState<{ texto: string; o: OpcionesNotificacion; id: number } | null>(null);
  const y = useRef(new Animated.Value(0)).current;
  const reloj = useRef<ReturnType<typeof setTimeout> | null>(null);

  const ocultar = useCallback(() => {
    Animated.timing(y, { toValue: 0, duration: 160, useNativeDriver: true }).start(() => setT(null));
  }, [y]);

  const mostrar = useCallback((texto: string, o: OpcionesNotificacion = {}) => {
    if (reloj.current) clearTimeout(reloj.current);
    setT({ texto, o, id: Date.now() });
    AccessibilityInfo.announceForAccessibility(texto);
    Animated.timing(y, { toValue: 1, duration: 240, easing: Easing.out(Easing.poly(4)), useNativeDriver: true }).start();
    reloj.current = setTimeout(ocultar, o.duracion ?? (o.deshacer ? 5000 : 3200));
  }, [y, ocultar]);

  const valor = useMemo(() => ({ mostrar }), [mostrar]);
  const tono = t?.o.tipo === 'error' ? c.peligro : t?.o.tipo === 'exito' ? c.exito : c.acento;

  return (
    <ContextoNotificador.Provider value={valor}>
      {children}
      {t ? (
        <Animated.View
          pointerEvents="box-none"
          style={{ position: 'absolute', left: 16, right: 16, bottom: bordes.bottom + 104, opacity: y, transform: [{ translateY: y.interpolate({ inputRange: [0, 1], outputRange: [16, 0] }) }] }}
        >
          <View style={{ backgroundColor: '#161A23', borderRadius: radio.tarjeta, paddingVertical: 12, paddingLeft: 14, paddingRight: 8, flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 52, ...sombra(c, 2), borderWidth: 0 }}>
            <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: tono }} />
            <Text style={{ flex: 1, fontFamily: fuentes.medio, fontSize: 14.5, lineHeight: 20, color: '#FFFFFF' }}>{t.texto}</Text>
            {t.o.deshacer ? (
              <Pressable onPress={() => { t.o.deshacer?.(); ocultar(); }} hitSlop={10} accessibilityRole="button" style={{ paddingHorizontal: 12, height: 36, justifyContent: 'center' }}>
                <Text style={{ fontFamily: fuentes.fuerte, fontSize: 14.5, color: '#FFC400' }}>Deshacer</Text>
              </Pressable>
            ) : null}
          </View>
        </Animated.View>
      ) : null}
    </ContextoNotificador.Provider>
  );
}
