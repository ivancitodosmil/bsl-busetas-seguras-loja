// Solo para la versión web (npx expo export -p web): react-native-maps no existe en el navegador.
// Aquí se dibuja un mapa real con Leaflet y OpenStreetMap, con la misma interfaz que usa la app:
// MapView (initialRegion, onRegionChangeComplete, fitToCoordinates, animateCamera, animateToRegion),
// Marker (con la misma vista e ícono de la app) y Polyline (con trazo punteado si lo pide).
// En Android e iOS no se usa: allí va el mapa nativo de Google.
const React = require('react');
const { createPortal } = require('react-dom');
const { View } = require('react-native');

const LEAFLET = 'https://unpkg.com/leaflet@1.9.4/dist/';
let cargando = null;
function cargarLeaflet() {
  if (typeof window === 'undefined') return Promise.reject(new Error('sin ventana'));
  if (window.L) return Promise.resolve(window.L);
  if (cargando) return cargando;
  cargando = new Promise((resolver, fallar) => {
    const css = document.createElement('link');
    css.rel = 'stylesheet';
    css.href = LEAFLET + 'leaflet.css';
    document.head.appendChild(css);
    // Mapa apagado, como el estilo claro del celular: resaltan solo la ruta y la buseta.
    const tono = document.createElement('style');
    tono.textContent = '.bsl-mapa-claro{filter:grayscale(.75) brightness(1.06) contrast(.92)}';
    document.head.appendChild(tono);
    const js = document.createElement('script');
    js.src = LEAFLET + 'leaflet.js';
    js.onload = () => resolver(window.L);
    js.onerror = fallar;
    document.head.appendChild(js);
  });
  return cargando;
}

const zoomDe = (delta) => Math.max(3, Math.min(18, Math.round(Math.log2(360 / Math.max(delta || 0.01, 0.0005)))));
const deltaDe = (mapa) => {
  const b = mapa.getBounds();
  return { latitudeDelta: Math.abs(b.getNorth() - b.getSouth()), longitudeDelta: Math.abs(b.getEast() - b.getWest()) };
};

// El mapa de Leaflet llega a los marcadores y líneas por contexto: así funcionan aunque estén
// dentro de otro componente (la buseta, que se mueve sola sin redibujar el mapa).
const CtxMapa = React.createContext(null);

// Leaflet pone el marcador en su sitio y React dibuja dentro la misma vista que en el celular.
function Marker({ coordinate, title, zIndex, children }) {
  const grupo = React.useContext(CtxMapa);
  const marca = React.useRef(null);
  const [caja, setCaja] = React.useState(null);
  const tam = tamMarcador(children);
  const lat = coordinate && coordinate.latitude, lng = coordinate && coordinate.longitude;
  const hay = lat != null && lng != null;
  React.useEffect(() => {
    if (!grupo || !hay) return undefined;
    const L = window.L;
    const icono = L.divIcon({ className: '', iconSize: [tam, tam], iconAnchor: [tam / 2, tam / 2], html: '' });
    const m = L.marker([lat, lng], { icon: icono, zIndexOffset: zIndex ? zIndex * 100 : 0 });
    if (title) m.bindTooltip(title);
    m.addTo(grupo);
    marca.current = m;
    setCaja(m.getElement());
    return () => { marca.current = null; setCaja(null); m.remove(); };
  }, [grupo, tam, title, zIndex, hay]); // eslint-disable-line react-hooks/exhaustive-deps
  React.useEffect(() => {
    if (marca.current && hay) marca.current.setLatLng([lat, lng]);
  }, [lat, lng, hay]);
  return caja ? createPortal(children, caja) : null;
}

function Polyline({ coordinates, strokeColor, strokeWidth, lineDashPattern }) {
  const grupo = React.useContext(CtxMapa);
  const trazos = lineDashPattern ? lineDashPattern.join(' ') : null;
  React.useEffect(() => {
    if (!grupo || !coordinates || coordinates.length < 2) return undefined;
    const l = window.L.polyline(coordinates.map((c) => [c.latitude, c.longitude]), {
      color: strokeColor || '#1B1F2A', weight: strokeWidth || 5, lineCap: 'round', lineJoin: 'round', dashArray: trazos,
    }).addTo(grupo);
    return () => { l.remove(); };
  }, [grupo, coordinates, strokeColor, strokeWidth, trazos]);
  return null;
}
function Circle() { return null; }

// Tamaño del marcador a partir de la vista que la app dibuja dentro de él.
function tamMarcador(children) {
  const hijo = React.Children.toArray(children)[0];
  const st = hijo && hijo.props && hijo.props.style;
  const plano = Array.isArray(st) ? Object.assign({}, ...st.filter(Boolean)) : st || {};
  return Number(plano.width) || 26;
}

