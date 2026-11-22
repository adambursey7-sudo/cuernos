// Vídeos de internet pegados a una jugada: un enlace de YouTube o Vimeo con el trozo que interesa (inicio y fin).
// Los del entrenador se guardan en su móvil; la Biblioteca trae además algunos de ejemplo en cada ficha.
// Los vídeos necesitan internet: sin conexión la pantalla lo dice y no intenta cargarlos.
import type { Clip } from './enciclopedia/formato';

const CLAVE = 'horns.videos';

export interface VideoReconocido {
  proveedor: 'youtube' | 'vimeo';
  id: string;
}

/** Saca de qué vídeo se trata a partir de un enlace pegado (watch, youtu.be, shorts, embed o vimeo.com/123). */
export function reconocerVideo(texto: string): VideoReconocido | null {
  let u: URL;
  try {
    u = new URL(texto.trim());
  } catch {
    return null;
  }
  if (u.protocol !== 'https:' && u.protocol !== 'http:') return null;
  const host = u.hostname.replace(/^(www\.|m\.)/, '');
  const yt = /^[A-Za-z0-9_-]{11}$/;
  if (host === 'youtu.be') {
    const id = u.pathname.slice(1).split('/')[0];
    return yt.test(id) ? { proveedor: 'youtube', id } : null;
  }
  if (host === 'youtube.com' || host === 'youtube-nocookie.com') {
    const v = u.searchParams.get('v');
    if (v && yt.test(v)) return { proveedor: 'youtube', id: v };
    const m = u.pathname.match(/^\/(?:shorts|embed|live)\/([A-Za-z0-9_-]{11})/);
    return m ? { proveedor: 'youtube', id: m[1] } : null;
  }
  if (host === 'vimeo.com' || host === 'player.vimeo.com') {
    const m = u.pathname.match(/(?:^|\/)(\d{6,12})(?:\/|$)/);
    return m ? { proveedor: 'vimeo', id: m[1] } : null;
  }
  return null;
}

/** «1:23», «83», «1:02:03» o «1m23s» → segundos. Vacío → undefined. Mal escrito → NaN. */
export function leerTiempo(texto: string): number | undefined {
  const t = texto.trim().toLowerCase();
  if (!t) return undefined;
  if (/^\d+$/.test(t)) return Number(t);
  if (/^\d{1,2}(:\d{1,2}){1,2}$/.test(t)) return t.split(':').reduce((s, n) => s * 60 + Number(n), 0);
  const m = t.match(/^(?:(\d+)h)?(?:(\d+)m)?(?:(\d+)s)?$/);
  if (m && (m[1] || m[2] || m[3])) return Number(m[1] ?? 0) * 3600 + Number(m[2] ?? 0) * 60 + Number(m[3] ?? 0);
  return NaN;
}

/** Segundos → «1:05» para enseñarlo. */
export const verTiempo = (s: number) => {
  const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), x = Math.floor(s % 60);
  return h ? `${h}:${String(m).padStart(2, '0')}:${String(x).padStart(2, '0')}` : `${m}:${String(x).padStart(2, '0')}`;
};

/** Dirección para incrustar el trozo. YouTube respeta inicio y fin; Vimeo solo el inicio. */
export function direccionIncrustada(clip: Pick<Clip, 'url' | 'inicio' | 'fin'>): string | null {
  const v = reconocerVideo(clip.url);
  if (!v) return null;
  if (v.proveedor === 'youtube') {
    const q = new URLSearchParams({ rel: '0', playsinline: '1', modestbranding: '1' });
    if (clip.inicio) q.set('start', String(Math.floor(clip.inicio)));
    if (clip.fin) q.set('end', String(Math.floor(clip.fin)));
    return `https://www.youtube-nocookie.com/embed/${v.id}?${q}`;
  }
  return `https://player.vimeo.com/video/${v.id}?playsinline=1${clip.inicio ? `#t=${Math.floor(clip.inicio)}s` : ''}`;
}

/** Comprueba lo que escribe el entrenador. Devuelve el trozo listo o el motivo por el que no vale. */
export function nuevoClip(datos: { url: string; titulo: string; inicio: string; fin: string }): { ok: true; clip: Clip } | { ok: false; motivo: string } {
  const v = reconocerVideo(datos.url);
  if (!v) return { ok: false, motivo: 'Pega un enlace de YouTube o de Vimeo (por ejemplo https://www.youtube.com/watch?v=…).' };
  const inicio = leerTiempo(datos.inicio);
  const fin = leerTiempo(datos.fin);
  if (Number.isNaN(inicio) || Number.isNaN(fin)) return { ok: false, motivo: 'Escribe los tiempos como 1:23 o en segundos.' };
  if (inicio !== undefined && fin !== undefined && fin <= inicio) return { ok: false, motivo: 'El final tiene que ir después del inicio.' };
  const url = v.proveedor === 'youtube' ? `https://www.youtube.com/watch?v=${v.id}` : `https://vimeo.com/${v.id}`;
  return { ok: true, clip: { url, titulo: datos.titulo.trim() || 'Mi vídeo', ...(inicio !== undefined ? { inicio } : {}), ...(fin !== undefined ? { fin } : {}) } };
}

type Guardados = Record<string, Clip[]>;

function leerTodos(): Guardados {
  try {
    const x = JSON.parse(localStorage.getItem(CLAVE) ?? '{}');
    return x && typeof x === 'object' && !Array.isArray(x) ? x : {};
  } catch {
    return {};
  }
}

const valido = (c: unknown): c is Clip => !!c && typeof c === 'object' && typeof (c as Clip).url === 'string' && typeof (c as Clip).titulo === 'string' && !!reconocerVideo((c as Clip).url);

/** Los vídeos que el entrenador ha pegado en esta jugada. */
export function videosMios(id: string): Clip[] {
  const l = leerTodos()[id];
  return Array.isArray(l) ? l.filter(valido) : [];
}

/** Guarda la lista de vídeos propios de una jugada. Lanza si el móvil no deja guardar. */
export function guardarVideos(id: string, lista: Clip[]) {
  const todos = leerTodos();
  if (lista.length) todos[id] = lista;
  else delete todos[id];
  localStorage.setItem(CLAVE, JSON.stringify(todos));
}
