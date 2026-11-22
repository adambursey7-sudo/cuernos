import { beforeEach, describe, expect, it } from 'vitest';
import { SANDBOX_VIDEO, direccionIncrustada, juntarVideos, limpiarVideos, guardarVideos, leerTiempo, nuevoClip, reconocerVideo, verTiempo, videosMios } from './videos';

describe('enlaces de vídeo', () => {
  it('reconoce YouTube en todas sus formas y Vimeo', () => {
    for (const u of ['https://www.youtube.com/watch?v=AbCdEfGhIjK&t=30', 'https://youtu.be/AbCdEfGhIjK?si=x', 'https://m.youtube.com/watch?v=AbCdEfGhIjK', 'https://www.youtube.com/shorts/AbCdEfGhIjK', 'https://www.youtube.com/embed/AbCdEfGhIjK'])
      expect(reconocerVideo(u), u).toEqual({ proveedor: 'youtube', id: 'AbCdEfGhIjK' });
    expect(reconocerVideo('https://vimeo.com/76979871')).toEqual({ proveedor: 'vimeo', id: '76979871' });
    expect(reconocerVideo('https://player.vimeo.com/video/76979871')).toEqual({ proveedor: 'vimeo', id: '76979871' });
  });
  it('no acepta otras webs ni texto suelto', () => {
    for (const u of ['hola', 'https://example.com/watch?v=AbCdEfGhIjK', 'javascript:alert(1)', 'https://www.youtube.com/watch?v=corto', 'https://vimeo.com/channels/staffpicks']) expect(reconocerVideo(u), u).toBeNull();
  });
  it('lee los tiempos como los escribe un entrenador', () => {
    expect(leerTiempo('83')).toBe(83);
    expect(leerTiempo('1:23')).toBe(83);
    expect(leerTiempo('1:02:03')).toBe(3723);
    expect(leerTiempo('1m23s')).toBe(83);
    expect(leerTiempo('')).toBeUndefined();
    expect(leerTiempo('un rato')).toBeNaN();
    expect(verTiempo(83)).toBe('1:23');
    expect(verTiempo(3723)).toBe('1:02:03');
  });
  it('el vídeo incrustado empieza y acaba en el trozo elegido', () => {
    const d = direccionIncrustada({ url: 'https://youtu.be/AbCdEfGhIjK', inicio: 83, fin: 101 })!;
    expect(d).toMatch(/^https:\/\/www\.youtube-nocookie\.com\/embed\/AbCdEfGhIjK\?/);
    expect(d).toContain('start=83');
    expect(d).toContain('end=101');
    expect(direccionIncrustada({ url: 'https://vimeo.com/76979871', inicio: 10 })).toBe('https://player.vimeo.com/video/76979871?playsinline=1#t=10s');
    expect(direccionIncrustada({ url: 'https://example.com' })).toBeNull();
  });
  it('comprueba lo que escribe el entrenador', () => {
    expect(nuevoClip({ url: 'https://youtu.be/AbCdEfGhIjK', titulo: ' Cuernos ACB ', inicio: '0:30', fin: '0:50' })).toEqual({ ok: true, clip: { url: 'https://www.youtube.com/watch?v=AbCdEfGhIjK', titulo: 'Cuernos ACB', inicio: 30, fin: 50 } });
    expect(nuevoClip({ url: 'https://youtu.be/AbCdEfGhIjK', titulo: '', inicio: '', fin: '' })).toEqual({ ok: true, clip: { url: 'https://www.youtube.com/watch?v=AbCdEfGhIjK', titulo: 'Mi vídeo' } });
    expect(nuevoClip({ url: 'https://youtu.be/AbCdEfGhIjK', titulo: '', inicio: '0:50', fin: '0:30' }).ok).toBe(false);
    expect(nuevoClip({ url: 'https://youtu.be/AbCdEfGhIjK', titulo: '', inicio: 'luego', fin: '' }).ok).toBe(false);
    expect(nuevoClip({ url: 'https://tiktok.com/x', titulo: '', inicio: '', fin: '' }).ok).toBe(false);
  });
});

describe('vídeos guardados en el móvil', () => {
  const datos = new Map<string, string>();
  beforeEach(() => {
    datos.clear();
    (globalThis as { localStorage?: unknown }).localStorage = { getItem: (k: string) => datos.get(k) ?? null, setItem: (k: string, v: string) => void datos.set(k, v), removeItem: (k: string) => void datos.delete(k) };
  });
  it('se guardan por jugada y se borran', () => {
    const c = { url: 'https://www.youtube.com/watch?v=AbCdEfGhIjK', titulo: 'x', inicio: 3 };
    guardarVideos('horns-flare', [c]);
    expect(videosMios('horns-flare')).toEqual([c]);
    expect(videosMios('otra')).toEqual([]);
    guardarVideos('horns-flare', []);
    expect(videosMios('horns-flare')).toEqual([]);
  });
  it('un dato roto o un enlace raro no rompen la pantalla', () => {
    datos.set('horns.videos', '{roto');
    expect(videosMios('a')).toEqual([]);
    datos.set('horns.videos', JSON.stringify({ a: [{ url: 'https://example.com', titulo: 'x' }, { url: 'https://youtu.be/AbCdEfGhIjK', titulo: 'y' }, 5] }));
    expect(videosMios('a').map((c) => c.titulo)).toEqual(['y']);
  });
});