const MapView = React.forwardRef(function MapView(props, ref) {
  const { style, initialRegion, region, onRegionChangeComplete, onPress, scrollEnabled = true, zoomEnabled = true, mapPadding, onPanDrag, children } = props;
  const caja = React.useRef(null);
  const mapa = React.useRef(null);
  const grupo = React.useRef(null);
  const alMover = React.useRef(onRegionChangeComplete);
  alMover.current = onRegionChangeComplete;
  const alTocar = React.useRef(onPress);
  alTocar.current = onPress;
  const alArrastrar = React.useRef(onPanDrag);
  alArrastrar.current = onPanDrag;
  const relleno = React.useRef(mapPadding);
  relleno.current = mapPadding;
  const [listo, setListo] = React.useState(false);

  // Con la pestaña oculta el mapa mide 0 y Leaflet calcularía un encuadre roto: la última orden
  // espera a que el mapa vuelva a verse.
  const pendiente = React.useRef(null);
  const ordenar = (orden) => {
    const m = mapa.current;
    if (m && caja.current && caja.current.clientHeight > 0) { m.invalidateSize({ pan: false }); orden(m); } else pendiente.current = orden;
  };

  React.useImperativeHandle(ref, () => ({
    fitToCoordinates(puntos, opciones) {
      if (!puntos || puntos.length === 0) return;
      ordenar((m) => {
        const p = { top: 30, right: 30, bottom: 30, left: 30, ...((opciones && opciones.edgePadding) || {}) };
        const r = relleno.current || {};
        m.fitBounds(window.L.latLngBounds(puntos.map((c) => [c.latitude, c.longitude])), {
          paddingTopLeft: [p.left, p.top + (r.top || 0)], paddingBottomRight: [p.right, p.bottom + (r.bottom || 0)], maxZoom: 17,
        });
      });
    },
    animateCamera(cam) {
      if (!cam || !cam.center) return;
      ordenar((m) => {
        // El centro útil es el de la parte que no tapan los paneles (mapPadding).
        const r = relleno.current || {};
        const px = m.project([cam.center.latitude, cam.center.longitude]).add([0, ((r.bottom || 0) - (r.top || 0)) / 2]);
        m.panTo(m.unproject(px));
      });
    },
    animateToRegion(r) { if (mapa.current && r) mapa.current.setView([r.latitude, r.longitude], zoomDe(r.latitudeDelta)); },
    getCamera: async () => {
      const c = mapa.current ? mapa.current.getCenter() : { lat: -3.99, lng: -79.2 };
      return { center: { latitude: c.lat, longitude: c.lng } };
    },
  }));

  React.useEffect(() => {
    let vivo = true;
    let observador = null;
    cargarLeaflet().then((L) => {
      if (!vivo || !caja.current || mapa.current) return;
      const r = region || initialRegion || { latitude: -3.99, longitude: -79.2, latitudeDelta: 0.05 };
      const m = L.map(caja.current, { inertiaMaxSpeed: 600, zoomControl: false, dragging: scrollEnabled, scrollWheelZoom: zoomEnabled, doubleClickZoom: zoomEnabled, touchZoom: zoomEnabled, attributionControl: true })
        .setView([r.latitude, r.longitude], zoomDe(r.latitudeDelta));
      // Los botones + y − van abajo a la derecha, para no tapar las indicaciones de la app.
      if (zoomEnabled) L.control.zoom({ position: 'bottomright' }).addTo(m);
      L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, attribution: '© OpenStreetMap', className: 'bsl-mapa-claro' }).addTo(m);
      m.on('dragstart', () => { if (alArrastrar.current) alArrastrar.current(); });
      let porGesto = false;
      m.on('dragstart zoomstart', () => { porGesto = true; });
      m.on('moveend', () => {
        const c = m.getCenter();
        if (alMover.current) alMover.current({ latitude: c.lat, longitude: c.lng, ...deltaDe(m) }, { isGesture: porGesto });
        porGesto = false;
      });
      // Tocar el mapa entrega la coordenada como en react-native-maps (nativeEvent.coordinate).
      m.on('click', (e) => {
        if (alTocar.current) alTocar.current({ nativeEvent: { coordinate: { latitude: e.latlng.lat, longitude: e.latlng.lng } } });
      });
      grupo.current = L.layerGroup().addTo(m);
      mapa.current = m;
      // El contenedor puede medir 0 al montar: se recalcula el tamaño cuando ya se pintó.
      setTimeout(() => { if (mapa.current === m) m.invalidateSize(); }, 200);
      observador = new ResizeObserver(() => {
        if (mapa.current !== m || !caja.current || caja.current.clientHeight === 0) return;
        m.invalidateSize({ pan: false });
        const orden = pendiente.current;
        pendiente.current = null;
        if (orden) orden(m);
      });
      observador.observe(caja.current);
      setListo(true);
    }).catch(() => {});
    return () => { vivo = false; if (observador) observador.disconnect(); if (mapa.current) { mapa.current.remove(); mapa.current = null; } };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  return React.createElement(
    View,
    { style: [{ backgroundColor: '#ECEEF2', overflow: 'hidden' }, style] },
    // zIndex 0 encierra las capas de Leaflet (z-index 400+) para que no tapen el pin ni los botones de la app.
    React.createElement('div', { ref: caja, style: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, zIndex: 0 } }),
    React.createElement(CtxMapa.Provider, { value: listo ? grupo.current : null }, children),
  );
});

module.exports = MapView;
module.exports.default = MapView;
module.exports.Marker = Marker;
module.exports.Polyline = Polyline;
module.exports.Circle = Circle;
module.exports.PROVIDER_GOOGLE = 'google';
