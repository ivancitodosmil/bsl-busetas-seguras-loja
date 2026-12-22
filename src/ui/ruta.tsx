import React, { useEffect, useRef } from 'react';
import { Animated, Easing, Text, View } from 'react-native';
import { Bus, Check, Home } from 'lucide-react-native';
import { fuentes, useTema } from '../tema';
import { useMovimientoReducido } from './movimiento';

export interface ParadaLinea {
  clave: string;
  titulo: string;
  detalle?: string;
  hora?: string;
  hecha?: boolean;
  tuya?: boolean;
}

const RIEL = 28;

function Pulso({ color, activo }: { color: string; activo: boolean }) {
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (!activo) return;
    const bucle = Animated.loop(Animated.timing(v, { toValue: 1, duration: 1600, easing: Easing.out(Easing.quad), useNativeDriver: true }));
    bucle.start();
    return () => bucle.stop();
  }, [activo, v]);
  if (!activo) return null;
  return (
    <Animated.View
      pointerEvents="none"
      style={{
        position: 'absolute', width: 30, height: 30, borderRadius: 12, backgroundColor: color,
        opacity: v.interpolate({ inputRange: [0, 1], outputRange: [0.45, 0] }),
        transform: [{ scale: v.interpolate({ inputRange: [0, 1], outputRange: [1, 2.1] }) }],
      }}
    />
  );
}

