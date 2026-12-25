import { afterEach, describe, expect, it, vi } from 'vitest';
import { dejarCopia, esDelMovil, masNueva, nombreOrdenador, permiso, type Carpeta } from './carpeta';
import { fotoAlmacen } from '../copiaTodo';

function carpetaFalsa(archivos: [string, number][], dado = 'granted') {
  const escritos: Record<string, string> = {};
  const c: Carpeta = {
    name: 'Horns',
    async *values() { for (const [name, lastModified] of archivos) yield { kind: 'file', name, getFile: async () => ({ name, lastModified, text: async () => name }) }; },
    getFileHandle: async (n) => ({ createWritable: async () => ({ write: async (t) => { escritos[n] = t; }, close: async () => {} }) }),
    queryPermission: async () => dado, requestPermission: async () => 'granted',
  };
  return { c, escritos };
}
afterEach(() => vi.unstubAllGlobals());

describe('carpeta compartida', () => {
  it('coge la copia más nueva del móvil y no la que dejó el ordenador ni otros archivos', async () => {
    const { c } = carpetaFalsa([['horns-copia-2026-12-01.json', 10], ['horns-copia-2026-12-20 (1).json', 30], [nombreOrdenador(new Date(2026, 11, 25)), 99], ['notas.json', 100], ['horns-copia.txt', 101]]);
    expect((await masNueva(c))?.name).toBe('horns-copia-2026-12-20 (1).json');
    expect(await masNueva(carpetaFalsa([]).c)).toBeUndefined();
  });
  it('lo que deja el ordenador lleva fecha y hora, así no pisa nada', async () => {
    const { c, escritos } = carpetaFalsa([]);
    const n = await dejarCopia(c, '{}', new Date(2026, 11, 25, 9, 5, 7));
    expect(n).toBe('horns-copia-2026-12-25-090507-ordenador.json');
    expect(escritos[n]).toBe('{}');
    expect(esDelMovil(n)).toBe(false);
  });
  it('sin permiso no pregunta solo: espera a que lo pulse el entrenador', async () => {
    const { c } = carpetaFalsa([], 'prompt');
    expect(await permiso(c, false)).toBe(false);
    expect(await permiso(c, true)).toBe(true);
  });
  it('deshacer deja el almacén como estaba', () => {
    const m: Record<string, string> = { uno: '1' };
    const falso = Object.defineProperties(m, {
      getItem: { value: (k: string) => m[k] ?? null }, setItem: { value: (k: string, v: string) => { m[k] = v; } }, clear: { value: () => { for (const k of Object.keys(m)) delete m[k]; } },
    });
    vi.stubGlobal('localStorage', falso);
    const foto = fotoAlmacen();
    expect(foto.igual()).toBe(true);
    localStorage.setItem('uno', '2'); localStorage.setItem('dos', 'x');
    expect(foto.igual()).toBe(false);
    foto.volver();
    expect({ ...m }).toEqual({ uno: '1' });
  });
});
