import { beforeEach, describe, expect, it } from 'vitest';
import { direccionIncrustada, guardarVideos, leerTiempo, nuevoClip, reconocerVideo, verTiempo, videosMios } from './videos';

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
