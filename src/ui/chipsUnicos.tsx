import React from 'react';
import { ScrollView } from 'react-native';
import { Chip } from './etiquetas';
import { margen } from '../tema';

export function ChipsUnicos<T extends string>({
  opciones, valor, onChange,
}: { opciones: { valor: T; texto: string }[]; valor: T; onChange: (v: T) => void }) {
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingRight: margen }} style={{ marginRight: -margen }}>
      {opciones.map((o) => (
        <Chip key={o.valor} texto={o.texto} seleccionado={o.valor === valor} onPress={() => onChange(o.valor)} />
      ))}
    </ScrollView>
  );
}
