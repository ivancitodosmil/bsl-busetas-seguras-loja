import React from 'react';
import { Image, Linking, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { Code, Globe, Mail, MapPin, MessageCircle, Palette, Settings2, Workflow, type LucideIcon } from 'lucide-react-native';
import { PREDIR } from '../../config/predir';
import { esp, useTema } from '../../tema';
import { Boton, CalleBuseta, FilaAjuste, Pantalla, Tarjeta, Texto, TituloSeccion, useNotificador } from '../../ui';
import { celularE164 } from '../../utils';

const ICONOS: LucideIcon[] = [Settings2, Workflow, Code, Palette];

export default function AcercaDe() {
  const { c, oscuro } = useTema();
  const navegacion = useNavigation();
  const notificador = useNotificador();
  const abrir = (enlace: string) => Linking.openURL(enlace).catch(() => notificador.mostrar('No se pudo abrir el enlace.', { tipo: 'error' }));

  return (
    <Pantalla titulo="Acerca de nosotros" onAtras={() => navegacion.goBack()}>
      <Tarjeta estilo={{ padding: 0, overflow: 'hidden' }}>
        <View style={{ backgroundColor: c.cabecera, paddingTop: esp.lg }}>
          <View style={{ paddingHorizontal: esp.lg }}>
            <Texto v="titulo" color="sobreCabecera">BSL, Busetas Seguras Loja</Texto>
            <Texto v="medio" color="sobreCabecera2">Para que las familias de Loja sepan dónde va la buseta de sus hijos.</Texto>
          </View>
          <CalleBuseta avance={0.7} anchoBuseta={170} altoVia={30} estilo={{ marginTop: esp.sm }} />
        </View>
        <View style={{ padding: esp.lg, gap: esp.md }}>
          <Image
            source={oscuro ? require('../../../assets/predir/logo-blanco.png') : require('../../../assets/predir/logo.png')}
            resizeMode="contain"
            accessibilityLabel="Predir"
            style={{ width: 150, height: 43 }}
          />
          <Texto v="cuerpo" color="texto2">BSL es un producto de Predir, un estudio de software y diseño de {PREDIR.ciudad.split(',')[0]}.</Texto>
          <View style={{ gap: 2 }}>
            <Texto v="fuerte">Nuestra misión</Texto>
            <Texto v="medio" color="texto2">{PREDIR.mision}</Texto>
          </View>
          <View style={{ gap: 2 }}>
            <Texto v="fuerte">Nuestra visión</Texto>
            <Texto v="medio" color="texto2">{PREDIR.vision}</Texto>
          </View>
        </View>
      </Tarjeta>

      <View style={{ gap: esp.sm }}>
        <TituloSeccion titulo="Qué hacemos" />
        <Tarjeta estilo={{ gap: esp.md }}>
          {PREDIR.servicios.map((texto, i) => {
            const Icono = ICONOS[i];
            return (
              <View key={texto} style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                <View style={{ width: 38, height: 38, borderRadius: 12, backgroundColor: c.principalSuave, alignItems: 'center', justifyContent: 'center' }}>
                  <Icono size={19} color={c.principal} strokeWidth={2} />
                </View>
                <Texto v="medioFuerte" style={{ flex: 1 }}>{texto}</Texto>
              </View>
            );
          })}
        </Tarjeta>
      </View>

      <View style={{ gap: esp.sm }}>
        <TituloSeccion titulo="Contacto" />
        <Tarjeta estilo={{ paddingVertical: 4 }}>
          <FilaAjuste icono={Globe} titulo="Sitio web" texto="www.predirsoft.com" onPress={() => abrir(PREDIR.web)} />
          <FilaAjuste icono={Mail} titulo="Correo" texto={PREDIR.correo} onPress={() => abrir(`mailto:${PREDIR.correo}`)} />
          <FilaAjuste icono={MapPin} titulo="Dónde estamos" texto={PREDIR.ciudad} ultima />
        </Tarjeta>
        <Boton titulo="Escribir a Predir" icono={MessageCircle} estilo={{ marginTop: esp.sm }} onPress={() => abrir(`https://wa.me/${celularE164(PREDIR.whatsapp)?.slice(1)}`)} />
      </View>
    </Pantalla>
  );
}
