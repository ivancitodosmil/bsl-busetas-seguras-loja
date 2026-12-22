import React from 'react';
import { Pressable, Switch, Text, View, ViewStyle } from 'react-native';
import { ChevronRight, Flag, MapPin, School, type LucideIcon } from 'lucide-react-native';
import { esp, fuentes, radio, sombra, useTema } from '../tema';
import { Texto } from './texto';

export function TarjetaDireccion({
  tipo, titulo, etiqueta, calle, detalle, nota, onPress,
}: {
  tipo: 'origen' | 'destino' | 'escuela'; titulo?: string; etiqueta: string; calle?: string | null; detalle?: string | null; nota?: string | null; onPress?: () => void;
}) {
  const { c } = useTema();
  const tono = tipo === 'origen' ? [c.principalSuave, c.principal, MapPin] : tipo === 'destino' ? [c.acentoSuave, c.acentoTinta, Flag] : [c.exitoSuave, c.exitoTinta, School];
  const [fondo, tinta, Icono] = tono as [string, string, LucideIcon];
  const encabezado = titulo ?? (tipo === 'origen' ? 'Origen: dónde se recoge' : tipo === 'destino' ? 'Destino: dónde se deja' : 'Escuela');
  const cuerpo = (
    <View style={{ flexDirection: 'row', gap: 12, alignItems: 'flex-start' }}>
      <View style={{ width: 40, height: 40, borderRadius: 12, backgroundColor: fondo, alignItems: 'center', justifyContent: 'center' }}>
        <Icono size={20} color={tinta} strokeWidth={2.2} />
      </View>
      <View style={{ flex: 1, gap: 2 }}>
        <Texto v="nota" color={tinta} style={{ fontFamily: fuentes.fuerte }}>{encabezado}</Texto>
        <Texto v="fuerte">{etiqueta}</Texto>
        {calle ? <Texto v="medio" color="texto2">{calle}</Texto> : null}
        {detalle ? <Texto v="medio" color="texto2">{detalle}</Texto> : null}
        {nota ? <Texto v="nota" color="texto3" style={{ marginTop: 2 }}>{nota}</Texto> : null}
      </View>
      {onPress ? <ChevronRight size={20} color={c.texto3} style={{ marginTop: 10 }} /> : null}
    </View>
  );
  const estilo: ViewStyle = { backgroundColor: c.superficie, borderRadius: radio.grande, padding: esp.lg, ...sombra(c, 1) };
  if (!onPress) return <View style={estilo}>{cuerpo}</View>;
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={`${encabezado}: ${etiqueta}`} android_ripple={{ color: 'rgba(128,128,128,0.15)' }} style={[estilo, { overflow: 'hidden' }]}>
      {cuerpo}
    </Pressable>
  );
}

export function FilaAjuste({
  icono: Icono, titulo, texto, onPress, derecha, peligro, interruptor, onInterruptor, ultima,
}: {
  icono?: LucideIcon; titulo: string; texto?: string; onPress?: () => void; derecha?: React.ReactNode; peligro?: boolean;
  interruptor?: boolean; onInterruptor?: (v: boolean) => void; ultima?: boolean;
}) {
  const { c } = useTema();
  const tieneSwitch = typeof interruptor === 'boolean';
  return (
    <Pressable
      onPress={tieneSwitch ? () => onInterruptor?.(!interruptor) : onPress}
      disabled={!onPress && !tieneSwitch}
      accessibilityRole={tieneSwitch ? 'switch' : onPress ? 'button' : undefined}
      accessibilityState={tieneSwitch ? { checked: interruptor } : undefined}
      accessibilityLabel={titulo}
      accessibilityHint={texto}
      android_ripple={{ color: 'rgba(128,128,128,0.12)' }}
      style={{ flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 60, paddingVertical: 10, borderBottomWidth: ultima ? 0 : 1, borderBottomColor: c.borde }}
    >
      {Icono ? (
        <View style={{ width: 38, height: 38, borderRadius: 12, backgroundColor: peligro ? c.peligroSuave : c.principalSuave, alignItems: 'center', justifyContent: 'center' }}>
          <Icono size={19} color={peligro ? c.peligroTinta : c.principal} strokeWidth={2} />
        </View>
      ) : null}
      <View style={{ flex: 1 }}>
        <Texto v="fuerte" color={peligro ? 'peligroTinta' : 'texto'} style={{ fontSize: 15.5 }}>{titulo}</Texto>
        {texto ? <Texto v="nota" color="texto2">{texto}</Texto> : null}
      </View>
      {tieneSwitch ? (
        <Switch value={interruptor} onValueChange={onInterruptor} trackColor={{ false: c.borde, true: c.exito }} thumbColor="#FFFFFF" importantForAccessibility="no-hide-descendants" />
      ) : derecha ?? (onPress ? <ChevronRight size={20} color={c.texto3} /> : null)}
    </Pressable>
  );
}

export function PasosNumerados({ pasos }: { pasos: { texto: string; hecho?: boolean }[] }) {
  const { c } = useTema();
  return (
    <View style={{ gap: 12 }}>
      {pasos.map((p, i) => (
        <View key={i} style={{ flexDirection: 'row', gap: 12, alignItems: 'center' }}>
          <View style={{ width: 30, height: 30, borderRadius: 15, backgroundColor: p.hecho ? c.exito : c.principalSuave, alignItems: 'center', justifyContent: 'center' }}>
            <Text style={{ fontFamily: fuentes.titulo, fontSize: 14, color: p.hecho ? '#FFFFFF' : c.principal }}>{i + 1}</Text>
          </View>
          <Texto v="cuerpo" color={p.hecho ? 'texto3' : 'texto'} style={[{ flex: 1 }, p.hecho ? { textDecorationLine: 'line-through' } : null]}>{p.texto}</Texto>
        </View>
      ))}
    </View>
  );
}

export function HoraReal({ texto, apagada }: { texto: string; apagada?: boolean }) {
  const { c } = useTema();
  return (
    <Text maxFontSizeMultiplier={1.3} style={{ fontFamily: fuentes.titulo, fontSize: 15, color: apagada ? c.texto3 : c.texto, fontVariant: ['tabular-nums'] }}>{texto}</Text>
  );
}
