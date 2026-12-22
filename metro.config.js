// En web, react-native-maps se cambia por scripts/web/react-native-maps.js.
// Fuera del modo demo, src/demo no entra en la app: trae cuentas y clave de prueba.
const path = require('path');
const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);
const resolverBase = config.resolver.resolveRequest;
config.resolver.resolveRequest = (contexto, modulo, plataforma) => {
  if (plataforma === 'web' && modulo === 'react-native-maps') {
    return { type: 'sourceFile', filePath: path.join(__dirname, 'scripts/web/react-native-maps.js') };
  }
  if (process.env.EXPO_PUBLIC_DEMO !== '1' && /^\.{1,2}\/(src\/)?demo\//.test(modulo)) {
    return { type: 'empty' };
  }
  return (resolverBase ?? contexto.resolveRequest)(contexto, modulo, plataforma);
};

module.exports = config;
