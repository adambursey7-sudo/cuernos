import { describe, expect, it } from 'vitest';
import { juntarTemporadas, limpiarTemporada, nuevaTemporada, nuevoEvento, type Evento } from '../temporada/temporada';
import { nuevoVivo } from '../partido/vivo';
import { csvMinutos } from '../exportar/exportar';
import { partidosDe } from './progreso';
import { limpiarMinutos, ponerMinutos, tablaMinutos } from './minutosTemporada';

const ids = ['a', 'b', 'c', 'd', 'e', 'f'];
const partido = (fecha: string, x: Partial<Evento> = {}): Evento => ({ ...nuevoEvento(fecha, 'partido'), id: fecha, titulo: 'Ejemplo CB', ...x });
const reloj = () => ({ ...nuevoVivo(ids.slice(0, 5)), min: { a: 1200, b: 1200, c: 1200, d: 1200, e: 600, f: 600 } });

describe('minutos de la temporada', () => {
  it('junta los del reloj y los escritos a mano, y deja fuera los partidos por jugar', () => {
    const t = { eventos: [partido('2026-12-12', { minutos: { a: 10, f: 40 } }), partido('2026-12-05', { vivo: reloj() }), partido('2027-01-10')] };
    const r = tablaMinutos(t, ids, '2026-12-25', 40);
    expect(r.partidos.map((p) => [p.evento.id, p.reloj, p.suma, p.tocan])).toEqual([['2026-12-12', false, 50, 200], ['2026-12-05', true, 100, 100]]);
    const a = r.filas[0];
    expect(a.celdas).toEqual([10, 20]);
    expect([a.total, a.partidos, a.media, a.titular]).toEqual([30, 2, 15, 1]);
    // 30 de los 20 + 40 minutos que duraron los dos partidos.
    expect(a.pct).toBe(50);
    expect(r.filas[1].celdas).toEqual([0, 20]);
  });
  it('no cuenta en contra un partido sin minutos ni uno al que no fue convocada', () => {
    const t = { eventos: [partido('2026-12-01'), partido('2026-12-05', { minutos: { a: 40 }, convocados: ['a', 'b'] })] };
    const r = tablaMinutos(t, ids, '2026-12-25', 40);
    expect(r.filas[0].celdas).toEqual([40, null]);
    expect(r.filas[1].celdas).toEqual([0, null]);
    expect(r.filas[2].celdas).toEqual([null, null]);
    expect(r.filas[2].pct).toBeNull();
    expect(r.filas[1].poco).toBe(true);
    expect(r.filas[2].poco).toBe(false);
  });
  it('escribir a mano no toca un partido con reloj, y borrar deja el evento limpio', () => {
    const v = partido('2026-12-05', { vivo: reloj() });
    expect(ponerMinutos(v, 'a', 3)).toBe(v);
    const e = ponerMinutos(partido('2026-12-06'), 'a', 99);
    expect(e.minutos).toEqual({ a: 80 });
    expect('minutos' in ponerMinutos(e, 'a', null)).toBe(false);
  });
  it('se guardan con la temporada y lo estropeado se descarta', () => {
    const t = { ...nuevaTemporada('eq', '2026-09-01', '2027-06-30'), eventos: [partido('2026-12-05', { minutos: { a: 12, b: -4, c: 1.5, d: 'x' as unknown as number } })] };
    expect(limpiarTemporada(JSON.parse(JSON.stringify(t)))!.eventos[0].minutos).toEqual({ a: 12 });
    expect(limpiarMinutos([1, 2])).toBeUndefined();
    expect(limpiarMinutos(null)).toBeUndefined();
  });
  it('salen también en las cifras de cada una y en la hoja de cálculo, solo con dorsal', () => {
    const t = { eventos: [partido('2026-12-05', { minutos: { a: 12 }, resultado: { a: 50, c: 40 } })] };
    expect(partidosDe(t, 'a')[0].min).toBe(12);
    const r = tablaMinutos(t, ['a'], '2026-12-25', 40);
    expect(csvMinutos(r.partidos, r.filas, { a: '7' }).split('\r\n')[1]).toBe('7;12;12;30;1;0;12');
  });
  it('traer la copia del móvil no borra los minutos ni el plan escritos en el ordenador', () => {
    const base = nuevaTemporada('eq', '2026-09-01', '2027-06-30');
    const aqui = { ...base, eventos: [partido('2026-12-05', { minutos: { a: 12, b: 8 }, plan: 'Zona' })] };
    const movil = { ...base, eventos: [partido('2026-12-05', { minutos: { a: 15 }, resultado: { a: 50, c: 40 } })] };
    expect(juntarTemporadas([aqui], [movil])[0].eventos).toEqual([expect.objectContaining({ minutos: { a: 15, b: 8 }, plan: 'Zona', resultado: { a: 50, c: 40 } })]);
  });
});
