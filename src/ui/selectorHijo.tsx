import React from 'react';
import {
    ScrollView
} from 'react-native';
import { margen, useEnCabecera, useTema } from '../tema';
import { Avatar, AvatarApilado } from './avatar';
import { Chip } from './etiquetas';

export interface OpcionHijo { id: string; nombre: string; color?: string | null; foto?: string | null }

export function SelectorHijo({
  hijos, seleccionado, onSeleccionar, incluirTodos = true, sobreCabecera = true, textoTodos = 'Todos',
}: { hijos: OpcionHijo[]; seleccionado: string | null; onSeleccionar: (id: string | null) => void; incluirTodos?: boolean; sobreCabecera?: boolean; textoTodos?: string }) {
  const { c } = useTema();
  const enCabecera = useEnCabecera();
  sobreCabecera = sobreCabecera && enCabecera;
  if (hijos.length <= 1 && incluirTodos) return null;
  const borde = sobreCabecera ? c.cabecera : c.superficie;
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingRight: margen }} style={{ marginRight: -margen }}>
      {incluirTodos ? (
        <Chip
          texto={textoTodos}
          sobreCabecera={sobreCabecera}
          seleccionado={seleccionado === null}
          onPress={() => onSeleccionar(null)}
          izquierda={<AvatarApilado personas={hijos} tam={30} borde={seleccionado !== null ? borde : sobreCabecera ? c.cabeceraActivo : c.principal} />}
        />
      ) : null}
      {hijos.map((h) => (
        <Chip
          key={h.id}
          texto={h.nombre}
          sobreCabecera={sobreCabecera}
          seleccionado={seleccionado === h.id}
          onPress={() => onSeleccionar(h.id)}
          izquierda={<Avatar nombre={h.nombre} color={h.color} foto={h.foto} tam={32} />}
        />
      ))}
    </ScrollView>
  );
}
