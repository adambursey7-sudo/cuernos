// «Contra qué defensa»: filtro de la biblioteca. Usa `defensas` de la ficha y, si no la trae, lo deduce del texto de `contra`.
import type { DefensaRival, Sistema } from './tipos';

const plano = (t: string) => t.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');

/** Defensas contra las que rinde bien la jugada (vacío en las defensas: no aplica). */
export function defensasBuenas(s: Sistema): DefensaRival[] {
  if (s.defensas) return s.defensas.bien;
  if (s.tipo === 'defensa') return [];
  const c = plano(s.contra);
  const lista: DefensaRival[] = [];
  if (c.includes('zona')) lista.push('zona');
  if (c.includes('presion') || c.includes('press')) lista.push('presion');
  if (c.includes('individual') || c.includes('cambios') || c.includes('niega')) lista.push('individual');
  return lista;
}

export const rindeContra = (s: Sistema, d: DefensaRival) => defensasBuenas(s).includes(d);
