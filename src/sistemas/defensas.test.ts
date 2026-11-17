import { describe, expect, it } from 'vitest';
import { todosLosSistemas } from './almacen';
import { defensasBuenas, rindeContra } from './defensas';

describe('filtro «contra qué defensa»', () => {
  it('lee la ficha o el texto de contra', () => {
    const l = todosLosSistemas();
    expect(rindeContra(l.find((s) => s.id === 'ataque-zona-1-3-1')!, 'zona')).toBe(true);
    expect(rindeContra(l.find((s) => s.id === 'ataque-zona-2-3')!, 'zona')).toBe(true);
    expect(rindeContra(l.find((s) => s.id === 'salida-presion')!, 'presion')).toBe(true);
    expect(rindeContra(l.find((s) => s.id === 'bloqueo-cortina')!, 'zona')).toBe(false);
  });
  it('las defensas no salen en ningún filtro y cada filtro tiene jugadas', () => {
    const l = todosLosSistemas();
    expect(l.filter((s) => s.tipo === 'defensa').every((s) => defensasBuenas(s).length === 0)).toBe(true);
    for (const d of ['individual', 'zona', 'presion'] as const) expect(l.some((s) => rindeContra(s, d)), d).toBe(true);
  });
});
