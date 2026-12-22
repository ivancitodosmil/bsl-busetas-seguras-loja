import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { useColorScheme } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { claro, oscuro, type Colores } from './colores';

export type ModoTema = 'sistema' | 'claro' | 'oscuro';

interface Tema {
  c: Colores;
  oscuro: boolean;
  modo: ModoTema;
  setModo: (m: ModoTema) => void;
}

const ContextoTema = createContext<Tema>({ c: claro, oscuro: false, modo: 'sistema', setModo: () => {} });

const CLAVE = 'bsl_modo_tema_v2';

export function ProveedorTema({ children }: { children: React.ReactNode }) {
  const sistema = useColorScheme();
  const [modo, setModoEstado] = useState<ModoTema>('claro');

  useEffect(() => {
    AsyncStorage.getItem(CLAVE)
      .then((v) => {
        if (v === 'claro' || v === 'oscuro' || v === 'sistema') setModoEstado(v);
      })
      .catch(() => {});
  }, []);

  const valor = useMemo<Tema>(() => {
    const esOscuro = modo === 'oscuro' || (modo === 'sistema' && sistema === 'dark');
    return {
      c: esOscuro ? oscuro : claro,
      oscuro: esOscuro,
      modo,
      setModo: (m) => {
        setModoEstado(m);
        AsyncStorage.setItem(CLAVE, m).catch(() => {});
      },
    };
  }, [modo, sistema]);

  return <ContextoTema.Provider value={valor}>{children}</ContextoTema.Provider>;
}

export const useTema = () => useContext(ContextoTema);

const ContextoCabecera = createContext(false);

export const EnCabecera = ({ children }: { children: React.ReactNode }) => <ContextoCabecera.Provider value>{children}</ContextoCabecera.Provider>;

export const useEnCabecera = () => useContext(ContextoCabecera);
