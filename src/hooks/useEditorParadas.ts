import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigation } from '@react-navigation/native';
import { useNotificador } from '../ui';
import { chofer, type EstudianteLista } from '../servicios/chofer';
import { calcularHorarios, optimizarOrden, trazar } from '../servicios/trazado';
import { pedir, supabase } from '../config/supabase';
import type { NavChofer } from '../navegacion/tipos';
import type { Coordenada, Direccion, Escuela, Parada, Ruta, TipoParada } from '../tipos';
import { aMinutos, distanciaM, hhmm, mensajeError } from '../utils';

export interface Elemento {
  clave: string;
  kind: TipoParada;
  student_id: string | null;
  school_id: string | null;
  nombre: string;
  etiqueta: string;
  calle: string | null;
  escuelaCorta: string | null;
  escuelaColor: string | null;
  horaEscuela: string | null;
  latitude: number | null;
  longitude: number | null;
}

export const esCasa = (k: TipoParada) => k === 'pickup_home' || k === 'dropoff_home';

export const calleDe = (d: Pick<Direccion, 'main_street' | 'cross_street'> | null | undefined) =>
  d ? [d.main_street, d.cross_street].filter(Boolean).join(' y ') || null : null;

export function mismoSitio(a: Elemento | undefined, b: Elemento): boolean {
  return !!a && esCasa(a.kind) && a.kind === b.kind && a.latitude != null && b.latitude != null &&
    distanciaM(a as Coordenada, b as Coordenada) < 30;
}

