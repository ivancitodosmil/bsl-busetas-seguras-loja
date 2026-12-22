import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { CircleDollarSign, Home, Route, User, Users } from 'lucide-react-native';
import { crearBarraPestanas } from '../ui';
import type { PestanasChofer, PilaChofer } from './tipos';
import AcercaDe from '../pantallas/comunes/AcercaDe';
import Soporte from '../pantallas/comunes/Soporte';
import EliminarCuenta from '../pantallas/comunes/EliminarCuenta';
import EditarPerfil from '../pantallas/comunes/EditarPerfil';
import PermisoAvisos from '../pantallas/comunes/PermisoAvisos';
import SelectorUbicacion from '../pantallas/comunes/SelectorUbicacion';
import CentroAvisos from '../pantallas/comunes/CentroAvisos';
import ChoferInicio from '../pantallas/chofer/Inicio';
import ChoferRutas from '../pantallas/chofer/Rutas';
import ChoferEstudiantes from '../pantallas/chofer/Estudiantes';
import ChoferPagos from '../pantallas/chofer/Pagos';
import ChoferPerfil from '../pantallas/chofer/Perfil';
import RegistroVehiculo from '../pantallas/chofer/RegistroVehiculo';
import RegistroDocumentos from '../pantallas/chofer/RegistroDocumentos';
import EstadoCuenta from '../pantallas/chofer/EstadoCuenta';
import PermisoUbicacion from '../pantallas/chofer/PermisoUbicacion';
import UbicacionSegundoPlano from '../pantallas/chofer/UbicacionSegundoPlano';
import Escuelas from '../pantallas/chofer/Escuelas';
import EditarEscuela from '../pantallas/chofer/EditarEscuela';
import FichaEstudiante from '../pantallas/chofer/FichaEstudiante';
import EditarEstudiante from '../pantallas/chofer/EditarEstudiante';
import Invitar from '../pantallas/chofer/Invitar';
import EditarRuta from '../pantallas/chofer/EditarRuta';
import Paradas from '../pantallas/chofer/Paradas';
import IniciarRecorrido from '../pantallas/chofer/IniciarRecorrido';
import RutaActiva from '../pantallas/chofer/RutaActiva';
import Resumen from '../pantallas/chofer/Resumen';
import Sustituto from '../pantallas/chofer/Sustituto';
import MensajesRapidos from '../pantallas/chofer/MensajesRapidos';
import HistorialChofer from '../pantallas/chofer/HistorialChofer';
import { OPCIONES_PILA } from './opciones';

const TC = createBottomTabNavigator<PestanasChofer>();

const BarraChofer = crearBarraPestanas({ Rutas: Route, Estudiantes: Users, Inicio: Home, Pagos: CircleDollarSign, Perfil: User });

function PestanasDelChofer() {
  return (
    <TC.Navigator initialRouteName="Inicio" tabBar={(p) => <BarraChofer {...p} />} screenOptions={{ headerShown: false }}>
      <TC.Screen name="Rutas" component={ChoferRutas} />
      <TC.Screen name="Estudiantes" component={ChoferEstudiantes} />
      <TC.Screen name="Inicio" component={ChoferInicio} />
      <TC.Screen name="Pagos" component={ChoferPagos} />
      <TC.Screen name="Perfil" component={ChoferPerfil} />
    </TC.Navigator>
  );
}

const PC = createNativeStackNavigator<PilaChofer>();

export function Chofer({ faltaVehiculo }: { faltaVehiculo: boolean }) {
  return (
    <PC.Navigator screenOptions={OPCIONES_PILA} initialRouteName={faltaVehiculo ? 'RegistroVehiculo' : 'Pestanas'}>
      <PC.Screen name="Pestanas" component={PestanasDelChofer} />
      <PC.Screen name="RegistroVehiculo" component={RegistroVehiculo} />
      <PC.Screen name="RegistroDocumentos" component={RegistroDocumentos} />
      <PC.Screen name="EstadoCuenta" component={EstadoCuenta} />
      <PC.Screen name="PermisoUbicacion" component={PermisoUbicacion} />
      <PC.Screen name="UbicacionSegundoPlano" component={UbicacionSegundoPlano} />
      <PC.Screen name="Escuelas" component={Escuelas} />
      <PC.Screen name="EditarEscuela" component={EditarEscuela} />
      <PC.Screen name="FichaEstudiante" component={FichaEstudiante} />
      <PC.Screen name="EditarEstudiante" component={EditarEstudiante} />
      <PC.Screen name="Invitar" component={Invitar} />
      <PC.Screen name="SelectorUbicacion" component={SelectorUbicacion} />
      <PC.Screen name="EditarRuta" component={EditarRuta} />
      <PC.Screen name="Paradas" component={Paradas} />
      <PC.Screen name="IniciarRecorrido" component={IniciarRecorrido} />
      <PC.Screen name="RutaActiva" component={RutaActiva} options={{ gestureEnabled: false }} />
      <PC.Screen name="Resumen" component={Resumen} options={{ gestureEnabled: false }} />
      <PC.Screen name="AvisosChofer" component={CentroAvisos} />
      <PC.Screen name="Sustituto" component={Sustituto} />
      <PC.Screen name="MensajesRapidos" component={MensajesRapidos} />
      <PC.Screen name="HistorialChofer" component={HistorialChofer} />
      <PC.Screen name="PermisoAvisos" component={PermisoAvisos} />
      <PC.Screen name="Soporte" component={Soporte} />
      <PC.Screen name="AcercaDe" component={AcercaDe} />
      <PC.Screen name="EliminarCuenta" component={EliminarCuenta} />
      <PC.Screen name="EditarPerfil" component={EditarPerfil} />
    </PC.Navigator>
  );
}
