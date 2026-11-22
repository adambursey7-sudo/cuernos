import { describe, expect, it } from 'vitest';
import { todosLosSistemas } from '../almacen';
import { NIVELES, type Sistema } from '../tipos';
import { ENCICLOPEDIA, videosDeLaBiblioteca } from './index';
import { VIDEOS_BIBLIOTECA } from './videosBiblioteca';
import { escuelaDe, situacionDe } from './clasificar';
import { bote, corte, ESCUELAS, pase, paso, SITUACIONES } from './formato';
import { problemasDeAnimacion } from './validar';

const plano = (t: string) => t.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');

describe('enciclopedia: cada ficha se puede jugar', () => {
  it('posiciones dentro de la pista, balón siempre en manos de alguien o en el aire, nadie encima de otro', () => {
    for (const s of ENCICLOPEDIA) expect(problemasDeAnimacion(s), s.id).toEqual([]);
  });
  it('también las jugadas de antes de la enciclopedia y cada lectura con botón propio (Princeton…)', () => {
    for (const s of todosLosSistemas()) {
      expect(problemasDeAnimacion(s), s.id).toEqual([]);
      for (const l of s.lecturasPista ?? []) expect(problemasDeAnimacion({ ...s, pasos: l.pasos }), `${s.id} / ${l.nombre}`).toEqual([]);
    }
  });
  it('cada ficha tiene al menos tres pasos y todos mueven algo', () => {
    for (const s of ENCICLOPEDIA) {
      expect(s.pasos.length, s.id).toBeGreaterThanOrEqual(3);
      for (const p of s.pasos) {
        expect(p.movimientos.length, `${s.id}: ${p.texto}`).toBeGreaterThan(0);
        expect(p.texto.length, s.id).toBeGreaterThan(15);
      }
    }
  });
});