export function useEditorParadas(rutaId: string) {
  const navegacion = useNavigation<NavChofer>();
  const notificador = useNotificador();
  const [ruta, setRuta] = useState<Ruta | null>(null);
  const [elementos, setElementos] = useState<Elemento[]>([]);
  const [estudiantes, setEstudiantes] = useState<EstudianteLista[]>([]);
  const [escuelas, setEscuelas] = useState<Escuela[]>([]);
  const [direcciones, setDirecciones] = useState<Record<string, Direccion>>({});
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState<unknown>(null);
  const [sucio, setSucio] = useState(false);
  const [horas, setHoras] = useState<(string | null)[]>([]);
  const [linea, setLinea] = useState<Coordenada[]>([]);
  const [calculando, setCalculando] = useState(false);
  const [guardando, setGuardando] = useState(false);
  const ida = ruta?.direction !== 'dropoff';
  async function cargar() {
    setCargando(true);
    setError(null);
    try {
      const [r, paradas, ests, escs] = await Promise.all([
        chofer.ruta(rutaId), chofer.paradas(rutaId), chofer.estudiantes(), chofer.escuelas(),
      ]);
      const ids = ests.flatMap((e) => [e.default_pickup_address_id, e.default_dropoff_address_id]).filter(Boolean) as string[];
      const dirs = ids.length ? await pedir<Direccion[]>(supabase.from('addresses').select('*').in('id', ids)) : [];
      setRuta(r);
      setEstudiantes(ests);
      setEscuelas(escs);
      setDirecciones(Object.fromEntries(dirs.map((d) => [d.id, d])));
      setElementos(paradas.map((p: Parada) => ({
        clave: p.stop_id,
        kind: p.kind,
        student_id: p.student_id,
        school_id: p.school_id,
        nombre: (esCasa(p.kind) ? p.student_full_name ?? p.student_name : p.school_name) ?? '',
        etiqueta: p.label,
        calle: p.street,
        escuelaCorta: p.school_short,
        escuelaColor: p.school_color,
        horaEscuela: esCasa(p.kind) ? null : p.school_time,
        latitude: p.latitude,
        longitude: p.longitude,
      })));
      setHoras(paradas.map((p) => p.estimated_time));
      setLinea(r.polyline ?? []);
      setSucio(false);
    } catch (e) {
      setError(e);
    } finally {
      setCargando(false);
    }
  }
  useEffect(() => { cargar(); }, [rutaId]); // eslint-disable-line react-hooks/exhaustive-deps // eslint-disable-line react-hooks/exhaustive-deps

  const firma = elementos.map((i) => i.clave).join('|');
  const turno = useRef(0);
  useEffect(() => {
    if (!ruta || cargando) return;
    if (!sucio && horas.length === elementos.length && horas.every(Boolean) && linea.length > 1) return;
    const miTurno = ++turno.current;
    const conPunto = elementos.map((elemento, i) => ({ it: elemento, i })).filter((x) => x.it.latitude != null && x.it.longitude != null);
    if (conPunto.length === 0) {
      setHoras(elementos.map(() => null));
      setLinea([]);
      setCalculando(false);
      return;
    }
    setCalculando(true);
    const reloj = setTimeout(async () => {
      const t = await trazar(conPunto.map((x) => ({ latitude: x.it.latitude as number, longitude: x.it.longitude as number })));
      if (miTurno !== turno.current) return;
      const h = calcularHorarios(hhmm(ruta.departure_time), t.tramosM, conPunto.length);
      const resultado: (string | null)[] = elementos.map(() => null);
      conPunto.forEach((x, k) => { resultado[x.i] = h[k]; });
      setHoras(resultado);
      setLinea(t.linea);
      setCalculando(false);
    }, 500);
    return () => clearTimeout(reloj);
  }, [firma, ruta?.id, cargando]); // eslint-disable-line react-hooks/exhaustive-deps // eslint-disable-line react-hooks/exhaustive-deps

  const [optimizando, setOptimizando] = useState(false);
  async function optimizar() {
    setOptimizando(true);
    try {
      const { orden, porCalles } = await optimizarOrden(elementos, ida ? 'pickup' : 'dropoff');
      cambiar(orden);
      notificador.mostrar(porCalles ? 'Paradas ordenadas por el camino más corto. Revisa y guarda.' : 'Sin conexión: ordenamos por cercanía. Revisa y guarda.');
    } finally {
      setOptimizando(false);
    }
  }
  function cambiar(nuevos: Elemento[]) {
    setElementos(nuevos);
    setSucio(true);
  }
  function mover(i: number, d: -1 | 1) {
    const j = i + d;
    if (j < 0 || j >= elementos.length) return;
    const n = [...elementos];
    [n[i], n[j]] = [n[j], n[i]];
    cambiar(n);
  }
  function agregarNino(e: EstudianteLista) {
    const idDir = ida ? e.default_pickup_address_id : e.default_dropoff_address_id ?? e.default_pickup_address_id;
    const d = idDir ? direcciones[idDir] : undefined;
    const nuevo: Elemento = {
      clave: `n-${e.id}`,
      kind: ida ? 'pickup_home' : 'dropoff_home',
      student_id: e.id,
      school_id: e.school_id,
      nombre: `${e.first_name} ${e.last_name}`.trim(),
      etiqueta: !d || d.label.toLowerCase() === 'casa' ? `Casa ${e.last_name}`.trim() : d.label,
      calle: calleDe(d),
      escuelaCorta: e.school?.short_name ?? null,
      escuelaColor: e.school?.color ?? null,
      horaEscuela: null,
      latitude: d?.latitude ?? null,
      longitude: d?.longitude ?? null,
    };
    const n = [...elementos];
    const iEscuela = n.findIndex((x) => !esCasa(x.kind) && x.school_id === e.school_id);
    if (ida && iEscuela >= 0) n.splice(iEscuela, 0, nuevo);
    else n.push(nuevo);
    cambiar(n);
  }
  function agregarEscuela(e: Escuela) {
    const nuevo: Elemento = {
      clave: `e-${e.id}`,
      kind: ida ? 'dropoff_school' : 'pickup_school',
      student_id: null,
      school_id: e.id,
      nombre: e.name,
      etiqueta: e.name,
      calle: calleDe(e.address) ?? e.gate_reference,
      escuelaCorta: e.short_name,
      escuelaColor: e.color,
      horaEscuela: hhmm(ida ? e.entry_time : e.exit_time),
      latitude: e.address?.latitude ?? null,
      longitude: e.address?.longitude ?? null,
    };
    if (ida) cambiar([...elementos, nuevo]);
    else {
      const n = [...elementos];
      const iCasa = n.findIndex((x) => esCasa(x.kind) && x.school_id === e.id);
      if (iCasa >= 0) n.splice(iCasa, 0, nuevo);
      else n.push(nuevo);
      cambiar(n);
    }
  }
  const ninosLibres = useMemo(() => estudiantes.filter((e) => !elementos.some((i) => i.student_id === e.id)), [estudiantes, elementos]);
  const escuelasLibres = useMemo(() => escuelas.filter((e) => !elementos.some((i) => !esCasa(i.kind) && i.school_id === e.id)), [escuelas, elementos]);
  const avisos = useMemo(() => {
    const lista: { titulo: string; texto?: string; estudianteId?: string }[] = [];
    elementos.forEach((elemento, i) => {
      if (esCasa(elemento.kind)) {
        if (elemento.latitude == null) lista.push({ titulo: `Falta la casa de ${elemento.nombre}`, texto: 'La marca su representante en su app. Hasta entonces la parada no aparece en el mapa.', estudianteId: elemento.student_id ?? undefined });
        if (!elemento.school_id) return;
        const iEsc = elementos.findIndex((x) => !esCasa(x.kind) && x.school_id === elemento.school_id);
        if (iEsc < 0) lista.push({ titulo: `Falta la escuela de ${elemento.nombre}`, texto: `Agrega ${elemento.escuelaCorta ?? 'su escuela'} como parada de esta ruta.` });
        else if (ida && iEsc < i) lista.push({ titulo: `${elemento.nombre} sube después de su escuela`, texto: `Mueve su casa antes de ${elemento.escuelaCorta ?? 'la escuela'}.` });
        else if (!ida && iEsc > i) lista.push({ titulo: `${elemento.nombre} baja antes de pasar por su escuela`, texto: `Mueve ${elemento.escuelaCorta ?? 'la escuela'} antes de su casa.` });
      } else if (ida && elemento.horaEscuela && horas[i] && aMinutos(horas[i]) > aMinutos(elemento.horaEscuela)) {
        lista.push({ titulo: `Llegas tarde a ${elemento.escuelaCorta ?? elemento.nombre}`, texto: `Llegada estimada ${horas[i]} y la entrada es a las ${elemento.horaEscuela}. Sal antes o cambia el orden.` });
      }
    });
    return lista;
  }, [elementos, horas, ida]);

  async function guardar() {
    if (elementos.length < 1 || elementos.length > 50) {
      notificador.mostrar('Una ruta necesita entre 1 y 50 paradas.', { tipo: 'error' });
      return;
    }
    setGuardando(true);
    try {
      await chofer.guardarParadas(rutaId, elementos.map((elemento, i) => ({
        kind: elemento.kind,
        student_id: esCasa(elemento.kind) ? elemento.student_id : null,
        school_id: esCasa(elemento.kind) ? null : elemento.school_id,
        estimated_time: horas[i] ?? null,
      })));
      await chofer.guardarTrazado(rutaId, linea.length > 1 ? linea : null).catch(() => {});
      notificador.mostrar('Paradas guardadas. Avisamos a los representantes.', { tipo: 'exito' });
      navegacion.goBack();
    } catch (e) {
      notificador.mostrar(mensajeError(e), { tipo: 'error' });
    } finally {
      setGuardando(false);
    }
  }
  const paradasMapa = useMemo<Parada[]>(() => elementos.map((elemento, i) => ({
    stop_id: elemento.clave, position: i + 1, kind: elemento.kind, student_id: elemento.student_id, school_id: elemento.school_id,
    student_name: elemento.nombre, student_full_name: elemento.nombre, student_photo: null, notes: null, school_name: elemento.nombre,
    school_short: elemento.escuelaCorta, school_color: elemento.escuelaColor, school_time: elemento.horaEscuela, label: elemento.etiqueta, street: elemento.calle,
    reference: null, address_id: null, latitude: elemento.latitude, longitude: elemento.longitude, estimated_time: horas[i] ?? null,
    absent: false, absence_reason: null, absence_scope: null, absence_by: null,
  })), [elementos, horas]);

  return {
    navegacion, ruta, elementos, estudiantes, escuelas, cargando, error, sucio, horas, linea, calculando,
    guardando, ida, cargar, optimizando, optimizar, cambiar, mover, agregarNino, agregarEscuela,
    ninosLibres, escuelasLibres, avisos, guardar, paradasMapa,
  };
}
