// Vídeos de internet pegados a una jugada: un enlace de YouTube o Vimeo con el trozo que interesa (inicio y fin).
// Los del entrenador se guardan en su móvil; la Biblioteca trae además algunos de ejemplo en cada ficha.
// Los vídeos necesitan internet: sin conexión la pantalla lo dice y no intenta cargarlos.
import type { Clip } from './enciclopedia/formato';

const CLAVE = 'horns.videos';

export interface VideoReconocido {
  proveedor: 'youtube' | 'vimeo';
  id: string;
  /** Vimeo «oculto»: la clave que va en el enlace (vimeo.com/123/abcdef o ?h=abcdef); sin ella no se reproduce. */
  clave?: string;
}

/**
 * La caja del reproductor (atributo sandbox del iframe): YouTube y Vimeo necesitan sus scripts y su propio origen, y
 * abrir su web en otra pestaña; nunca pueden mover la página de la app ni abrir formularios.
 */
export const SANDBOX_VIDEO = 'allow-scripts allow-same-origin allow-presentation allow-popups allow-popups-to-escape-sandbox';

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
    const m = u.pathname.match(/(?:^|\/)(\d{6,12})(?:\/([0-9a-f]{6,20}))?(?:\/|$)/);
    if (!m) return null;
    const clave = m[2] ?? (/^[0-9a-f]{6,20}$/.test(u.searchParams.get('h') ?? '') ? u.searchParams.get('h')! : undefined);
    return { proveedor: 'vimeo', id: m[1], ...(clave ? { clave } : {}) };
  }
  return null;
}

/** «1:23», «83», «1:02:03» o «1m23s» → segundos. Vacío → undefined. Mal escrito → NaN. */
export function leerTiempo(texto: string): number | undefined {
  const t = texto.trim().toLowerCase();
  if (!t) return undefined;
  if (/^\d+$/.test(t)) return Number(t);
  if (/^\d{1,2}(:\d{1,2}){1,2}$/.test(t)) {
    const partes = t.split(':').map(Number);
    // Minutos y segundos detrás de los dos puntos: de 0 a 59 («1:75» es un error al escribir, no 2:15).
    if (partes.slice(1).some((n) => n > 59)) return NaN;
    return partes.reduce((s, n) => s * 60 + n, 0);
  }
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
  return `https://player.vimeo.com/video/${v.id}?playsinline=1${v.clave ? `&h=${v.clave}` : ''}${clip.inicio ? `#t=${Math.floor(clip.inicio)}s` : ''}`;
}

/** El enlace de siempre de un vídeo (sin parámetros sueltos): el mismo vídeo pegado de dos formas es el mismo. */
const enlaceCorto = (v: VideoReconocido) =>
  v.proveedor === 'youtube' ? `https://www.youtube.com/watch?v=${v.id}` : `https://vimeo.com/${v.id}${v.clave ? `/${v.clave}` : ''}`;

/** Tope de vídeos propios por jugada (también al juntar copias). */
const MAX_POR_JUGADA = 50;
/** Nombres que un objeto ya trae de serie: una «jugada» llamada así no se guarda. */
const IDS_PROHIBIDOS = new Set(['__proto__', 'constructor', 'prototype']);

