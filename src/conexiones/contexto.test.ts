import { describe, expect, it } from 'vitest';
import { tablaMinutos } from '../estadistica/minutosTemporada';
import { nuevaTemporada, nuevoEvento } from '../temporada/temporada';
import { anonimizar } from '../bandeja/bandeja';
import { hechosEquipo, promptEquipo } from './contexto';

describe('lo que se le cuenta a la IA', () => {
  const plantilla = [{ id: 'a', nombre: 'Alfa Uno', numero: '7', posicion: 'Base' }, { id: 'b', nombre: 'Beta Dos', numero: '10', posicion: '' }];
  const t = { ...nuevaTemporada('eq', '2026-09-01', '2027-06-30'), eventos: [{ ...nuevoEvento('2026-12-05', 'partido'), titulo: 'Ejemplo CB', resultado: { a: 50, c: 40 }, minutos: { a: 30 }, mal: ['Rebote'], balance: 'Alfa Uno muy bien, Beta cansada' }] };
  const proximo = { ...nuevoEvento('2027-01-10', 'partido'), titulo: 'Ejemplo B', plan: 'Que Beta Dos suba el balón' };
  it('lleva resultados y minutos por dorsal, y ningún nombre ni en los textos libres', () => {
    const h = hechosEquipo({ t, tabla: tablaMinutos(t, ['a', 'b'], '2026-12-25', 40), plantilla, categoria: 'Cadete', proximo });
    expect(h).not.toMatch(/Alfa|Beta/);
    expect(h).toContain('Minutos #7: 30 en 1 partidos');
    expect(h).toContain('Falló: Rebote');
    expect(h).toContain('Próximo partido: 2027-01-10');
    expect(promptEquipo(h, '¿Qué entreno?')).toContain('¿Qué entreno?');
  });
  it('una lesión escrita en el balance o en el plan no sale, y el resto de la frase táctica sí', () => {
    const e = { ...t.eventos[0], balance: 'Buen rebote. Alfa jugó con esguince de tobillo. Faltó tiro.' };
    const h = hechosEquipo({ t: { ...t, eventos: [e] }, tabla: tablaMinutos(t, ['a'], '2026-12-25', 40), plantilla, proximo: { ...proximo, plan: 'Presionar arriba. Beta tiene molestias.' } });
    expect(h).toContain('Buen rebote. Faltó tiro.');
    expect(h).toContain('Presionar arriba.');
    expect(h).not.toMatch(/esguince|molestias/);
  });
  it('los nombres se cambian aunque se escriban sin tildes', () => {
    const js = [{ nombre: 'Ejémplo Únó', numero: '4' }];
    expect(anonimizar('Ejemplo Uno y ejemplo, EJÉMPLO; ejemplos', js)).toEqual({ texto: '#4 y #4, #4; ejemplos', cambios: 3 });
  });
  it('sin datos no se rompe', () => {
    expect(hechosEquipo({ t: undefined, tabla: tablaMinutos(undefined, [], '2026-12-25', 40), plantilla: [] })).toBe('Plantilla: sin apuntar');
  });
});
