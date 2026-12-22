import type { TextInputInstance } from 'react-native';
import React, { forwardRef, useMemo, useRef, useState } from 'react';
import { Pressable, Text, TextInput, TextInputProps, View } from 'react-native';
import { Eye, EyeOff, type LucideIcon } from 'lucide-react-native';
import { fuentes, radio, useTema } from '../tema';
import { Texto } from './texto';

interface PropiedadesCampo extends TextInputProps {
  etiqueta: string;
  ayuda?: string;
  error?: string | null;
  prefijo?: string;
  secreto?: boolean;
  derecha?: React.ReactNode;
  icono?: LucideIcon;
}

export const CampoTexto = forwardRef<TextInputInstance, PropiedadesCampo>(function CampoTexto(
  { etiqueta, ayuda, error, prefijo, secreto, derecha, icono: Icono, style, onFocus, onBlur, editable = true, multiline, ...resto }, referencia,
) {
  const { c } = useTema();
  const [foco, setFoco] = useState(false);
  const [visible, setVisible] = useState(false);
  const borde = error ? c.peligro : foco ? c.principal : c.borde;
  return (
    <View style={{ gap: 6 }}>
      <Texto v="medioFuerte" color="texto2">{etiqueta}</Texto>
      <View
        style={{
          minHeight: 52, borderRadius: radio.campo, borderWidth: foco || error ? 2 : 1, borderColor: borde,
          backgroundColor: !editable ? c.superficie2 : c.superficie, flexDirection: 'row', alignItems: multiline ? 'flex-start' : 'center',
          paddingHorizontal: foco || error ? 13 : 14, gap: 10,
        }}
      >
        {Icono ? <Icono size={20} color={foco ? c.principal : c.texto3} strokeWidth={2} /> : null}
        {prefijo ? <Text style={{ fontFamily: fuentes.semi, fontSize: 16, color: c.texto2 }}>{prefijo}</Text> : null}
        <TextInput
          ref={referencia}
          {...resto}
          editable={editable}
          multiline={multiline}
          secureTextEntry={secreto && !visible}
          placeholderTextColor={c.texto3}
          selectionColor={c.principal}
          cursorColor={c.principal}
          accessibilityLabel={etiqueta}
          accessibilityHint={error ?? ayuda}
          onFocus={(e) => { setFoco(true); onFocus?.(e); }}
          onBlur={(e) => { setFoco(false); onBlur?.(e); }}
          style={[
            { flex: 1, outlineWidth: 0, fontFamily: fuentes.cuerpo, fontSize: 16, color: c.texto, paddingVertical: multiline ? 12 : 0, minHeight: multiline ? 88 : 48, textAlignVertical: multiline ? 'top' : 'center' },
            style,
          ]}
        />
        {secreto ? (
          <Pressable onPress={() => setVisible((v) => !v)} hitSlop={12} accessibilityRole="button" accessibilityLabel={visible ? 'Ocultar contraseña' : 'Mostrar contraseña'}>
            {visible ? <EyeOff size={20} color={c.texto2} /> : <Eye size={20} color={c.texto2} />}
          </Pressable>
        ) : derecha}
      </View>
      {error ? (
        <Texto v="nota" color="peligroTinta" accessibilityLiveRegion="polite">{error}</Texto>
      ) : ayuda ? (
        <Texto v="nota" color="texto3">{ayuda}</Texto>
      ) : null}
    </View>
  );
});

export function CampoCodigo({
  valor, onChange, largo = 6, error, autoFocus = true,
}: { valor: string; onChange: (v: string) => void; largo?: number; error?: boolean; autoFocus?: boolean }) {
  const { c } = useTema();
  const referencia = useRef<TextInputInstance>(null);
  const casillas = useMemo(() => Array.from({ length: largo }, (_, i) => i), [largo]);
  return (
    <Pressable onPress={() => referencia.current?.focus()} accessibilityLabel={`Código de ${largo} dígitos`}>
      <View style={{ flexDirection: 'row', gap: 8, justifyContent: 'space-between' }}>
        {casillas.map((i) => {
          const activo = i === Math.min(valor.length, largo - 1);
          return (
            <View
              key={i}
              style={{
                flex: 1, height: 60, borderRadius: radio.campo, backgroundColor: activo ? c.superficie : c.superficie2, alignItems: 'center', justifyContent: 'center',
                borderWidth: 2, borderColor: error ? c.peligro : activo ? c.principal : 'transparent',
              }}
            >
              <Text style={{ fontFamily: fuentes.titulo, fontSize: 24, color: c.texto, fontVariant: ['tabular-nums'] }}>{valor[i] ?? ''}</Text>
            </View>
          );
        })}
      </View>
      <TextInput
        ref={referencia}
        value={valor}
        onChangeText={(t) => onChange(t.replace(/\D/g, '').slice(0, largo))}
        keyboardType="number-pad"
        textContentType="oneTimeCode"
        autoComplete="sms-otp"
        autoFocus={autoFocus}
        maxLength={largo}
        caretHidden
        style={{ position: 'absolute', opacity: 0.01, height: 60, width: '100%' }}
      />
    </Pressable>
  );
}

export function Segmentado<T extends string>({
  opciones, valor, onChange, sobreCabecera,
}: { opciones: { valor: T; texto: string; nota?: string }[]; valor: T; onChange: (v: T) => void; sobreCabecera?: boolean }) {
  const { c } = useTema();
  return (
    <View accessibilityRole="tablist" style={{ flexDirection: 'row', backgroundColor: sobreCabecera ? c.cabeceraChip : c.superficie2, borderRadius: radio.pill, padding: 4, gap: 4 }}>
      {opciones.map((o) => {
        const sel = o.valor === valor;
        return (
          <Pressable
            key={o.valor}
            onPress={() => onChange(o.valor)}
            accessibilityRole="tab"
            accessibilityState={{ selected: sel }}
            style={{
              flex: 1, minHeight: o.nota ? 56 : 44, borderRadius: radio.pill, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 6,
              backgroundColor: sel ? (sobreCabecera ? c.cabeceraActivo : c.principal) : 'transparent',
            }}
          >
            <Text maxFontSizeMultiplier={1.3} style={{ fontFamily: sel ? fuentes.fuerte : fuentes.semi, fontSize: 14.5, color: sel ? (sobreCabecera ? c.sobreCabeceraActivo : c.sobrePrincipal) : sobreCabecera ? c.sobreCabecera : c.texto2 }}>{o.texto}</Text>
            {o.nota ? <Text maxFontSizeMultiplier={1.2} style={{ fontFamily: fuentes.cuerpo, fontSize: 12, color: sel ? (sobreCabecera ? c.sobreCabeceraActivo : c.sobrePrincipal) : sobreCabecera ? c.sobreCabecera2 : c.texto3 }}>{o.nota}</Text> : null}
          </Pressable>
        );
      })}
    </View>
  );
}
