import React, { useEffect, useRef } from 'react';
import { Animated, Easing, Pressable, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Home, type LucideIcon } from 'lucide-react-native';
import type { BottomTabBarProps } from '@react-navigation/bottom-tabs';
import { fuentes, useTema } from '../tema';
import { useMovimientoReducido } from './movimiento';

const SIN_CONTADORES: Record<string, number> = {};

function PildoraPestana({ activa, color }: { activa: boolean; color: string }) {
  const reducido = useMovimientoReducido();
  const v = useRef(new Animated.Value(activa ? 1 : 0)).current;
  useEffect(() => {
    if (reducido) v.setValue(activa ? 1 : 0);
    else Animated.timing(v, { toValue: activa ? 1 : 0, duration: activa ? 220 : 140, easing: Easing.bezier(0.16, 1, 0.3, 1), useNativeDriver: true }).start();
  }, [activa, reducido, v]);
  return (
    <Animated.View
      pointerEvents="none"
      style={{ position: 'absolute', width: 58, height: 30, borderRadius: 15, backgroundColor: color, opacity: v, transform: [{ scaleX: v.interpolate({ inputRange: [0, 1], outputRange: [0.5, 1] }) }] }}
    />
  );
}

export function crearBarraPestanas(iconos: Record<string, LucideIcon>, useContadores: () => Record<string, number> = () => SIN_CONTADORES) {
  return function BarraPestanas({ state, descriptors, navigation: navegacion }: BottomTabBarProps) {
    const { c } = useTema();
    const bordes = useSafeAreaInsets();
    const cuenta = useContadores();
    return (
      <View
        accessibilityRole="tablist"
        style={{
          position: 'absolute', left: 0, right: 0, bottom: 0, flexDirection: 'row', backgroundColor: c.superficie,
          borderTopWidth: 1, borderTopColor: c.borde, paddingTop: 8, paddingBottom: Math.max(bordes.bottom, 10), paddingHorizontal: 4,
        }}
      >
        {state.routes.map((ruta, i) => {
          const activa = state.index === i;
          const opciones = descriptors[ruta.key].options;
          const titulo = (opciones.title ?? ruta.name) as string;
          const Icono = iconos[ruta.name] ?? Home;
          const n = cuenta[ruta.name] ?? 0;
          const pulsar = () => {
            const e = navegacion.emit({ type: 'tabPress', target: ruta.key, canPreventDefault: true });
            if (!activa && !e.defaultPrevented) navegacion.navigate(ruta.name);
          };
          return (
            <Pressable
              key={ruta.key}
              onPress={pulsar}
              accessibilityRole="tab"
              accessibilityState={{ selected: activa }}
              accessibilityLabel={n ? `${titulo}, ${n} sin leer` : titulo}
              style={{ flex: 1, minHeight: 52, alignItems: 'center', justifyContent: 'center', gap: 4 }}
            >
              <View style={{ width: 58, height: 30, alignItems: 'center', justifyContent: 'center' }}>
                <PildoraPestana activa={activa} color={c.acento} />
                <View style={{ zIndex: 1 }}><Icono size={22} color={activa ? c.sobreAcento : c.texto3} strokeWidth={activa ? 2.4 : 2} /></View>
                {n > 0 ? (
                  <View style={{ position: 'absolute', top: -3, right: 10, minWidth: 18, height: 18, borderRadius: 9, backgroundColor: c.peligro, borderWidth: 2, borderColor: c.superficie, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 3 }}>
                    <Text style={{ fontFamily: fuentes.tituloSuave, fontSize: 10.5, color: '#FFFFFF' }}>{n > 9 ? '9+' : n}</Text>
                  </View>
                ) : null}
              </View>
              <Text maxFontSizeMultiplier={1.15} numberOfLines={1} style={{ fontFamily: activa ? fuentes.fuerte : fuentes.semi, fontSize: 12, color: activa ? c.texto : c.texto3 }}>{titulo}</Text>
            </Pressable>
          );
        })}
      </View>
    );
  };
}
