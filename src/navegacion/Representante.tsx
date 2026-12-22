import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Bell, CalendarX, Home, Map, User } from 'lucide-react-native';
import { useSinLeer } from '../estado/avisos';
import { crearBarraPestanas } from '../ui';
import type { PestanasRep, PilaRep } from './tipos';
import AcercaDe from '../pantallas/comunes/AcercaDe';
import Soporte from '../pantallas/comunes/Soporte';
import EliminarCuenta from '../pantallas/comunes/EliminarCuenta';
import EditarPerfil from '../pantallas/comunes/EditarPerfil';
import PermisoAvisos from '../pantallas/comunes/PermisoAvisos';
import SelectorUbicacion from '../pantallas/comunes/SelectorUbicacion';
import CentroAvisos from '../pantallas/comunes/CentroAvisos';
import RepInicio from '../pantallas/representante/Inicio';
import RepMapa from '../pantallas/representante/Mapa';
import RepAusencias from '../pantallas/representante/Ausencias';
import RepPerfil from '../pantallas/representante/Perfil';
import Vincular from '../pantallas/representante/Vincular';
import HijoVinculado from '../pantallas/representante/HijoVinculado';
import PreferenciasAvisos from '../pantallas/representante/PreferenciasAvisos';
import LineaTiempo from '../pantallas/representante/LineaTiempo';
import FichaHijo from '../pantallas/representante/FichaHijo';
import Direcciones from '../pantallas/representante/Direcciones';
import PerfilChofer from '../pantallas/representante/PerfilChofer';
import Historial from '../pantallas/representante/Historial';
import Reproduccion from '../pantallas/representante/Reproduccion';
import { OPCIONES_PILA } from './opciones';

const TR = createBottomTabNavigator<PestanasRep>();

const BarraRep = crearBarraPestanas({ Mapa: Map, Avisos: Bell, Inicio: Home, Ausencias: CalendarX, Perfil: User }, () => ({ Avisos: useSinLeer() }));

function PestanasRepresentante() {
  return (
    <TR.Navigator initialRouteName="Inicio" tabBar={(p) => <BarraRep {...p} />} screenOptions={{ headerShown: false }}>
      <TR.Screen name="Mapa" component={RepMapa} />
      <TR.Screen name="Avisos" component={CentroAvisos} />
      <TR.Screen name="Inicio" component={RepInicio} />
      <TR.Screen name="Ausencias" component={RepAusencias} />
      <TR.Screen name="Perfil" component={RepPerfil} />
    </TR.Navigator>
  );
}

const PR = createNativeStackNavigator<PilaRep>();

export function Representante() {
  return (
    <PR.Navigator screenOptions={OPCIONES_PILA}>
      <PR.Screen name="Pestanas" component={PestanasRepresentante} />
      <PR.Screen name="Vincular" component={Vincular} />
      <PR.Screen name="HijoVinculado" component={HijoVinculado} options={{ gestureEnabled: false }} />
      <PR.Screen name="PermisoAvisos" component={PermisoAvisos} />
      <PR.Screen name="PreferenciasAvisos" component={PreferenciasAvisos} />
      <PR.Screen name="LineaTiempo" component={LineaTiempo} />
      <PR.Screen name="FichaHijo" component={FichaHijo} />
      <PR.Screen name="Direcciones" component={Direcciones} />
      <PR.Screen name="SelectorUbicacion" component={SelectorUbicacion} />
      <PR.Screen name="PerfilChofer" component={PerfilChofer} />
      <PR.Screen name="Historial" component={Historial} />
      <PR.Screen name="Reproduccion" component={Reproduccion} />
      <PR.Screen name="Soporte" component={Soporte} />
      <PR.Screen name="AcercaDe" component={AcercaDe} />
      <PR.Screen name="EliminarCuenta" component={EliminarCuenta} />
      <PR.Screen name="EditarPerfil" component={EditarPerfil} />
    </PR.Navigator>
  );
}
