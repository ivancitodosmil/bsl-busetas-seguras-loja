import { create } from 'zustand';
import type { Coordenada, Direccion } from '../tipos';

export type DireccionBorrador = Pick<
  Direccion,
  'label' | 'kind' | 'main_street' | 'cross_street' | 'house_number' | 'neighborhood' | 'reference' | 'receiver_note' | 'latitude' | 'longitude' | 'gps_accuracy_m'
>;

export interface OpcionesSelector {
  titulo: string;
  inicial?: Partial<DireccionBorrador> | null;
  centro?: Coordenada | null;
  modo?: 'casa' | 'escuela';
}

interface EstadoSeleccion {
  opciones: OpcionesSelector | null;
  resolver: ((d: DireccionBorrador | null) => void) | null;
}

export const useSeleccion = create<EstadoSeleccion>(() => ({ opciones: null, resolver: null }));

export function elegirUbicacion(
  navegacion: { navigate: (pantalla: 'SelectorUbicacion') => void },
  opciones: OpcionesSelector,
): Promise<DireccionBorrador | null> {
  return new Promise((resolver) => {
    useSeleccion.getState().resolver?.(null);
    useSeleccion.setState({ opciones, resolver });
    navegacion.navigate('SelectorUbicacion');
  });
}

export function terminarSeleccion(resultado: DireccionBorrador | null) {
  const { resolver } = useSeleccion.getState();
  useSeleccion.setState({ opciones: null, resolver: null });
  resolver?.(resultado);
}
