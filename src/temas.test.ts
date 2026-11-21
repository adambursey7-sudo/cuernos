import { describe, expect, it } from 'vitest';
import { contraste, FONDO_CLARO, PALETAS, paraClaro, principalTexto, textoSobre } from './temas';

describe('colores', () => {
  it('sobre fondos oscuros el texto es claro y sobre claros, oscuro', () => {
    expect(textoSobre('#1e2a44')).toBe('#fff8ee');
    expect(textoSobre('#f2d35b')).toBe('#141a26');
    expect(textoSobre('#ffffff')).toBe('#141a26');
  });

  it('Parqué es la primera paleta (la de inicio)', () => {
    expect(PALETAS[0].id).toBe('parque');
  });

  it('en claro, el color del equipo se oscurece hasta que el texto se lee (4,5) y el fondo es claro', () => {
    for (const p of PALETAS) {
      const c = paraClaro(p);
      expect(c.fondo).toBe(FONDO_CLARO);
      expect(contraste(c.principal, FONDO_CLARO)).toBeGreaterThanOrEqual(4.5);
      expect(c.pista).toBe(p.pista);
    }
  });

  it('un color que ya se lee no se toca', () => {
    expect(paraClaro({ principal: '#1e2a44', fondo: '#000000', pista: '#d9a066', jugadores: '#1e2a44' }).principal).toBe('#1e2a44');
  });

  it('el principal para textos pequeños se lee (4,5) sobre el fondo y sobre las tarjetas, en oscuro y en claro', () => {
    for (const p of PALETAS) for (const c of [p, paraClaro(p)]) {
      const t = principalTexto(c.principal, c.fondo);
      const texto = textoSobre(c.fondo);
      // La tarjeta es el fondo con un 9 % del color del texto (--superficie); la hoja de filtros usa el fondo.
      const n = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
      const tarjeta = '#' + n(c.fondo).map((v, i) => Math.round(v + (n(texto)[i] - v) * 0.09).toString(16).padStart(2, '0')).join('');
      expect(contraste(t, c.fondo)).toBeGreaterThanOrEqual(4.5);
      expect(contraste(t, tarjeta)).toBeGreaterThanOrEqual(4.5);
    }
  });

  it('si el principal ya se lee como texto, no cambia', () => {
    expect(principalTexto('#ffd166', '#141a26')).toBe('#ffd166');
  });

  it('el contraste del blanco con el negro es 21', () => {
    expect(Math.round(contraste('#ffffff', '#000000'))).toBe(21);
  });
});
