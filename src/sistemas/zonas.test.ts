import { describe, expect, it } from 'vitest';
import { SISTEMAS } from './datos';
import { TOPE_PLAN, ZONAS, sumarAlPlan, zonaPorId } from './zonas';
import { todosLosSistemas } from './almacen';

describe('guía contra zona', () => {
  it('cubre las zonas y las defensas mixtas, sin repetir', () => {
    expect(ZONAS.map((z) => z.id)).toEqual(['2-3', '3-2', '1-3-1', '1-2-2', '2-1-2', 'match-up', 'caja-1', 'triangulo-2']);
  });
  it('todas las jugadas enlazadas existen: las de atacar son de ataque y la de defender, de defensa', () => {
    const libro = new Map([...SISTEMAS, ...todosLosSistemas()].map((s) => [s.id, s]));
    for (const z of ZONAS) {
      expect(z.jugadas.length, z.id).toBeGreaterThan(0);
      for (const j of z.jugadas) expect(libro.get(j)?.tipo, `${z.id}: ${j}`).toBe('ataque');
      if (z.defenderla) expect(libro.get(z.defenderla)?.tipo, `${z.id}: ${z.defenderla}`).toBe('defensa');
    }
  });
  it('todo se dibuja dentro de la pista y nadie se tapa', () => {
    for (const z of ZONAS) {
      for (const [x, y] of [...z.defensores, ...z.ataque, ...z.huecos.map((h) => h.en)]) {
        expect(x >= 7 && x <= 143 && y >= 7 && y <= 133, `${z.id} ${x},${y}`).toBe(true);
      }
      const todos = [...z.defensores, ...z.ataque];
      todos.forEach((a, i) => todos.slice(i + 1).forEach((b) => expect(Math.hypot(a[0] - b[0], a[1] - b[1]), `${z.id}: ${a} y ${b}`).toBeGreaterThanOrEqual(9)));
    }
  });
  it('lo que no tiene fuente va marcado por revisar', () => {
    for (const z of ZONAS) if (!z.fuentes.length) expect(z.revisar, z.id).toBeTruthy();
  });
  it('al plan se añade una vez y nunca se corta', () => {
    const z = zonaPorId('2-3')!;
    const uno = sumarAlPlan('Defensa individual.', z);
    expect(uno.estado).toBe('puesto');
    expect(uno.plan.startsWith('Defensa individual.\nSi nos hacen zona 2-3:')).toBe(true);
    expect(sumarAlPlan(uno.plan, z).estado).toBe('ya');
    const lleno = 'x'.repeat(TOPE_PLAN - 10);
    expect(sumarAlPlan(lleno, z)).toEqual({ plan: lleno, estado: 'no-cabe' });
    for (const x of ZONAS) expect(sumarAlPlan('', x).estado, x.id).toBe('puesto');
  });
});
