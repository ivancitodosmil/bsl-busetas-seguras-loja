import React, { useState } from 'react';
import { Pressable, View } from 'react-native';
import { Check, ChevronDown, ChevronUp, Home, School, Undo2 } from 'lucide-react-native';
import { esEscuela, type Grupo, type Nino, type TipoMarca } from '../../../hooks/useRecorridoActivo';
import { esp, useTema } from '../../../tema';
import { Boton, Chip, Tarjeta, Texto } from '../../../ui';

interface Propiedades {
  grupos: Grupo[];
  ida: boolean;
  proxima: Grupo | null;
  saltadas: string[];
  grupoHecho: (g: Grupo) => boolean;
  ninosDeGrupo: (g: Grupo) => Nino[];
  entregado: (id: string) => string | null;
  tiene: (id: string, tipo: TipoMarca) => string | null;
  onDeshacer: (nino: Nino, tipo: TipoMarca) => void;
  onRetomar: (clave: string) => void;
}

export function ListaParadas({ grupos, ida, proxima, saltadas, grupoHecho, ninosDeGrupo, entregado, tiene, onDeshacer, onRetomar }: Propiedades) {
  const { c } = useTema();
  const [verParadas, setVerParadas] = useState(false);
  let escuelaDeTramo: string | null = null;
  return (
    <Tarjeta>
      <Pressable
        onPress={() => setVerParadas((v) => !v)}
        accessibilityRole="button"
        accessibilityState={{ expanded: verParadas }}
        style={{ flexDirection: 'row', alignItems: 'center', minHeight: 48 }}
      >
        <Texto v="subtitulo" style={{ flex: 1 }}>Paradas: {grupos.filter(grupoHecho).length} de {grupos.length}</Texto>
        {verParadas ? <ChevronUp size={22} color={c.texto2} /> : <ChevronDown size={22} color={c.texto2} />}
      </Pressable>
      {verParadas ? grupos.map((g, i) => {
        const p = g.principal;
        const hecho = grupoHecho(g);
        const saltada = saltadas.includes(g.clave);
        const esProxima = proxima?.clave === g.clave;
        const sig = ida ? grupos.slice(i).find((x) => esEscuela(x.principal))?.principal ?? null : null;
        const titulo = sig && sig.school_id !== escuelaDeTramo ? `Hacia ${sig.school_name ?? sig.label}` : null;
        if (sig) escuelaDeTramo = sig.school_id;
        const Icono = esEscuela(p) ? School : Home;
        const suyos = esEscuela(p) ? [] : ninosDeGrupo(g);
        return (
          <View key={g.clave}>
            {titulo ? <Texto v="medioFuerte" color="texto2" style={{ marginTop: esp.md }}>{titulo}</Texto> : null}
            <View style={{ flexDirection: 'row', gap: 12, paddingVertical: 10, alignItems: 'flex-start', borderTopWidth: titulo || i === 0 ? 0 : 1, borderTopColor: c.borde }}>
              <View style={{ width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center', backgroundColor: hecho ? c.exito : esProxima ? c.acento : esEscuela(p) ? (p.school_color ?? c.neutro) : c.principalSuave }}>
                {hecho ? <Check size={18} color="#FFFFFF" strokeWidth={2.6} /> : <Icono size={17} color={esProxima ? c.sobreAcento : esEscuela(p) ? '#FFFFFF' : c.principal} strokeWidth={2.2} />}
              </View>
              <View style={{ flex: 1, gap: 4 }}>
                <Texto v="fuerte" color={hecho ? 'texto3' : 'texto'} style={{ fontSize: 18, lineHeight: 24 }}>{p.label}{saltada && !hecho ? ' (saltada)' : ''}</Texto>
                {p.street ?? p.reference ? <Texto v="medio" color="texto2">{p.street ?? p.reference}</Texto> : null}
                {suyos.length > 0 ? (
                  <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 2 }}>
                    {suyos.map((n) => {
                      const tipo: TipoMarca | null = entregado(n.student_id) ? (ida ? 'school_arrival' : 'dropped') : tiene(n.student_id, 'boarded') ? 'boarded' : null;
                      return (
                        <Chip
                          key={n.student_id}
                          texto={tipo ? `${n.nombre}, ${tipo === 'boarded' ? 'a bordo' : 'entregado'}` : n.nombre}
                          icono={tipo ? Undo2 : undefined}
                          seleccionado={!!tipo}
                          color={tipo ? c.exito : undefined}
                          onPress={tipo ? () => onDeshacer(n, tipo) : undefined}
                        />
                      );
                    })}
                  </View>
                ) : null}
                {saltada && !hecho ? (
                  <Boton titulo="Volver a esta parada" variante="fantasma" tamano="compacto" onPress={() => onRetomar(g.clave)} />
                ) : null}
              </View>
            </View>
          </View>
        );
      }) : null}
    </Tarjeta>
  );
}
