export const claro = {
  fondo: '#F4F5F7',
  superficie: '#FFFFFF',
  superficie2: '#ECEEF2',
  borde: '#DDE0E6',
  texto: '#161A23',
  texto2: '#434A57',
  texto3: '#5E6675',
  principal: '#1B1F2A',
  principalFuerte: '#0E1118',
  principalSuave: '#FFF0B8',
  sobrePrincipal: '#FFFFFF',
  acento: '#FFC400',
  acentoTinta: '#6E5300',
  acentoSuave: '#FFF3C9',
  sobreAcento: '#161A23',
  neutro: '#5E6675',
  exito: '#12804A',
  exitoTinta: '#0F6B3E',
  exitoSuave: '#DFF3E7',
  alerta: '#D95B0B',
  alertaTinta: '#A03F05',
  alertaSuave: '#FDE9DB',
  peligro: '#C9302C',
  peligroTinta: '#AE2622',
  peligroSuave: '#FBE2E1',
  cabecera: '#FFC400',
  sobreCabecera: '#161A23',
  sobreCabecera2: '#4A3B00',
  cabeceraChip: 'rgba(22,26,35,0.10)',
  cabeceraLinea: 'rgba(22,26,35,0.18)',
  cabeceraActivo: '#1B1F2A',
  sobreCabeceraActivo: '#FFFFFF',
  fondoVia: '#FFF3C9',
  asfalto: '#2A2E38',
  velo: 'rgba(14,17,24,0.55)',
};

export const oscuro: typeof claro = {
  fondo: '#101218',
  superficie: '#1A1D26',
  superficie2: '#252933',
  borde: '#323744',
  texto: '#F3F4F6',
  texto2: '#C3C8D1',
  texto3: '#9DA4B1',
  principal: '#FFC400',
  principalFuerte: '#FFD54A',
  principalSuave: '#3A300C',
  sobrePrincipal: '#161A23',
  acento: '#FFC400',
  acentoTinta: '#FFD54A',
  acentoSuave: '#332B0E',
  sobreAcento: '#161A23',
  neutro: '#6B7383',
  exito: '#1E9A5D',
  exitoTinta: '#6BD3A2',
  exitoSuave: '#11301F',
  alerta: '#F0852F',
  alertaTinta: '#F5AC74',
  alertaSuave: '#3A230F',
  peligro: '#E05A55',
  peligroTinta: '#F2918D',
  peligroSuave: '#3B1918',
  cabecera: '#1A1D26',
  sobreCabecera: '#FFFFFF',
  sobreCabecera2: '#C3C8D1',
  cabeceraChip: 'rgba(255,255,255,0.10)',
  cabeceraLinea: 'rgba(255,255,255,0.18)',
  cabeceraActivo: '#FFC400',
  sobreCabeceraActivo: '#161A23',
  fondoVia: '#2A2F3B',
  asfalto: '#0C0E13',
  velo: 'rgba(0,0,0,0.65)',
};

export type Colores = typeof claro;

export const PALETA = ['#14A3A0', '#7B5CE0', '#1B4D89', '#E07A10', '#C2417A', '#1E9E62'] as const;

function canal(hex: string, i: number) {
  return parseInt(hex.slice(1 + i * 2, 3 + i * 2), 16);
}

function mezclar(hex: string, hacia: number, cuanto: number) {
  if (!/^#[0-9a-fA-F]{6}$/.test(hex)) return hex;
  const p = [0, 1, 2].map((i) => Math.round(canal(hex, i) + (hacia - canal(hex, i)) * cuanto));
  return '#' + p.map((n) => n.toString(16).padStart(2, '0')).join('');
}

const oscurecer = (hex: string) => mezclar(hex, 0, 0.35);
const aclarar = (hex: string) => mezclar(hex, 255, 0.45);

/** Fondo suave y tinta legible a partir del color de una escuela o ruta. */
export function tintaDe(color: string | null | undefined, c: Colores): { fondo: string; tinta: string } {
  const base = color || c.neutro;
  return { fondo: base + '26', tinta: c === oscuro ? aclarar(base) : oscurecer(base) };
}
