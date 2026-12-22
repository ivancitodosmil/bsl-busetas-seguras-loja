import AsyncStorage from '@react-native-async-storage/async-storage';
import { pedir, supabase } from '../config/supabase';
import type { EventoViaje, PosicionViaje, TipoEvento, Viaje } from '../tipos';
import { esErrorDeRed, uuid } from '../utils';

const CLAVE_COLA = 'bsl_cola_eventos';

export const RADIO_ENTREGA_M = 300;

export const RADIO_ESCUELA_M = 100;

export const RETRASO_MIN = 10;

interface EventoNuevo {
  trip_id: string;
  type: TipoEvento;
  student_id?: string | null;
  school_id?: string | null;
  stop_id?: string | null;
  payload?: EventoViaje['payload'];
  latitude?: number | null;
  longitude?: number | null;
}

type EnCola =
  | { op: 'insertar'; fila: EventoNuevo & { client_id: string; created_at: string } }
  | { op: 'borrar'; trip_id: string; student_id: string; type: TipoEvento };

async function leerCola(): Promise<EnCola[]> {
  try {
    return JSON.parse((await AsyncStorage.getItem(CLAVE_COLA)) ?? '[]');
  } catch {
    return [];
  }
}

const guardarCola = (c: EnCola[]) => AsyncStorage.setItem(CLAVE_COLA, JSON.stringify(c));

async function ejecutar(a: EnCola) {
  if (a.op === 'insertar') {
    const { error } = await supabase.from('trip_events').insert(a.fila);
    // 23505 = ya estaba registrado (reintento o doble toque): cuenta como hecho.
    if (error && error.code !== '23505') throw new Error(error.message);
  } else {
    const { error } = await supabase.from('trip_events').delete().eq('trip_id', a.trip_id).eq('student_id', a.student_id).eq('type', a.type);
    if (error) throw new Error(error.message);
  }
}

let sincronizando = false;

const oyentesCola = new Set<(n: number) => void>();

const avisarCola = (n: number) => oyentesCola.forEach((f) => f(n));

export const viaje = {
  iniciar: (rutaId: string) => pedir<Viaje>(supabase.rpc('iniciar_recorrido', { p_route: rutaId })),

  obtener: (id: string) => pedir<Viaje>(supabase.from('trips').select('*').eq('id', id).single()),

  eventos: (viajeId: string) =>
    pedir<EventoViaje[]>(supabase.from('trip_events').select('*').eq('trip_id', viajeId).order('created_at')),

  posiciones: (viajeId: string) =>
    pedir<PosicionViaje[]>(supabase.from('trip_locations').select('*').eq('trip_id', viajeId).order('recorded_at').limit(2000)),

  async ultimaPosicion(viajeId: string) {
    const r = await pedir<PosicionViaje[]>(
      supabase.from('trip_locations').select('*').eq('trip_id', viajeId).order('recorded_at', { ascending: false }).limit(1),
    );
    return r[0] ?? null;
  },

  async registrar(e: EventoNuevo): Promise<boolean> {
    const accion: EnCola = { op: 'insertar', fila: { ...e, payload: e.payload ?? {}, client_id: uuid(), created_at: new Date().toISOString() } };
    return this.encolarOEjecutar(accion);
  },

  async deshacer(viajeId: string, estudianteId: string, tipo: 'boarded' | 'dropped' | 'school_arrival'): Promise<boolean> {
    return this.encolarOEjecutar({ op: 'borrar', trip_id: viajeId, student_id: estudianteId, type: tipo });
  },

  async encolarOEjecutar(accion: EnCola): Promise<boolean> {
    const cola = await leerCola();
    if (cola.length === 0) {
      try {
        await ejecutar(accion);
        return true;
      } catch (problema) {
        if (!esErrorDeRed(problema)) throw problema;
      }
    }
    cola.push(accion);
    await guardarCola(cola);
    avisarCola(cola.length);
    return false;
  },

  pendientes: async () => (await leerCola()).length,

  alCambiarCola(f: (n: number) => void) {
    oyentesCola.add(f);
    return () => { oyentesCola.delete(f); };
  },

  async sincronizar(): Promise<number> {
    if (sincronizando) return 0;
    sincronizando = true;
    let hechos = 0;
    try {
      let cola = await leerCola();
      while (cola.length > 0) {
        try {
          await ejecutar(cola[0]);
          hechos++;
        } catch (problema) {
          if (esErrorDeRed(problema)) break;
          // error permanente (viaje ya cerrado, sin permiso): se descarta para no trabar la cola
        }
        cola = cola.slice(1);
        await guardarCola(cola);
        avisarCola(cola.length);
      }
    } finally {
      sincronizando = false;
    }
    return hechos;
  },

  suscribir(
    viajeId: string,
    f: { onPosicion?: (p: PosicionViaje) => void; onEvento?: (e: EventoViaje, borrado: boolean) => void; onViaje?: (v: Viaje) => void },
  ) {
    const canal = supabase
      .channel(`viaje-${viajeId}-${uuid().slice(0, 8)}`)
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'trip_locations', filter: `trip_id=eq.${viajeId}` }, (c) => f.onPosicion?.(c.new as PosicionViaje))
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'trip_events', filter: `trip_id=eq.${viajeId}` }, (c) => f.onEvento?.(c.new as EventoViaje, false))
      .on('postgres_changes', { event: 'DELETE', schema: 'public', table: 'trip_events' }, (c) => f.onEvento?.(c.old as EventoViaje, true))
      .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'trips', filter: `id=eq.${viajeId}` }, (c) => f.onViaje?.(c.new as Viaje))
      .subscribe();
    return () => { supabase.removeChannel(canal); };
  },

  suscribirCambiosDelDia(alCambiar: () => void) {
    let reloj: ReturnType<typeof setTimeout> | null = null;
    const agrupado = () => {
      if (reloj) clearTimeout(reloj);
      reloj = setTimeout(alCambiar, 400);
    };
    const canal = supabase.channel(`dia-${uuid().slice(0, 8)}`);
    for (const tabla of ['trips', 'absences', 'route_cancellations', 'driver_substitutions', 'student_guardians', 'drivers']) {
      canal.on('postgres_changes', { event: '*', schema: 'public', table: tabla }, agrupado);
    }
    canal.on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'trip_events' }, agrupado);
    canal.subscribe();
    return () => {
      if (reloj) clearTimeout(reloj);
      supabase.removeChannel(canal);
    };
  },
};
