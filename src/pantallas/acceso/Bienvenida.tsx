import React from 'react';
import { ScrollView, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { Bell, BusFront, CalendarX, MapPin, Users, type LucideIcon } from 'lucide-react-native';
import { Boton, CalleBuseta, CreditoPredir, Texto } from '../../ui';
import { esp, margen, useTema } from '../../tema';
import type { NavAcceso } from '../../navegacion/tipos';

const PUNTOS: { icono: LucideIcon; texto: string }[] = [
  { icono: MapPin, texto: 'La buseta en el mapa, en vivo' },
  { icono: Bell, texto: 'Aviso a 1 km y a 500 m de tu casa' },
  { icono: CalendarX, texto: 'Reporta ausencias sin llamar al chofer' },
];

export default function Bienvenida() {
  const { c, oscuro } = useTema();
  const bordes = useSafeAreaInsets();
  const navegacion = useNavigation<NavAcceso>();

  return (
    <View style={{ flex: 1, backgroundColor: c.superficie }}>
      <StatusBar style={oscuro ? 'light' : 'dark'} />
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ flexGrow: 1 }}>
        <View style={{ backgroundColor: c.cabecera, paddingTop: bordes.top + esp.xxl }}>
          <View style={{ paddingHorizontal: margen, gap: 6 }}>
            <Texto v="display" color="sobreCabecera" accessibilityRole="header">La buseta de tus hijos, en tu celular</Texto>
            <Texto v="medio" color="sobreCabecera2">Crea tu cuenta para empezar.</Texto>
          </View>
          <CalleBuseta avance={0.6} anchoBuseta={250} altoVia={40} estilo={{ marginTop: esp.sm }} />
        </View>

        <View style={{ flex: 1, paddingTop: esp.xxl, paddingBottom: bordes.bottom + esp.md, paddingHorizontal: margen, gap: esp.xl }}>
          <View style={{ gap: esp.md }}>
            {PUNTOS.map(({ icono: Icono, texto }) => (
              <View key={texto} style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                <View style={{ width: 36, height: 36, borderRadius: 10, backgroundColor: c.principalSuave, alignItems: 'center', justifyContent: 'center' }}>
                  <Icono size={18} color={c.principal} strokeWidth={2.2} />
                </View>
                <Texto v="cuerpo" style={{ flex: 1 }}>{texto}</Texto>
              </View>
            ))}
          </View>

          <View style={{ flex: 1 }} />
          <View style={{ gap: esp.md }}>
            <Boton titulo="Soy representante" icono={Users} onPress={() => navegacion.navigate('CrearCuenta', { rol: 'guardian' })} />
            <Boton titulo="Soy chofer" icono={BusFront} variante="secundario" onPress={() => navegacion.navigate('CrearCuenta', { rol: 'driver' })} />
            <Boton titulo="Ya tengo cuenta" variante="fantasma" onPress={() => navegacion.navigate('Ingreso')} />
            <CreditoPredir />
          </View>
        </View>
      </ScrollView>
    </View>
  );
}
