// Vídeos de una jugada: los de ejemplo de la Biblioteca y los que pega el entrenador (YouTube o Vimeo, con su trozo).
// El vídeo solo se carga al tocar «Ver»: no gasta datos al abrir la ficha y sin conexión se dice claro que hace falta internet.
import { useEffect, useState } from 'react';
import type { Clip } from '../sistemas/enciclopedia/formato';
import { SANDBOX_VIDEO, direccionIncrustada, guardarVideos, nuevoClip, verTiempo, videosMios } from '../sistemas/videos';

function useEnLinea() {
  const [si, setSi] = useState(() => navigator.onLine);
  useEffect(() => {
    const poner = () => setSi(navigator.onLine);
    window.addEventListener('online', poner);
    window.addEventListener('offline', poner);
    return () => { window.removeEventListener('online', poner); window.removeEventListener('offline', poner); };
  }, []);
  return si;
}

const trozo = (c: Clip) =>
  c.inicio !== undefined || c.fin !== undefined ? ` · ${verTiempo(c.inicio ?? 0)}${c.fin !== undefined ? `–${verTiempo(c.fin)}` : ''}` : '';

export function VideosJugada({ id, nombre, deLaBiblioteca = [] }: { id: string; nombre: string; deLaBiblioteca?: Clip[] }) {
  const enLinea = useEnLinea();
  const [mios, setMios] = useState(() => videosMios(id));
  const [viendo, setViendo] = useState<Clip | null>(null);
  const [form, setForm] = useState(false);
  const [datos, setDatos] = useState({ url: '', titulo: '', inicio: '', fin: '' });
  const [error, setError] = useState('');

  const guardar = (lista: Clip[]) => {
    try {
      guardarVideos(id, lista);
      setMios(lista);
      return true;
    } catch {
      setError('Este móvil no deja guardar: libera espacio e inténtalo otra vez.');
      return false;
    }
  };
  const anadir = () => {
    const r = nuevoClip(datos);
    if (!r.ok) return setError(r.motivo);
    if (guardar([...mios, r.clip])) {
      setDatos({ url: '', titulo: '', inicio: '', fin: '' });
      setForm(false);
      setError('');
      setViendo(r.clip);
    }
  };
  const quitar = (c: Clip) => {
    if (viendo === c) setViendo(null);
    guardar(mios.filter((x) => x !== c));
  };

  const fila = (c: Clip, propio: boolean) => (
    <li key={(propio ? 'm' : 'b') + c.url + (c.inicio ?? '')} className="video-fila">
      <button className={viendo === c ? 'chip on' : 'chip'} disabled={!enLinea} aria-pressed={viendo === c} onClick={() => setViendo(viendo === c ? null : c)}>
        {viendo === c ? '■ Cerrar' : '▶ Ver'}
      </button>
      <span className="video-datos">
        <span>{c.titulo}</span>
        <span className="meta">{[c.canal, propio ? 'Tuyo' : 'De la Biblioteca'].filter(Boolean).join(' · ')}{trozo(c)}</span>
      </span>
      {propio && <button className="ver-todas" onClick={() => quitar(c)} aria-label={`Quitar el vídeo ${c.titulo}`}>Quitar</button>}
    </li>
  );

  const src = viendo && enLinea ? direccionIncrustada(viendo) : null;
  return (
    <section className="videos-jugada" aria-label="Vídeos de la jugada">
      <h2>Vídeos</h2>
      {!enLinea && <p className="aviso" role="status">Los vídeos necesitan internet. La jugada, la animación y la ficha funcionan igual sin conexión.</p>}
      {src && (
        <div className="video-marco">
          <iframe src={src} title={`Vídeo: ${viendo!.titulo}`} sandbox={SANDBOX_VIDEO} allow="encrypted-media; picture-in-picture; fullscreen" allowFullScreen referrerPolicy="strict-origin-when-cross-origin" loading="lazy" />
        </div>
      )}
      {deLaBiblioteca.length + mios.length === 0 && <p className="meta">Aún no hay vídeos de «{nombre}». Pega uno de YouTube o Vimeo y elige el trozo que enseña la jugada.</p>}
      {(deLaBiblioteca.length > 0 || mios.length > 0) && (
        <ul className="lista-videos">
          {deLaBiblioteca.map((c) => fila(c, false))}
          {mios.map((c) => fila(c, true))}
        </ul>
      )}
      {form ? (
        <div className="form-video">
          <label>Enlace de YouTube o Vimeo<input type="url" inputMode="url" value={datos.url} placeholder="https://www.youtube.com/watch?v=…" onChange={(e) => setDatos({ ...datos, url: e.target.value })} /></label>
          <label>Título (opcional)<input value={datos.titulo} placeholder="Por ejemplo: final ACB, 2.º cuarto" onChange={(e) => setDatos({ ...datos, titulo: e.target.value })} /></label>
          <div className="fila-tiempos">
            <label>Empieza en<input value={datos.inicio} inputMode="numeric" placeholder="1:23" onChange={(e) => setDatos({ ...datos, inicio: e.target.value })} /></label>
            <label>Acaba en<input value={datos.fin} inputMode="numeric" placeholder="1:41" onChange={(e) => setDatos({ ...datos, fin: e.target.value })} /></label>
          </div>
          {error && <p className="aviso" role="alert">{error}</p>}
          <div className="fila-chips">
            <button className="chip on" onClick={anadir}>Guardar vídeo</button>
            <button className="chip" onClick={() => { setForm(false); setError(''); }}>Cancelar</button>
          </div>
          <p className="meta">El enlace se guarda en este móvil y viaja en la copia de seguridad de Ajustes. Vimeo empieza en el segundo elegido, pero no se para solo al final.</p>
        </div>
      ) : (
        <button className="secundario ancho" onClick={() => setForm(true)}>+ Añadir vídeo de internet</button>
      )}
    </section>
  );
}
