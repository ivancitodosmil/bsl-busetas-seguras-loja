import React, { useEffect, useState } from 'react';
import { Pressable, View } from 'react-native';
import { Check } from 'lucide-react-native';
import { HojaInferior } from './hojas';
import { Texto } from './texto';
import { fuentes, radio, useTema } from '../tema';

const p2 = (n: number) => String(n).padStart(2, '0');

export function SelectorHora({
  visible, titulo, valor, onCerrar, onElegir, horas,
}: { visible: boolean; titulo: string; valor: string; onCerrar: () => void; onElegir: (hhmm: string) => void; horas?: number[] }) {
  const { c } = useTema();
  const [h, setH] = useState(Number(valor.slice(0, 2)) || 7);
  const [m, setM] = useState(Number(valor.slice(3, 5)) || 0);
  useEffect(() => {
    if (visible) {
      setH(Number(valor.slice(0, 2)) || 0);
      setM(Math.round((Number(valor.slice(3, 5)) || 0) / 5) * 5 % 60);
    }
  }, [visible, valor]);
  const listaHoras = horas ?? Array.from({ length: 19 }, (_, i) => i + 4);
  const casilla = (texto: string, sel: boolean, pulsar: () => void, etiqueta: string) => (
    <Pressable
      key={etiqueta}
      onPress={pulsar}
      accessibilityRole="button"
      accessibilityLabel={etiqueta}
      accessibilityState={{ selected: sel }}
      style={{
        width: 56, height: 48, borderRadius: radio.campo, alignItems: 'center', justifyContent: 'center',
        backgroundColor: sel ? c.principal : c.superficie2,
      }}
    >
      <Texto v="fuerte" color={sel ? 'sobrePrincipal' : 'texto'} style={{ fontFamily: fuentes.tituloSuave }}>{texto}</Texto>
    </Pressable>
  );
  return (
    <HojaInferior
      visible={visible}
      onCerrar={onCerrar}
      titulo={titulo}
      texto={`Elegida: ${p2(h)}:${p2(m)}`}
      pie={
        <Pressable
          onPress={() => { onElegir(`${p2(h)}:${p2(m)}`); onCerrar(); }}
          accessibilityRole="button"
          style={{ height: 52, borderRadius: radio.tarjeta, backgroundColor: c.principal, flexDirection: 'row', gap: 8, alignItems: 'center', justifyContent: 'center' }}
        >
          <Check size={20} color={c.sobrePrincipal} strokeWidth={2.2} />
          <Texto v="fuerte" color="sobrePrincipal" style={{ fontFamily: fuentes.tituloSuave }}>Usar {p2(h)}:{p2(m)}</Texto>
        </Pressable>
      }
    >
      <Texto v="medioFuerte" color="texto2">Hora</Texto>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        {listaHoras.map((x) => casilla(p2(x), x === h, () => setH(x), `${x} horas`))}
      </View>
      <Texto v="medioFuerte" color="texto2" style={{ marginTop: 4 }}>Minutos</Texto>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        {Array.from({ length: 12 }, (_, i) => i * 5).map((x) => casilla(p2(x), x === m, () => setM(x), `${x} minutos`))}
      </View>
    </HojaInferior>
  );
}