describe('enciclopedia: cada ficha viene completa', () => {
  it('trae todo lo que pide la ficha', () => {
    for (const s of ENCICLOPEDIA) {
      const m = s.id;
      expect(s.ingles.length, m).toBeGreaterThan(2);
      expect(ESCUELAS.some((e) => e.id === s.escuela), m).toBe(true);
      expect(SITUACIONES.some((e) => e.id === s.situacion), m).toBe(true);
      for (const t of [s.idea, s.objetivo, s.cuando, s.espacios, s.primeraLectura, s.segundaLectura, s.famosa]) expect(t?.length ?? 0, m).toBeGreaterThan(20);
      expect(s.respuestasDefensa.length, m).toBeGreaterThanOrEqual(3);
      expect(s.contras.length, m).toBeGreaterThanOrEqual(3);
      expect(s.variantes?.length ?? 0, m).toBeGreaterThanOrEqual(3);
      if (s.lecturasPista?.length) expect(s.lecturasPista[0].pasos, `${m}: la primera lectura es la jugada de la ficha`).toBe(s.pasos);
      expect(s.claves.length, m).toBeGreaterThanOrEqual(2);
      expect(s.errores.length, m).toBeGreaterThanOrEqual(2);
      expect(s.ejercicios.length, m).toBeGreaterThanOrEqual(2);
      expect(s.fuentes.length, m).toBeGreaterThanOrEqual(1);
      for (const f of s.fuentes) {
        expect(f.titulo.length, m).toBeGreaterThan(5);
        if (f.url) expect(f.url, m).toMatch(/^https:\/\//);
      }
      expect(NIVELES.some((n) => n.id === s.nivelMinimo), m).toBe(true);
      expect([1, 2, 3], m).toContain(s.dificultad);
      expect(s.revisar, m).toBe(true);
      expect(s.tipo === 'defensa', m).toBe(s.situacion === 'defensa');
    }
  });
  it('ids y nombres sin repetir en toda la Biblioteca, y el nombre en inglés lo encuentra el buscador', () => {
    const todos = todosLosSistemas();
    expect(new Set(todos.map((s) => s.id)).size).toBe(todos.length);
    const nombres = todos.map((s) => plano(s.nombre));
    expect(new Set(nombres).size).toBe(nombres.length);
    for (const s of ENCICLOPEDIA) {
      expect(todos.some((t) => t.id === s.id), s.id).toBe(true);
      expect(s.otrosNombres, s.id).toContain(s.ingles);
    }
  });
  it('los vídeos de ejemplo son de jugadas que existen, de YouTube o Vimeo, y el trozo tiene sentido', () => {
    const ids = new Set(todosLosSistemas().map((s) => s.id));
    for (const id of Object.keys(VIDEOS_BIBLIOTECA)) expect(ids.has(id), id).toBe(true);
    for (const s of todosLosSistemas()) for (const v of videosDeLaBiblioteca(s)) {
      expect(v.url, s.id).toMatch(/^https:\/\/(www\.youtube\.com\/watch\?v=|youtu\.be\/|vimeo\.com\/)/);
      expect(v.titulo.length, s.id).toBeGreaterThan(3);
      if (v.inicio !== undefined && v.fin !== undefined) expect(v.fin, s.id).toBeGreaterThan(v.inicio);
    }
  });
});

describe('filtros de escuela y situación', () => {
  it('toda la Biblioteca tiene escuela y situación, también las jugadas de antes', () => {
    for (const s of todosLosSistemas()) {
      expect(ESCUELAS.some((e) => e.id === escuelaDe(s)), s.id).toBe(true);
      expect(SITUACIONES.some((e) => e.id === situacionDe(s)), s.id).toBe(true);
    }
    const por = (id: string) => situacionDe(todosLosSistemas().find((s) => s.id === id)!);
    expect(por('bob-caja')).toBe('saque-fondo');
    expect(por('zona-2-3')).toBe('defensa');
    expect(por('ataque-zona-2-3')).toBe('contra-zona');
    expect(por('motion')).toBe('continuidad');
    expect(por('cuernos-flex')).toBe('set');
  });
  it('hay de todo: Europa y NBA, cada situación y cada nivel', () => {
    for (const e of ['europa', 'nba', 'ncaa', 'formacion']) expect(ENCICLOPEDIA.some((s) => s.escuela === e), e).toBe(true);
    for (const x of SITUACIONES) expect(todosLosSistemas().some((s) => situacionDe(s) === x.id), x.id).toBe(true);
  });
});

describe('las comprobaciones de la animación pillan los fallos', () => {
  const base: Sistema = {
    id: 'x', nombre: 'x', tipo: 'ataque', contra: '', nivelMinimo: 'cadete', idea: '', balon: '1', lecturas: {}, errores: [], ejercicios: [],
    inicio: { '1': [75, 100], '2': [20, 70], '3': [130, 70], '4': [40, 30], '5': [110, 30] },
    pasos: [],
  };
  const con = (...p: Sistema['pasos']) => problemasDeAnimacion({ ...base, pasos: p });
  it('una jugada bien hecha no da avisos', () => {
    expect(con(paso('1 pasa a 2 y corta', pase('1', '2'), corte('1', [70, 30])), paso('2 bota al centro', bote('2', [60, 80])))).toEqual([]);
  });
  it('pasa quien no tiene el balón, bota quien no lo tiene o anda con él sin botar', () => {
    expect(con(paso('2 pasa a 3', pase('2', '3'))).join()).toMatch(/lo tiene 1/);
    expect(con(paso('3 bota', bote('3', [120, 60]))).join()).toMatch(/bota 3 sin tener/);
    expect(con(paso('1 anda', corte('1', [70, 80]))).join()).toMatch(/sin botar/);
    expect(con(paso('dos pases', pase('1', '2'), pase('2', '3'))).join()).toMatch(/dos pases/);
  });
  it('fuera de la pista o uno encima de otro', () => {
    expect(con(paso('2 se va fuera', corte('2', [-5, 70]))).join()).toMatch(/sale de la pista/);
    expect(con(paso('2 se pega a 1', corte('2', [75, 101]))).join()).toMatch(/se montan/);
  });
});
