import { useCallback, useEffect, useRef, useState } from 'react';
import { useFocusEffect } from '@react-navigation/native';

export function useCarga<T>(pedirDatos: () => Promise<T>, deps: unknown[] = []) {
  const [datos, setDatos] = useState<T | null>(null);
  const [cargando, setCargando] = useState(true);
  const [refrescando, setRefrescando] = useState(false);
  const [error, setError] = useState<unknown>(null);
  const vivo = useRef(true);
  const fn = useRef(pedirDatos);
  fn.current = pedirDatos;

  const recargar = useCallback(async (manual = false) => {
    if (manual) setRefrescando(true);
    try {
      const d = await fn.current();
      if (!vivo.current) return;
      setDatos(d);
      setError(null);
    } catch (e) {
      if (vivo.current) setError(e);
    } finally {
      if (vivo.current) {
        setCargando(false);
        setRefrescando(false);
      }
    }
  }, []);

  useEffect(() => {
    vivo.current = true;
    return () => { vivo.current = false; };
  }, []);

  useFocusEffect(
    useCallback(() => {
      recargar();
    }, deps), // eslint-disable-line react-hooks/exhaustive-deps
  );

  return { datos, setDatos, cargando, refrescando, error, recargar, refrescar: () => recargar(true) };
}
