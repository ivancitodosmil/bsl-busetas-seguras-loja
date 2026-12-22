import type { NavigatorScreenParams } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type { FichaChofer, Rol, VinculoCreado } from '../tipos';

export type PilaAcceso = {
  Bienvenida: undefined;
  Ingreso: { correo?: string } | undefined;
  CrearCuenta: { rol: Exclude<Rol, 'admin'> };
  VerificarCodigo: { celular: string };
  Recuperar: { correo?: string } | undefined;
  Soporte: undefined;
  AcercaDe: undefined;
};

type Comunes = {
  Soporte: undefined;
  AcercaDe: undefined;
  EliminarCuenta: undefined;
  EditarPerfil: undefined;
  PermisoAvisos: { siguiente?: 'volver' } | undefined;
  SelectorUbicacion: undefined;
};

export type PestanasRep = {
  Mapa: { estudianteId?: string } | undefined;
  Avisos: undefined;
  Inicio: undefined;
  Ausencias: { estudianteId?: string } | undefined;
  Perfil: undefined;
};

export type PilaRep = Comunes & {
  Pestanas: NavigatorScreenParams<PestanasRep> | undefined;
  Vincular: { codigo?: string } | undefined;
  HijoVinculado: { vinculo: VinculoCreado };
  PreferenciasAvisos: undefined;
  LineaTiempo: { viajeId: string; titulo?: string };
  FichaHijo: { estudianteId: string };
  Direcciones: { estudianteId: string };
  PerfilChofer: { chofer: FichaChofer; sustituto?: boolean; ruta?: string };
  Historial: { estudianteId?: string } | undefined;
  Reproduccion: { viajeId: string; estudianteId?: string; titulo?: string };
};

export type PestanasChofer = {
  Rutas: undefined;
  Estudiantes: undefined;
  Inicio: undefined;
  Pagos: undefined;
  Perfil: undefined;
};

export type PilaChofer = Comunes & {
  Pestanas: NavigatorScreenParams<PestanasChofer> | undefined;
  RegistroVehiculo: { editar?: boolean } | undefined;
  RegistroDocumentos: undefined;
  EstadoCuenta: undefined;
  PermisoUbicacion: { rutaId?: string } | undefined;
  UbicacionSegundoPlano: { rutaId?: string } | undefined;
  Escuelas: undefined;
  EditarEscuela: { escuelaId?: string } | undefined;
  FichaEstudiante: { estudianteId: string };
  EditarEstudiante: { estudianteId?: string } | undefined;
  Invitar: { estudianteId: string };
  EditarRuta: { rutaId?: string } | undefined;
  Paradas: { rutaId: string };
  IniciarRecorrido: { rutaId: string };
  RutaActiva: { viajeId: string };
  Resumen: { viajeId: string };
  AvisosChofer: undefined;
  Sustituto: undefined;
  MensajesRapidos: undefined;
  HistorialChofer: undefined;
};

export type NavAcceso = NativeStackNavigationProp<PilaAcceso>;
export type NavRep = NativeStackNavigationProp<PilaRep>;
export type NavChofer = NativeStackNavigationProp<PilaChofer>;
export type NavComun = NativeStackNavigationProp<Comunes>;
