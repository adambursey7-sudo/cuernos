// Lo que se le cuenta a una IA sobre el equipo: solo dorsales, sin nombres ni salud. La pantalla lo enseña antes de enviarlo.
import { anonimizar } from '../bandeja/bandeja';
import type { TablaMinutos } from '../estadistica/minutosTemporada';
import { esNotaDeSalud } from '../diario/diario';
import { jugados } from '../estadistica/resumen';
import type { Evento, Temporada } from '../temporada/temporada';

export const PREGUNTAS = [
  '¿Cómo reparto mejor los minutos en el próximo partido?',
  '¿Qué debería entrenar esta semana según los últimos partidos?',
  'Prepárame un plan corto por si nos hacen zona.',
] as const;

export interface DatosEquipo {
  t: Temporada | undefined;
  tabla: TablaMinutos;
  plantilla: { id: string; nombre: string; numero: string; posicion: string }[];
  categoria?: string;
  proximo?: Evento;
}

/** Un texto libre sin las frases que hablan de salud: eso no sale nunca del dispositivo. */
export const sinFrasesDeSalud = (texto: string | undefined): string => ((texto ?? '').match(/[^.!?;\n]+[.!?;\n]*/g) ?? []).filter((f) => !esNotaDeSalud(f)).join('').trim();

export function hechosEquipo({ t, tabla, plantilla, categoria, proximo }: DatosEquipo): string {
  const dorsal = (id: string) => `#${plantilla.find((j) => j.id === id)?.numero || '?'}`;
  const lineas = [
    categoria && `Categoría: ${categoria}`,
    `Plantilla: ${plantilla.map((j) => `#${j.numero || '?'}${j.posicion ? ` ${j.posicion}` : ''}`).join(', ') || 'sin apuntar'}`,
    ...jugados(t).slice(-8).map(({ evento: e, a, c }) => `Partido ${e.fecha} contra ${e.titulo || 'sin rival'}: ${a}-${c}${e.bien?.length ? `. Funcionó: ${e.bien.join(', ')}` : ''}${e.mal?.length ? `. Falló: ${e.mal.join(', ')}` : ''}${sinFrasesDeSalud(e.balance) ? `. ${sinFrasesDeSalud(e.balance)}` : ''}`),
    ...tabla.filas.filter((f) => f.pct !== null).map((f) => `Minutos ${dorsal(f.id)}: ${f.total} en ${f.partidos} partidos, media ${f.media}, ${f.pct}% del tiempo posible`),
    proximo && `Próximo partido: ${proximo.fecha} contra ${proximo.titulo || 'sin rival'}, ${proximo.casa === false ? 'fuera' : 'en casa'}${sinFrasesDeSalud(proximo.plan) ? `. Plan actual: ${sinFrasesDeSalud(proximo.plan)}` : ''}`,
  ].filter(Boolean).join('\n');
  // Los textos libres (balance, plan) pueden llevar nombres: se cambian por el dorsal.
  return anonimizar(lineas, plantilla).texto;
}

export const promptEquipo = (hechos: string, pregunta: string) => `You are an experienced basketball assistant coach helping the head coach of a team.
Rules:
- Answer in Spanish (Spain), plain and practical, at most 250 words.
- Use only the facts below. If something is missing, say what is missing instead of inventing it.
- Players appear only as jersey numbers, like #7. Never guess names, injuries or personal details.
- If it is a youth team, development and fair playing time come before winning.

FACTS:
${hechos.trim().slice(0, 6000)}

QUESTION:
${pregunta.trim().slice(0, 600)}`;
