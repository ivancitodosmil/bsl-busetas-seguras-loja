import 'react-native-url-polyfill/auto';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { crearClienteDemo } from './demo';

const url = process.env.EXPO_PUBLIC_SUPABASE_URL ?? '';
const clave = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY ?? '';

export const supabaseConfigurado = /^https:\/\/.+\.supabase\.co/.test(url) && !url.includes('TU-PROYECTO') && clave.length > 40;

export const celularPrimero = process.env.EXPO_PUBLIC_PHONE_AUTH === '1';

export const modoDemo = !supabaseConfigurado && process.env.EXPO_PUBLIC_DEMO == '1';

export const supabase: SupabaseClient = modoDemo && crearClienteDemo
  ? (crearClienteDemo() as unknown as SupabaseClient)
  : createClient(supabaseConfigurado ? url : 'https://sin-configurar.supabase.co', supabaseConfigurado ? clave : 'sin-configurar'.padEnd(48, '0'), {
      auth: { storage: AsyncStorage, autoRefreshToken: true, persistSession: true, detectSessionInUrl: false },
      realtime: { params: { eventsPerSecond: 5 } },
    });

export async function pedir<T>(consulta: PromiseLike<{ data: unknown; error: { message: string } | null }>): Promise<T> {
  const { data, error } = await consulta;
  if (error) throw new Error(error.message);
  return data as T;
}
