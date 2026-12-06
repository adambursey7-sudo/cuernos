// Listas largas (cientos de jugadas propias o favoritas): lo que se pinta de golpe tiene un tope.
import { describe, expect, it } from 'vitest';
import { grupoAbierto } from './Sistemas';
import { MAX_MIAS_EN_HOY, ultimasMias } from './Inicio';
import { LOTE_FOLIOS, PRIMEROS_FOLIOS, siguienteLote } from '../imprimir/Libro';

describe('listas largas', () => {
  it('Hoy enseña solo las últimas jugadas propias, en su orden', () => {
    const mias = Array.from({ length: 400 }, (_, i) => i);
    expect(ultimasMias(mias)).toHaveLength(MAX_MIAS_EN_HOY);
    expect(ultimasMias(mias).at(-1)).toBe(399);
    expect(ultimasMias([1, 2, 3])).toEqual([1, 2, 3]);
  });

  it('un grupo largo de la Biblioteca está cerrado (y sin pintar) hasta que se abre, se busca o se filtra', () => {
    expect(grupoAbierto(80, false, false)).toBe(false);
    expect(grupoAbierto(80, false, true)).toBe(true);
    expect(grupoAbierto(80, true, false)).toBe(true);
    expect(grupoAbierto(3, false, false)).toBe(true);
  });

  it('Mi libro pinta unos pocos folios y el resto llega por tandas hasta el último', () => {
    let n = PRIMEROS_FOLIOS;
    let tandas = 0;
    while (n < 400) { n = siguienteLote(n, 400); tandas++; }
    expect(n).toBe(400);
    expect(tandas).toBe(Math.ceil((400 - PRIMEROS_FOLIOS) / LOTE_FOLIOS));
    expect(siguienteLote(5, 3)).toBe(3);
  });
});
