// Escuela y situación de cualquier jugada, para los filtros de la Biblioteca. Las fichas de la enciclopedia las traen
// escritas; a las de antes (y a las del entrenador) se les deduce de su familia y su nombre.
import type { Sistema } from '../tipos';
import type { Ampliacion, Escuela, Situacion } from './formato';

const CONTINUIDADES = new Set(['motion', 'flex', 'princeton', 'cuatro-fuera-uno-dentro']);

export function situacionDe(s: Sistema): Situacion {
  const a = s as Sistema & Partial<Ampliacion>;
  if (a.situacion) return a.situacion;
  if (s.tipo === 'defensa' || s.familia === 'defensa') return 'defensa';
  if (s.familia === 'presion') return 'contra-presion';
  if (s.familia === 'parado') return s.id.startsWith('bob') ? 'saque-fondo' : 'saque-banda';
  if (s.familia === 'final') return s.id.startsWith('ato') ? 'ato' : 'ultimo-tiro';
  if (s.id.includes('zona') || (/zona/i.test(s.contra) && !/individual/i.test(s.contra))) return 'contra-zona';
  if (s.id.includes('contraataque')) return 'transicion';
  if (CONTINUIDADES.has(s.id)) return 'continuidad';
  return 'set';
}

export const escuelaDe = (s: Sistema): Escuela => (s as Sistema & Partial<Ampliacion>).escuela ?? 'universal';