describe('revisión: vídeos', () => {
  const datos = new Map<string, string>();
  beforeEach(() => {
    datos.clear();
    (globalThis as { localStorage?: unknown }).localStorage = { getItem: (k: string) => datos.get(k) ?? null, setItem: (k: string, v: string) => void datos.set(k, v), removeItem: (k: string) => void datos.delete(k) };
  });
  it('un Vimeo «oculto» (con su clave en el enlace) se puede ver: la clave pasa al reproductor', () => {
    const r = nuevoClip({ url: 'https://vimeo.com/123456789/abcdef1234', titulo: '', inicio: '', fin: '' });
    expect(r.ok && r.clip.url).toBe('https://vimeo.com/123456789/abcdef1234');
    expect(direccionIncrustada({ url: 'https://vimeo.com/123456789/abcdef1234' })).toBe('https://player.vimeo.com/video/123456789?playsinline=1&h=abcdef1234');
    expect(direccionIncrustada({ url: 'https://player.vimeo.com/video/123456789?h=abcdef1234' })).toBe('https://player.vimeo.com/video/123456789?playsinline=1&h=abcdef1234');
  });
  it('un tiempo imposible (1:75) no vale', () => {
    expect(leerTiempo('1:75')).toBeNaN();
    expect(leerTiempo('1:60:00')).toBeNaN();
    expect(leerTiempo('1:59')).toBe(119);
  });
  it('acabar en el segundo 0 no vale', () => {
    expect(nuevoClip({ url: 'https://youtu.be/AbCdEfGhIjK', titulo: '', inicio: '', fin: '0' }).ok).toBe(false);
  });
  it('un vídeo guardado con tiempos rotos no llega al reproductor', () => {
    datos.set('horns.videos', JSON.stringify({ a: [{ url: 'https://youtu.be/AbCdEfGhIjK', titulo: 'y', inicio: 'x' }, { url: 'https://youtu.be/AbCdEfGhIjK', titulo: 'z', inicio: 5 }] }));
    expect(videosMios('a').map((c) => c.titulo)).toEqual(['z']);
  });
  it('el reproductor va en una caja cerrada: puede reproducir, pero no mover la página de la app', () => {
    expect(SANDBOX_VIDEO).toContain('allow-scripts');
    expect(SANDBOX_VIDEO).toContain('allow-same-origin');
    expect(SANDBOX_VIDEO).not.toContain('allow-top-navigation');
  });
});

describe('revisión 2: vídeos que llegan en una copia', () => {
  const c = { url: 'https://www.youtube.com/watch?v=AbCdEfGhIjK', titulo: 'x', inicio: 3 };
  it('el mismo trozo repetido dentro de la copia entra una sola vez', () => {
    expect(juntarVideos({}, { a: [c, { ...c, titulo: 'otra vez' }] }).a).toHaveLength(1);
  });
  it('youtu.be y watch?v= del mismo vídeo son el mismo, y el enlace se guarda corto', () => {
    const largo = `https://youtu.be/AbCdEfGhIjK?si=${'x'.repeat(5000)}`;
    const l = limpiarVideos({ a: [{ url: largo, titulo: 'y', inicio: 3 }] });
    expect(l.a[0].url).toBe('https://www.youtube.com/watch?v=AbCdEfGhIjK');
    expect(juntarVideos({ a: [c] }, l).a).toHaveLength(1);
  });
  it('cargar muchas copias distintas no pasa del tope por jugada', () => {
    const lista = (desde: number) => Array.from({ length: 50 }, (_, i) => ({ url: c.url, titulo: 't', inicio: desde + i }));
    expect(juntarVideos({ a: lista(0) }, { a: lista(100) }).a.length).toBeLessThanOrEqual(50);
  });
  it('una copia con «__proto__» como jugada no toca nada raro', () => {
    const l = limpiarVideos(JSON.parse(`{"__proto__": [${JSON.stringify(c)}], "b": [${JSON.stringify(c)}]}`));
    expect(Object.getPrototypeOf(l)).toBe(Object.prototype);
    expect(Object.keys(l)).toEqual(['b']);
  });
});
