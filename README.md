# BSL, Busetas Seguras Loja

App móvil de transporte escolar para Loja, Ecuador. El chofer transmite la ubicación de la buseta y marca cuándo sube y llega cada niño. El representante ve la buseta en vivo, recibe un aviso a 1 km y a 500 m de su casa y puede registrar las ausencias de sus hijos.

Hecha con React Native, Expo SDK 58, TypeScript y Supabase.

## Cómo correrla

```
npm install
cp .env.example .env
npm start
```

En `.env` van la URL y la clave publicable de tu proyecto de Supabase. Luego escanea el QR con Expo Go, con el celular en el mismo Wi-Fi.

## Cómo está organizado el código

```
App.tsx            entrada: fuentes, tema y navegación
src/navegacion/    pilas y pestañas de acceso, representante y chofer
src/pantallas/     acceso, representante, chofer y comunes
src/ui/            componentes visuales, uno por archivo
src/tema/          colores, medidas y modo claro u oscuro
src/hooks/         lógica de las pantallas más grandes
src/servicios/     Supabase, GPS, recorridos y rutas en el mapa
src/estado/        sesión y avisos
src/utils/         fechas, textos y distancias
src/config/        conexión a Supabase y datos de Predir
src/demo/          servidor en memoria para las pruebas; no entra en la app publicada
src/web/           panel que acompaña a la app en pantallas grandes
scripts/           arranque con la IP del Wi-Fi y mapa para la vista web
pruebas/           pruebas del GPS y del recorrido completo
```

## Pruebas

```
npm run typecheck
npm run probar:gps
npm run probar:demo
```

Hecho por [Predir](https://www.predirsoft.com/).
