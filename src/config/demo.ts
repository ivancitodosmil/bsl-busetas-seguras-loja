import type * as ClienteDemo from '../demo/cliente';
import type * as SimuladorDemo from '../demo/simulador';

// metro.config.js deja fuera src/demo cuando EXPO_PUBLIC_DEMO no es 1.
export const crearClienteDemo = process.env.EXPO_PUBLIC_DEMO == '1' ? (require('../demo/cliente') as typeof ClienteDemo).crearClienteDemo : null;
export const simulador = process.env.EXPO_PUBLIC_DEMO == '1' ? (require('../demo/simulador') as typeof SimuladorDemo).simulador : null;
