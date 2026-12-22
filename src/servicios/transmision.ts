import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Location from 'expo-location';
import * as TaskManager from 'expo-task-manager';
import { modoDemo, supabase } from '../config/supabase';
import { simulador } from '../config/demo';
import type { Coordenada } from '../tipos';
import { crearFiltroGps, PRECISION_MAX_BAJO_M, PRECISION_MAX_M } from './gps';
import { esErrorDeRed } from '../utils';
import { trazar } from './trazado';

const TAREA_GPS = 'bsl-transmitir-recorrido';

const CLAVE_VIAJE = 'bsl_viaje_transmitiendo';

const CLAVE_BAJO = 'bsl_viaje_bajo_consumo';

const CLAVE_GPS_COLA = 'bsl_cola_gps';

export const INTERVALO_GPS = 5000;

export const INTERVALO_GPS_BAJO = 15000;

type OyentePosicion = (p: Coordenada & { speed: number | null; heading: number | null }) => void;

const oyentes = new Set<OyentePosicion>();

export function alMoverse(f: OyentePosicion) {
  oyentes.add(f);
  return () => { oyentes.delete(f); };
}

const filtro = crearFiltroGps();

async function enviarPosiciones(viajeId: string, lecturas: Location.LocationObject[]) {
  // La tarea en segundo plano puede arrancar sola: el modo se lee del teléfono, no de la memoria.
  const bajo = (await AsyncStorage.getItem(CLAVE_BAJO)) === '1';
  const lecturasValidas = filtro.filtrar(lecturas, bajo ? PRECISION_MAX_BAJO_M : PRECISION_MAX_M);
  if (lecturasValidas.length === 0) return;
  const filas = lecturasValidas.map((l) => ({
    trip_id: viajeId,
    latitude: l.coords.latitude,
    longitude: l.coords.longitude,
    speed: l.coords.speed ?? null,
    heading: l.coords.heading ?? null,
    recorded_at: new Date(l.timestamp).toISOString(),
  }));
  const ultima = lecturasValidas[lecturasValidas.length - 1];
  if (ultima) oyentes.forEach((f) => f({ latitude: ultima.coords.latitude, longitude: ultima.coords.longitude, speed: ultima.coords.speed ?? null, heading: ultima.coords.heading ?? null }));
  let pendientes: typeof filas = [];
  try {
    pendientes = JSON.parse((await AsyncStorage.getItem(CLAVE_GPS_COLA)) ?? '[]');
  } catch { /* cola ilegible: se descarta */ }
  const lote = [...pendientes.filter((p) => p.trip_id === viajeId), ...filas];
  const { error } = await supabase.from('trip_locations').insert(lote);
  if (error && esErrorDeRed(error)) {
    await AsyncStorage.setItem(CLAVE_GPS_COLA, JSON.stringify(lote.slice(-120)));
  } else if (pendientes.length > 0) {
    await AsyncStorage.removeItem(CLAVE_GPS_COLA);
  }
}

// La tarea debe definirse al cargar el módulo (se importa desde App.tsx).
TaskManager.defineTask(TAREA_GPS, async ({ data, error }) => {
  if (error || !data) return;
  const viajeId = await AsyncStorage.getItem(CLAVE_VIAJE);
  const { locations } = data as { locations: Location.LocationObject[] };
  if (viajeId && locations?.length) await enviarPosiciones(viajeId, locations).catch(() => {});
});

let vigilancia: Location.LocationSubscription | null = null;

export const transmision = {
  async permisos() {
    if (modoDemo) return { primerPlano: true, segundoPlano: true, puedePreguntar: true };
    const pp = await Location.getForegroundPermissionsAsync();
    const sp = await Location.getBackgroundPermissionsAsync().catch(() => ({ granted: false }));
    return { primerPlano: pp.granted, segundoPlano: sp.granted, puedePreguntar: pp.canAskAgain };
  },
  async pedirPrimerPlano() {
    if (modoDemo) return true;
    return (await Location.requestForegroundPermissionsAsync()).granted;
  },
  /** Llamar solo después de mostrar la divulgación destacada (pantalla de ubicación en segundo plano). */
  async pedirSegundoPlano() {
    if (modoDemo) return true;
    try {
      return (await Location.requestBackgroundPermissionsAsync()).granted;
    } catch {
      return false; // Expo Go no permite el permiso "todo el tiempo"
    }
  },
  async posicionActual(): Promise<Coordenada | null> {
    if (modoDemo) return simulador?.posicion() ?? null;
    try {
      const l = (await Location.getLastKnownPositionAsync()) ?? (await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced }));
      return l ? { latitude: l.coords.latitude, longitude: l.coords.longitude } : null;
    } catch {
      return null;
    }
  },

  async iniciar(viajeId: string, bajoConsumo: boolean): Promise<'segundo_plano' | 'primer_plano' | 'sin_permiso'> {
    if (modoDemo) {
      await AsyncStorage.setItem(CLAVE_VIAJE, viajeId);
      simulador?.iniciar(viajeId, { trazar, alMover: (p) => oyentes.forEach((f) => f({ ...p, speed: null, heading: null })) });
      return 'primer_plano';
    }
    const p = await this.permisos();
    if (!p.primerPlano) return 'sin_permiso';
    await AsyncStorage.setItem(CLAVE_VIAJE, viajeId);
    const intervalo = bajoConsumo ? INTERVALO_GPS_BAJO : INTERVALO_GPS;
    await AsyncStorage.setItem(CLAVE_BAJO, bajoConsumo ? '1' : '0');
    await this.detener(false);
    filtro.reiniciar();
    if (p.segundoPlano) {
      try {
        await Location.startLocationUpdatesAsync(TAREA_GPS, {
          accuracy: bajoConsumo ? Location.Accuracy.Balanced : Location.Accuracy.High,
          timeInterval: intervalo,
          distanceInterval: 0,
          pausesUpdatesAutomatically: false,
          showsBackgroundLocationIndicator: true,
          activityType: Location.ActivityType.AutomotiveNavigation,
          foregroundService: {
            notificationTitle: 'BSL está transmitiendo tu recorrido',
            notificationBody: `Cada ${intervalo / 1000} s. Toca para volver`,
            notificationColor: '#FFC400',
          },
        });
        return 'segundo_plano';
      } catch { /* cae al modo de primer plano */ }
    }
    vigilancia = await Location.watchPositionAsync(
      { accuracy: bajoConsumo ? Location.Accuracy.Balanced : Location.Accuracy.High, timeInterval: intervalo, distanceInterval: 0 },
      (l) => { enviarPosiciones(viajeId, [l]).catch(() => {}); },
    );
    return 'primer_plano';
  },

  async detener(olvidar = true) {
    if (modoDemo && olvidar) simulador?.detener();
    vigilancia?.remove();
    vigilancia = null;
    try {
      if (await Location.hasStartedLocationUpdatesAsync(TAREA_GPS)) await Location.stopLocationUpdatesAsync(TAREA_GPS);
    } catch { /* la tarea no estaba registrada */ }
    if (olvidar) await AsyncStorage.removeItem(CLAVE_VIAJE);
  },

  viajeActivo: () => AsyncStorage.getItem(CLAVE_VIAJE),
};