/** Comprueba lo que escribe el entrenador. Devuelve el trozo listo o el motivo por el que no vale. */
export function nuevoClip(datos: { url: string; titulo: string; inicio: string; fin: string }): { ok: true; clip: Clip } | { ok: false; motivo: string } {
  const v = reconocerVideo(datos.url);
  if (!v) return { ok: false, motivo: 'Pega un enlace de YouTube o de Vimeo (por ejemplo https://www.youtube.com/watch?v=…).' };
  const inicio = leerTiempo(datos.inicio);
  const fin = leerTiempo(datos.fin);
  if (Number.isNaN(inicio) || Number.isNaN(fin)) return { ok: false, motivo: 'Escribe los tiempos como 1:23 o en segundos.' };
  if (fin !== undefined && fin <= (inicio ?? 0)) return { ok: false, motivo: 'El final tiene que ir después del inicio.' };
  return { ok: true, clip: { url: enlaceCorto(v), titulo: datos.titulo.trim() || 'Mi vídeo', ...(inicio !== undefined ? { inicio } : {}), ...(fin !== undefined ? { fin } : {}) } };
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

const tiempoValido = (t: unknown) => t === undefined || (typeof t === 'number' && Number.isFinite(t) && t >= 0);
const valido = (c: unknown): c is Clip => !!c && typeof c === 'object' && typeof (c as Clip).url === 'string' && typeof (c as Clip).titulo === 'string' && !!reconocerVideo((c as Clip).url)
  && tiempoValido((c as Clip).inicio) && tiempoValido((c as Clip).fin);

/** Los vídeos que el entrenador ha pegado en esta jugada. */
export function videosMios(id: string): Clip[] {
  const l = leerTodos()[id];
  return Array.isArray(l) ? l.filter(valido) : [];
}

/** Todos los vídeos que el entrenador ha pegado, por jugada (para la copia de seguridad). */
export function todosMisVideos(): Guardados {
  return limpiarVideos(leerTodos());
}

/** Lo que llega en una copia: solo trozos válidos, títulos cortos y un tope por jugada para que un archivo raro no llene el móvil. */
export function limpiarVideos(x: unknown): Guardados {
  const fuera: Guardados = {};
  if (!x || typeof x !== 'object' || Array.isArray(x)) return fuera;
  for (const [id, lista] of Object.entries(x as Record<string, unknown>).slice(0, 2000)) {
    if (id.length > 200 || IDS_PROHIBIDOS.has(id) || !Array.isArray(lista)) continue;
    const buenos = lista.filter(valido).slice(0, MAX_POR_JUGADA).map((c) => ({
      url: enlaceCorto(reconocerVideo(c.url)!), titulo: c.titulo.slice(0, 200) || 'Mi vídeo',
      ...(typeof c.canal === 'string' ? { canal: c.canal.slice(0, 200) } : {}),
      ...(c.inicio !== undefined ? { inicio: c.inicio } : {}), ...(c.fin !== undefined ? { fin: c.fin } : {}),
    }));
    if (buenos.length) fuera[id] = buenos;
  }
  return fuera;
}

/** Junta los vídeos de una copia con los que ya hay: no repite el mismo trozo (mismo enlace y mismo inicio). */
export function juntarVideos(actual: Guardados, copia: Guardados): Guardados {
  const todo: Guardados = { ...actual };
  // Mismo vídeo (aunque se pegara de otra forma) y mismo inicio = mismo trozo, también dentro de la propia copia.
  const clave = (c: Clip) => { const v = reconocerVideo(c.url); return `${v ? enlaceCorto(v) : c.url}|${c.inicio ?? 0}`; };
  for (const [id, lista] of Object.entries(copia)) {
    if (IDS_PROHIBIDOS.has(id)) continue;
    const ya = new Set((Object.hasOwn(todo, id) ? todo[id] : []).map(clave));
    const nuevos = lista.filter((c) => { const k = clave(c); if (ya.has(k)) return false; ya.add(k); return true; });
    todo[id] = [...(Object.hasOwn(todo, id) ? todo[id] : []), ...nuevos].slice(0, MAX_POR_JUGADA);
  }
  return todo;
}

/** Guarda de golpe todos los vídeos propios (al cargar una copia). Lanza si el móvil no deja guardar. */
export function guardarTodosMisVideos(todos: Guardados) {
  localStorage.setItem(CLAVE, JSON.stringify(todos));
}

/** Guarda la lista de vídeos propios de una jugada. Lanza si el móvil no deja guardar. */
export function guardarVideos(id: string, lista: Clip[]) {
  const todos = leerTodos();
  if (lista.length) todos[id] = lista;
  else delete todos[id];
  localStorage.setItem(CLAVE, JSON.stringify(todos));
}
