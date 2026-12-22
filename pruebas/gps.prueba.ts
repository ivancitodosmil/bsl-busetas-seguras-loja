// Prueba del filtro del GPS y de la vigencia de la posición. Uso: npm run probar:gps
import { ajustarDesfase, crearFiltroGps, esPosicionVieja, interpolar, PRECISION_MAX_BAJO_M, VIGENCIA_MS } from '../src/servicios/gps';

let fallos = 0;
function espera(ok: boolean, texto: string) {
  if (!ok) fallos++;
  console.log((ok ? 'ok   ' : 'FALLO ') + texto);
}
const T0 = Date.parse('2026-12-22T11:42:00Z');
// Desplaza en metros hacia el norte desde un punto de Loja; seg = segundos desde T0.
const l = (seg: number, metros: number, accuracy: number | null = 8) => ({
  timestamp: T0 + seg * 1000, coords: { latitude: -3.99313 + metros / 111195, longitude: -79.20422, accuracy },
});

let f = crearFiltroGps();
espera(f.filtrar([l(0, 0), l(5, 40), l(10, 90)]).length === 3, 'un recorrido normal pasa completo');
espera(f.filtrar([l(15, 130, 80)]).length === 0, 'se descarta una lectura con 80 m de error');
espera(f.filtrar([l(15, 130, 80)], PRECISION_MAX_BAJO_M).length === 1, 'en bajo consumo esa lectura sí sirve');
espera(f.filtrar([l(20, 170, null)]).length === 1, 'sin dato de precisión se acepta');
espera(f.filtrar([l(20, 170), l(12, 100)]).length === 0, 'se descartan las repetidas y las atrasadas');

f = crearFiltroGps();
f.filtrar([l(0, 0)]);
espera(f.filtrar([l(5, 900)]).length === 0, 'se descarta un salto de 900 m en 5 s');
espera(f.filtrar([l(10, 60)]).length === 1, 'después del salto sigue la ruta real');

f = crearFiltroGps();
f.filtrar([l(0, 5000)]); // la primera fue la equivocada
espera(f.filtrar([l(5, 0), l(10, 40), l(15, 80), l(20, 120)]).length === 2, 'si la equivocada era la primera, se recupera en la tercera');

f = crearFiltroGps();
f.filtrar([l(0, 0)]);
espera(f.filtrar([l(300, 3000)]).length === 1, 'tras 5 min sin señal acepta la posición nueva');
f.reiniciar();
espera(f.filtrar([l(1, 9000)]).length === 1, 'un recorrido nuevo empieza de cero');

const grabada = new Date(T0).toISOString();
espera(!esPosicionVieja(grabada, T0 + VIGENCIA_MS, null), 'a los 45 s todavía es reciente');
espera(esPosicionVieja(grabada, T0 + VIGENCIA_MS + 1, null), 'pasados 45 s es vieja');
// Celular del representante adelantado 2 min: llegan una atrasada y una al instante.
let d = ajustarDesfase(null, grabada, T0 + 120000 + 60000);
d = ajustarDesfase(d, grabada, T0 + 120000 + 300);
espera(d === 120300 && !esPosicionVieja(grabada, T0 + 125000, d), 'un reloj adelantado no la marca como vieja');
espera(esPosicionVieja(grabada, T0 + 120000 + 60000, d), 'y aun así detecta cuando sí envejece');
const m = interpolar({ latitude: 0, longitude: 0 }, { latitude: 2, longitude: 4 }, 0.5);
espera(m.latitude === 1 && m.longitude === 2, 'la animación pasa por el punto medio');

console.log(fallos === 0 ? '\nFILTRO DEL GPS CORRECTO' : `\n${fallos} FALLOS`);
process.exit(fallos === 0 ? 0 : 1);
