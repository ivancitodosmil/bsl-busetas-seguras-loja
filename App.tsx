import React, { useEffect } from 'react';
import { AppState, Platform, View } from 'react-native';
import { NavigationContainer, DefaultTheme, DarkTheme, createNavigationContainerRef, type LinkingOptions } from '@react-navigation/native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import NetInfo from '@react-native-community/netinfo';
import { useFonts } from 'expo-font';
import { Inter_400Regular } from '@expo-google-fonts/inter/400Regular';
import { Inter_500Medium } from '@expo-google-fonts/inter/500Medium';
import { Inter_600SemiBold } from '@expo-google-fonts/inter/600SemiBold';
import { Inter_700Bold } from '@expo-google-fonts/inter/700Bold';
import { Manrope_700Bold } from '@expo-google-fonts/manrope/700Bold';
import { Manrope_800ExtraBold } from '@expo-google-fonts/manrope/800ExtraBold';
import { ProveedorTema, useTema } from './src/tema';
import { AlarmaBuseta, ProveedorNotificador } from './src/ui';
import { useSesion } from './src/estado/sesion';
import './src/servicios/transmision'; // registra la tarea de GPS en segundo plano
import { viaje } from './src/servicios/viaje';
import Raiz from './src/navegacion/Raiz';
import { modoDemo } from './src/config/supabase';
import { useAvisos } from './src/estado/avisos';

if (modoDemo && typeof window !== 'undefined') {
  const { servidorDemo } = require('./src/demo/cliente');
  const { simulador } = require('./src/demo/simulador');
  const { ID } = require('./src/demo/datos');
  const { trazar } = require('./src/servicios/trazado');
  (window as any).__bslDemo = { servidorDemo, simulador, ID, trazar, avisos: useAvisos };
}

if (Platform.OS === 'web' && typeof document !== 'undefined') {
  require('./src/web/escaparate').montarEscaparate();
}

const enlaces: LinkingOptions<ReactNavigation.RootParamList> = {
  enabled: Platform.OS !== 'web',
  prefixes: ['bsl://', 'https://bsl.app'],
  config: { screens: { Vincular: 'i/:codigo' } as never },
};

const navegacion = createNavigationContainerRef<any>();

function Navegacion() {
  const { c, oscuro } = useTema();
  const base = oscuro ? DarkTheme : DefaultTheme;
  return (
    <NavigationContainer
      ref={navegacion}
      linking={enlaces}
      documentTitle={{ formatter: () => 'BSL · Busetas Seguras Loja' }}
      theme={{ ...base, colors: { ...base.colors, primary: c.principal, background: c.fondo, card: c.superficie, text: c.texto, border: c.borde, notification: c.peligro } }}
    >
      <ProveedorNotificador>
        <Raiz />
        <AlarmaBuseta onVerMapa={() => { try { navegacion.navigate('Pestanas', { screen: 'Mapa' }); } catch {  } }} />
      </ProveedorNotificador>
    </NavigationContainer>
  );
}

export default function App() {
  const [fuentesListas] = useFonts({ Inter_400Regular, Inter_500Medium, Inter_600SemiBold, Inter_700Bold, Manrope_700Bold, Manrope_800ExtraBold });

  useEffect(() => useSesion.getState().iniciar(), []);

  useEffect(() => {
    const red = NetInfo.addEventListener((e) => {
      if (e.isConnected) viaje.sincronizar().catch(() => {});
    });
    const app = AppState.addEventListener('change', (estado) => {
      if (estado === 'active') viaje.sincronizar().catch(() => {});
    });
    const reloj = setInterval(() => viaje.sincronizar().catch(() => {}), 30000);
    return () => {
      red();
      app.remove();
      clearInterval(reloj);
    };
  }, []);

  if (!fuentesListas) return <View style={{ flex: 1, backgroundColor: '#FFFFFF' }} />;

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <ProveedorTema>
          <Navegacion />
        </ProveedorTema>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
