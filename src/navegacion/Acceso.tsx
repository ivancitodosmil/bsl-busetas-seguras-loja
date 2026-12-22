import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import type { PilaAcceso } from './tipos';
import Bienvenida from '../pantallas/acceso/Bienvenida';
import Ingreso from '../pantallas/acceso/Ingreso';
import CrearCuenta from '../pantallas/acceso/CrearCuenta';
import VerificarCodigo from '../pantallas/acceso/VerificarCodigo';
import Recuperar from '../pantallas/acceso/Recuperar';
import AcercaDe from '../pantallas/comunes/AcercaDe';
import Soporte from '../pantallas/comunes/Soporte';
import { useSesion } from '../estado/sesion';
import { OPCIONES_PILA } from './opciones';

const PA = createNativeStackNavigator<PilaAcceso>();

export function Acceso() {
  const yaIngreso = useSesion((s) => s.yaIngreso);
  return (
    <PA.Navigator screenOptions={OPCIONES_PILA} initialRouteName={yaIngreso ? 'Ingreso' : 'Bienvenida'}>
      <PA.Screen name="Bienvenida" component={Bienvenida} options={{ animation: 'fade' }} />
      <PA.Screen name="Ingreso" component={Ingreso} />
      <PA.Screen name="CrearCuenta" component={CrearCuenta} />
      <PA.Screen name="VerificarCodigo" component={VerificarCodigo} />
      <PA.Screen name="Recuperar" component={Recuperar} />
      <PA.Screen name="Soporte" component={Soporte} />
      <PA.Screen name="AcercaDe" component={AcercaDe} />
    </PA.Navigator>
  );
}
