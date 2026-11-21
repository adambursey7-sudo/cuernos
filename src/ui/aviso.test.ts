import { describe, expect, it } from 'vitest';
import { Aviso, textoDeFallo } from './aviso';
import { ErrorJarvis } from '../recursos/jarvis';
import { ErrorIA } from '../conexiones/ia';
import { leerCopia } from '../copia';

describe('mensajes de fallo para el entrenador', () => {
  it('enseña los avisos escritos para él y cambia los del navegador (en inglés) por uno sencillo', () => {
    expect(textoDeFallo(new Aviso('No he podido leer ese vídeo.'), 'Otra vez')).toBe('No he podido leer ese vídeo.');
    expect(textoDeFallo(new ErrorJarvis('Jarvis no ha podido hacerlo.'), 'Otra vez')).toBe('Jarvis no ha podido hacerlo.');
    expect(textoDeFallo(new ErrorIA('No hay conexión.'), 'Otra vez')).toBe('No hay conexión.');
    expect(textoDeFallo(new TypeError('Failed to fetch'), 'Algo ha fallado.')).toBe('Algo ha fallado.');
    expect(textoDeFallo(new SyntaxError('Unexpected token < in JSON at position 0'), 'Algo ha fallado.')).toBe('Algo ha fallado.');
    expect(textoDeFallo('raro', 'Algo ha fallado.')).toBe('Algo ha fallado.');
  });

  it('un archivo que no es una copia lo dice en castellano, no con el error del lector', () => {
    let fallo: unknown;
    try { leerCopia('esto no es una copia'); } catch (e) { fallo = e; }
    expect(textoDeFallo(fallo, 'x')).toBe('Ese archivo no es una copia de Horns.');
  });
});
