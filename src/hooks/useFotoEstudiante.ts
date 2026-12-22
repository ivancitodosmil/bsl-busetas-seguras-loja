import { useEffect, useState } from 'react';
import { fotoEstudiante } from '../servicios/fotos';

export function useFotoEstudiante(ruta: string | null | undefined) {
  const [url, setUrl] = useState<string | null>(null);
  useEffect(() => {
    let vivo = true;
    setUrl(null);
    if (ruta) fotoEstudiante(ruta).then((u) => { if (vivo) setUrl(u); }).catch(() => {});
    return () => { vivo = false; };
  }, [ruta]);
  return url;
}
