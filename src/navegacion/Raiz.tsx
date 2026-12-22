import React, { useEffect } from 'react';
import { View } from 'react-native';
import { useSesion } from '../estado/sesion';
import { useAvisos } from '../estado/avisos';
import { viaje } from '../servicios/viaje';
import { Boton, BusetaFoto, EstadoError, Texto, useNotificador } from '../ui';
import { useTema } from '../tema';
import Configurar from '../pantallas/acceso/Configurar';
import { modoDemo, supabaseConfigurado } from '../config/supabase';
import { Acceso } from './Acceso';
import { Representante } from './Representante';
import { Chofer } from './Chofer';

function Arranque() {
  const { c } = useTema();
  return (
    <View style={{ flex: 1, backgroundColor: c.cabecera, alignItems: 'center', justifyContent: 'center', gap: 12 }}>
      <BusetaFoto ancho={220} />
      <Texto v="display" color="sobreCabecera">BSL</Texto>
    </View>
  );
}

export default function Raiz() {
  const { listo, idSesion, usuario, chofer, recargar, salir } = useSesion();
  const notificador = useNotificador();

  useEffect(() => {
    if (!usuario) {
      useAvisos.getState().limpiar();
      return;
    }
    const avisos = useAvisos.getState();
    avisos.cargar();
    avisos.revisarPermiso();
    viaje.sincronizar().catch(() => {});
    return avisos.escuchar(usuario.id, (a) => notificador.mostrar(a.body ? `${a.title}\n${a.body}` : a.title, { tipo: a.channel === 'urgent' ? 'error' : 'info', duracion: 4500 }));
  }, [usuario?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!supabaseConfigurado && !modoDemo) return <Configurar />;
  if (!listo) return <Arranque />;
  if (!idSesion) return <Acceso />;
  if (!usuario) {
    return (
      <View style={{ flex: 1, justifyContent: 'center' }}>
        <EstadoError titulo="No pudimos cargar tu perfil" texto="Revisa tu conexión a internet. Tu cuenta y tus datos siguen guardados." onReintentar={recargar} />
        <Boton titulo="Cerrar sesión" variante="fantasma" onPress={salir} ancho={false} estilo={{ alignSelf: 'center' }} />
      </View>
    );
  }
  if (usuario.role === 'driver') return <Chofer faltaVehiculo={!chofer?.plate_number} />;
  return <Representante />;
}
