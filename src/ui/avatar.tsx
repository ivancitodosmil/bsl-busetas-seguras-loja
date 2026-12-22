import React from 'react';
import { Image, Text, View } from 'react-native';
import { fuentes, useTema } from '../tema';
import { iniciales } from '../utils';

export function Avatar({
  nombre, foto, tam = 40, color, anillo,
}: { nombre?: string | null; foto?: string | null; tam?: number; color?: string | null; anillo?: string }) {
  const { c } = useTema();
  const borde = anillo ? { borderWidth: 2.5, borderColor: anillo } : null;
  if (foto) {
    return <Image source={{ uri: foto }} accessibilityIgnoresInvertColors style={[{ width: tam, height: tam, borderRadius: tam / 2, backgroundColor: c.superficie2 }, borde]} />;
  }
  return (
    <View style={[{ width: tam, height: tam, borderRadius: tam / 2, backgroundColor: color ?? c.acento, alignItems: 'center', justifyContent: 'center' }, borde]}>
      <Text allowFontScaling={false} style={{ fontFamily: fuentes.tituloSuave, fontSize: tam * 0.4, color: color ? '#FFFFFF' : c.sobreAcento }}>{iniciales(nombre)}</Text>
    </View>
  );
}

export function AvatarApilado({
  personas, tam = 34, borde,
}: { personas: { nombre: string; color?: string | null; foto?: string | null }[]; tam?: number; borde?: string }) {
  const { c } = useTema();
  const visibles = personas.slice(0, 3);
  return (
    <View style={{ flexDirection: 'row' }} accessibilityLabel={personas.map((p) => p.nombre).join(', ')}>
      {visibles.map((p, i) => (
        <View key={i} style={{ marginLeft: i === 0 ? 0 : -tam * 0.32, borderRadius: tam, borderWidth: 2, borderColor: borde ?? c.superficie }}>
          <Avatar nombre={p.nombre} color={p.color} foto={p.foto} tam={tam} />
        </View>
      ))}
      {personas.length > 3 ? (
        <View style={{ marginLeft: -tam * 0.32, width: tam + 4, height: tam + 4, borderRadius: tam, backgroundColor: c.superficie2, borderWidth: 2, borderColor: borde ?? c.superficie, alignItems: 'center', justifyContent: 'center' }}>
          <Text style={{ fontFamily: fuentes.semi, fontSize: 12, color: c.texto2 }}>+{personas.length - 3}</Text>
        </View>
      ) : null}
    </View>
  );
}
