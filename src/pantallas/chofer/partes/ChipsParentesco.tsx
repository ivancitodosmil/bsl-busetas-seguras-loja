import React from 'react';
import { View } from 'react-native';
import { Chip, Texto } from '../../../ui';

export const PARENTESCOS = ['Mamá', 'Papá', 'Abuela', 'Abuelo', 'Otro'] as const;

export function ChipsParentesco({ valor, onChange }: { valor: string; onChange: (v: string) => void }) {
  return (
    <View style={{ gap: 6 }}>
      <Texto v="medioFuerte" color="texto2">Parentesco</Texto>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        {PARENTESCOS.map((p) => (
          <Chip key={p} texto={p} seleccionado={valor === p} onPress={() => onChange(p)} />
        ))}
      </View>
    </View>
  );
}
