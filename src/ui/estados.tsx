import React, { useEffect, useRef } from 'react';
import { Animated, Easing, StyleProp, View, ViewStyle } from 'react-native';
import { WifiOff, type LucideIcon } from 'lucide-react-native';
import { esp, radio, sombra, useTema } from '../tema';
import { useMovimientoReducido } from './movimiento';
import { Boton } from './botones';
import { Texto } from './texto';

export function EstadoVacio({
  icono: Icono, titulo, texto, accion, onAccion, compacto,
}: { icono: LucideIcon; titulo: string; texto?: string; accion?: string; onAccion?: () => void; compacto?: boolean }) {
  const { c } = useTema();
  return (
    <View style={{ alignItems: 'center', gap: esp.sm, paddingVertical: compacto ? esp.xl : 40, paddingHorizontal: esp.lg }}>
      <View style={{ width: 64, height: 64, borderRadius: 32, backgroundColor: c.principalSuave, alignItems: 'center', justifyContent: 'center', marginBottom: 4 }}>
        <Icono size={28} color={c.principal} strokeWidth={2} />
      </View>
      <Texto v="subtitulo" centro>{titulo}</Texto>
      {texto ? <Texto v="medio" color="texto2" centro style={{ maxWidth: 300 }}>{texto}</Texto> : null}
      {accion ? <Boton titulo={accion} onPress={onAccion} ancho={false} estilo={{ marginTop: esp.sm, paddingHorizontal: 28, alignSelf: 'center' }} /> : null}
    </View>
  );
}

export function EstadoError({ titulo = 'No pudimos cargar esto', texto, onReintentar, onSoporte }: { titulo?: string; texto?: string; onReintentar?: () => void; onSoporte?: () => void }) {
  const { c } = useTema();
  return (
    <View style={{ alignItems: 'center', gap: esp.sm, paddingVertical: 36, paddingHorizontal: esp.lg }}>
      <View style={{ width: 64, height: 64, borderRadius: 32, backgroundColor: c.peligroSuave, alignItems: 'center', justifyContent: 'center', marginBottom: 4 }}>
        <WifiOff size={28} color={c.peligroTinta} strokeWidth={2} />
      </View>
      <Texto v="subtitulo" centro>{titulo}</Texto>
      <Texto v="medio" color="texto2" centro style={{ maxWidth: 300 }}>{texto ?? 'Revisa tu conexión a internet y vuelve a intentar.'}</Texto>
      {onReintentar ? <Boton titulo="Reintentar" onPress={onReintentar} ancho={false} estilo={{ marginTop: esp.sm, paddingHorizontal: 28, alignSelf: 'center' }} /> : null}
      {onSoporte ? <Boton titulo="Hablar con soporte" variante="fantasma" onPress={onSoporte} ancho={false} estilo={{ alignSelf: 'center' }} /> : null}
    </View>
  );
}

export function Esqueleto({ alto = 16, ancho = '100%', redondeo = 8, estilo }: { alto?: number; ancho?: number | `${number}%`; redondeo?: number; estilo?: StyleProp<ViewStyle> }) {
  const { c } = useTema();
  const reducido = useMovimientoReducido();
  const a = useRef(new Animated.Value(0.55)).current;
  useEffect(() => {
    if (reducido) return;
    const bucle = Animated.loop(Animated.sequence([
      Animated.timing(a, { toValue: 1, duration: 700, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
      Animated.timing(a, { toValue: 0.55, duration: 700, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
    ]));
    bucle.start();
    return () => bucle.stop();
  }, [reducido]); // eslint-disable-line react-hooks/exhaustive-deps
  return <Animated.View style={[{ height: alto, width: ancho, borderRadius: redondeo, backgroundColor: c.superficie2, opacity: a }, estilo]} />;
}

export function EsqueletoLista({ filas = 3, mapa }: { filas?: number; mapa?: boolean }) {
  const { c } = useTema();
  return (
    <View style={{ gap: esp.md }} accessibilityLabel="Cargando" accessibilityRole="progressbar">
      {mapa ? <Esqueleto alto={220} redondeo={radio.grande} /> : null}
      {Array.from({ length: filas }).map((_, i) => (
        <View key={i} style={{ backgroundColor: c.superficie, borderRadius: radio.grande, padding: esp.lg, gap: 10, ...sombra(c, 1) }}>
          <View style={{ flexDirection: 'row', gap: 12, alignItems: 'center' }}>
            <Esqueleto alto={40} ancho={40} redondeo={20} />
            <View style={{ flex: 1, gap: 8 }}>
              <Esqueleto alto={14} ancho="62%" />
              <Esqueleto alto={12} ancho="40%" />
            </View>
          </View>
          {i === 0 ? <Esqueleto alto={44} redondeo={12} /> : null}
        </View>
      ))}
    </View>
  );
}