export function LineaParadas({ paradas, enVivo = false }: { paradas: ParadaLinea[]; enVivo?: boolean }) {
  const { c } = useTema();
  const reducido = useMovimientoReducido();
  const t = useRef(new Animated.Value(0)).current;
  const n = Math.max(1, paradas.length);
  const pista = c.borde;
  const lleno = c.exito;

  let k = -1;
  for (let i = 0; i < paradas.length; i++) {
    if (paradas[i].hecha) k = i;
    else break;
  }
  const terminado = k === paradas.length - 1;
  const conBuseta = enVivo && k >= 0 && !terminado;
  const destino = terminado ? n - 0.5 : Math.max(0.001, k + (conBuseta ? 1 : 0.5));
  const clave = k + '-' + conBuseta + '-' + n;

  useEffect(() => {
    if (reducido) {
      t.setValue(1);
      return;
    }
    t.setValue(0);
    Animated.timing(t, { toValue: 1, duration: Math.min(1100, 220 * Math.max(1, destino) + 250), easing: Easing.bezier(0.16, 1, 0.3, 1), useNativeDriver: true }).start();
  }, [clave, reducido, t]); // eslint-disable-line react-hooks/exhaustive-deps

  const tramo = (desde: number, hasta: number) => {
    const a = Math.min(0.999, Math.max(0, desde / destino));
    const b = Math.min(1, Math.max(a + 0.001, hasta / destino));
    return t.interpolate({ inputRange: [a, b], outputRange: [0, 1], extrapolate: 'clamp' });
  };

  return (
    <View accessibilityRole="list">
      {paradas.map((p, i) => {
        const primera = i === 0;
        const ultima = i === paradas.length - 1;
        const arribaLlena = !primera && i <= k;
        const abajoLlena = !ultima && (i < k || (i === k && conBuseta));
        const hecha = !!p.hecha;
        const rellenoArriba = tramo(i - 0.5, i);
        const rellenoAbajo = tramo(i, i + 0.5);
        const marca = tramo(i - 0.1, i + 0.05);
        const aviso = conBuseta && i === k ? '. La buseta va después de esta parada' : '';
        return (
          <View
            key={p.clave}
            accessible
            accessibilityLabel={p.titulo + (p.hora ? ', ' + p.hora : '') + (hecha ? ', ya pasó' : p.tuya ? ', tu parada' : '') + (p.detalle ? '. ' + p.detalle : '') + aviso}
            style={{ flexDirection: 'row', alignItems: 'stretch', minHeight: p.tuya ? 68 : 58, zIndex: conBuseta && i === k ? 1 : 0 }}
          >
            <View style={{ width: RIEL, alignItems: 'center' }}>
              <View style={{ flex: 1, width: 4, marginBottom: -2 }}>
                {!primera ? <View style={{ position: 'absolute', top: 0, bottom: 0, left: 0, right: 0, backgroundColor: pista }} /> : null}
                {arribaLlena ? <Animated.View style={{ position: 'absolute', top: 0, bottom: 0, left: 0, right: 0, backgroundColor: lleno, transformOrigin: 'top', transform: [{ scaleY: rellenoArriba }] }} /> : null}
              </View>
              {p.tuya ? (
                <View style={{ zIndex: 2, alignItems: 'center', justifyContent: 'center', marginVertical: -2 }}>
                  <Pulso color={c.acento} activo={enVivo && !reducido} />
                  <View style={{ width: 30, height: 30, borderRadius: 10, backgroundColor: c.acento, borderWidth: 3, borderColor: c.superficie, alignItems: 'center', justifyContent: 'center', }}>
                    <Home size={14} color={c.sobreAcento} strokeWidth={2.6} />
                  </View>
                </View>
              ) : hecha ? (
                <View style={{ zIndex: 2, width: 22, height: 22, borderRadius: 11, backgroundColor: c.superficie, alignItems: 'center', justifyContent: 'center' }}>
                  <View style={{ position: 'absolute', width: 22, height: 22, borderRadius: 11, borderWidth: 3, borderColor: pista }} />
                  <Animated.View style={{ width: 22, height: 22, borderRadius: 11, backgroundColor: lleno, alignItems: 'center', justifyContent: 'center', opacity: marca, transform: [{ scale: marca.interpolate({ inputRange: [0, 1], outputRange: [0.5, 1] }) }] }}>
                    <Check size={13} color="#FFFFFF" strokeWidth={3.4} />
                  </Animated.View>
                </View>
              ) : (
                <View style={{ zIndex: 2, width: 18, height: 18, borderRadius: 9, backgroundColor: c.superficie, borderWidth: 3, borderColor: pista }} />
              )}
              <View style={{ flex: 1, width: 4, marginTop: -2 }}>
                {!ultima ? <View style={{ position: 'absolute', top: 0, bottom: 0, left: 0, right: 0, backgroundColor: pista }} /> : null}
                {abajoLlena ? <Animated.View style={{ position: 'absolute', top: 0, bottom: 0, left: 0, right: 0, backgroundColor: lleno, transformOrigin: 'top', transform: [{ scaleY: rellenoAbajo }] }} /> : null}
                {conBuseta && i === k ? (
                  <Animated.View
                    style={{
                      position: 'absolute', bottom: -14, left: -13, width: 30, height: 30, borderRadius: 10, backgroundColor: c.asfalto,
                      borderWidth: 3, borderColor: c.superficie, alignItems: 'center', justifyContent: 'center', zIndex: 3,
                      opacity: t.interpolate({ inputRange: [0.85, 1], outputRange: [0, 1], extrapolate: 'clamp' }),
                      transform: [{ scale: t.interpolate({ inputRange: [0.85, 1], outputRange: [0.6, 1], extrapolate: 'clamp' }) }],
                    }}
                  >
                    <Bus size={14} color={c.acento} strokeWidth={2.4} />
                  </Animated.View>
                ) : null}
              </View>
            </View>
            <View
              style={{
                flex: 1, flexDirection: 'row', alignItems: 'center', gap: 10, marginLeft: p.tuya ? 8 : 12, paddingVertical: 8,
                ...(p.tuya ? { backgroundColor: c.acentoSuave, borderRadius: 12, paddingHorizontal: 10 } : null),
              }}
            >
              <View style={{ flex: 1 }}>
                <Text maxFontSizeMultiplier={1.3} style={{ fontFamily: fuentes.fuerte, fontSize: 15, color: c.texto }}>{p.titulo}</Text>
                {p.detalle ? <Text maxFontSizeMultiplier={1.3} style={{ fontFamily: fuentes.semi, fontSize: 12.5, lineHeight: 17, marginTop: 1, color: p.tuya ? c.alertaTinta : hecha ? c.exitoTinta : c.texto3 }}>{p.detalle}</Text> : null}
              </View>
              {p.hora ? (
                <Text maxFontSizeMultiplier={1.3} style={{ fontFamily: fuentes.titulo, fontSize: 15, color: c.texto, fontVariant: ['tabular-nums'] }}>{p.hora}</Text>
              ) : null}
            </View>
          </View>
        );
      })}
    </View>
  );
}
