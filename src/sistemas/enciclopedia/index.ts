// Enciclopedia de jugadas de la Biblioteca: todas las fichas juntas. Para añadir una, escríbela en el archivo de su grupo
// (copia una que se parezca) y pasa `npm test`: comprueba los textos, las fuentes y que la animación se pueda jugar.
import type { Sistema } from '../tipos';
import { CONTINUIDADES } from './continuidades';
import { DEFENSAS } from './defensas';
import { ESPECIALES } from './especiales';
import { EUROPA } from './europa';
import type { Ampliacion, Clip, Entrada } from './formato';
import { HORNS } from './horns';
import { MAS } from './mas';
import { SETS_NBA } from './setsNba';
import { VIDEOS_BIBLIOTECA } from './videosBiblioteca';

export const ENCICLOPEDIA: Entrada[] = [...HORNS, ...SETS_NBA, ...CONTINUIDADES, ...EUROPA, ...ESPECIALES, ...DEFENSAS, ...MAS];

/** ¿Trae la ficha ampliada (nombre en inglés, lecturas, contras, fuentes…)? */
export const esEntrada = (s: Sistema): s is Sistema & Ampliacion => typeof (s as Partial<Ampliacion>).situacion === 'string';

/** Los vídeos de ejemplo de una jugada: los de su ficha y los de la lista de la Biblioteca (sin repetir). */
export function videosDeLaBiblioteca(s: Sistema): Clip[] {
  const todos = [...((s as Partial<Ampliacion>).videos ?? []), ...(VIDEOS_BIBLIOTECA[s.id] ?? [])];
  return todos.filter((c, i) => todos.findIndex((x) => x.url === c.url) === i);
}
