import { useCallback } from 'react';
import { useFocusEffect } from '@react-navigation/native';
import { representante } from '../servicios/representante';
import { viaje } from '../servicios/viaje';
import { useCarga } from './useCarga';

export function useResumen(enVivo = false) {
  const { datos, cargando, refrescando, error, recargar } = useCarga(() => representante.resumen());

  useFocusEffect(
    useCallback(() => {
      if (enVivo) return viaje.suscribirCambiosDelDia(() => recargar());
    }, [enVivo, recargar]),
  );

  return { datos, cargando, refrescando, error: !!error, recargar };
}
