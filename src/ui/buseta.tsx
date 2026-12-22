import React, { useEffect, useRef, useState } from 'react';
import { Animated, Easing, Image, StyleProp, View, ViewStyle } from 'react-native';
import Svg, { Path, Rect } from 'react-native-svg';
import { useTema } from '../tema';
import { useMovimientoReducido } from './movimiento';

const PROPORCION = 720 / 395;
const FOTO = require('../../assets/buseta.png');

export function BusetaFoto({ ancho, apagada, estilo }: { ancho: number; apagada?: boolean; estilo?: StyleProp<ViewStyle> }) {
  return (
    <View style={estilo} accessible={false} importantForAccessibility="no-hide-descendants">
      <Image source={FOTO} accessibilityIgnoresInvertColors resizeMode="contain" style={{ width: ancho, height: ancho / PROPORCION, opacity: apagada ? 0.45 : 1 }} />
    </View>
  );
}

/** Franja de calle con la buseta encima. `avance` va de 0 (salida) a 1 (última parada). */
export function CalleBuseta({
  avance = 0.5, anchoBuseta = 200, altoVia = 34, apagada, estilo,
}: { avance?: number; anchoBuseta?: number; altoVia?: number; apagada?: boolean; estilo?: StyleProp<ViewStyle> }) {
  const { c } = useTema();
  const reducido = useMovimientoReducido();
  const [ancho, setAncho] = useState(0);
  const x = useRef(new Animated.Value(0)).current;
  const primera = useRef(true);
  const recorrido = Math.max(0, ancho - anchoBuseta - 24);
  const destino = 12 + recorrido * Math.max(0, Math.min(1, avance));

  useEffect(() => {
    if (!ancho) return;
    if (reducido) {
      x.setValue(destino);
      return;
    }
    if (primera.current) x.setValue(-anchoBuseta);
    primera.current = false;
    Animated.timing(x, { toValue: destino, duration: 900, easing: Easing.bezier(0.16, 1, 0.3, 1), useNativeDriver: true }).start();
  }, [ancho, destino, anchoBuseta, reducido, x]);

  const altoBuseta = anchoBuseta / PROPORCION;
  const trazos = Math.ceil(ancho / 36);
  return (
    <View onLayout={(e) => setAncho(e.nativeEvent.layout.width)} accessible={false} style={[{ height: altoBuseta + altoVia * 0.55, overflow: 'hidden', justifyContent: 'flex-end' }, estilo]}>
      <View style={{ height: altoVia, backgroundColor: c.asfalto, justifyContent: 'flex-end', paddingBottom: 6 }}>
        <View style={{ flexDirection: 'row', gap: 16, marginLeft: 8 }}>
          {Array.from({ length: trazos }, (_, i) => <View key={i} style={{ width: 20, height: 3, borderRadius: 2, backgroundColor: c.acento }} />)}
        </View>
      </View>
      {ancho ? (
        <Animated.View style={{ position: 'absolute', left: 0, bottom: altoVia * 0.55, transform: [{ translateX: x }] }}>
          <BusetaFoto ancho={anchoBuseta} apagada={apagada} />
        </Animated.View>
      ) : null}
    </View>
  );
}

/** Buseta vista desde arriba, para el mapa. Apunta al norte; quien la usa la gira según el rumbo. */
export function BusetaArriba({ tam = 54, apagada }: { tam?: number; apagada?: boolean }) {
  const cuerpo = apagada ? '#8A919E' : '#FFC400';
  const techo = apagada ? '#A3A9B4' : '#FFD84D';
  const tinta = '#161A23';
  return (
    <Svg width={tam} height={tam} viewBox="0 0 54 54">
      <Rect x={12} y={1} width={30} height={52} rx={9} fill="#FFFFFF" />
      <Rect x={10.5} y={13} width={5} height={5} rx={1.5} fill={tinta} />
      <Rect x={38.5} y={13} width={5} height={5} rx={1.5} fill={tinta} />
      <Rect x={14.5} y={3.5} width={25} height={47} rx={7} fill={cuerpo} />
      <Path d="M17.5 14 Q27 7.5 36.5 14 L35 19.5 Q27 16.5 19 19.5 Z" fill={tinta} />
      <Rect x={18.5} y={22.5} width={17} height={20} rx={3} fill={techo} />
      <Rect x={16} y={21.5} width={1.8} height={21} rx={0.9} fill={tinta} />
      <Rect x={36.2} y={21.5} width={1.8} height={21} rx={0.9} fill={tinta} />
      <Rect x={19} y={45} width={16} height={3} rx={1.5} fill={tinta} />
    </Svg>
  );
}
