// Minutos de toda la temporada: una fila por jugadora y una columna por partido. Si el partido se llevó en directo, los minutos
// salen del reloj; si no, se escriben a mano (Evento.minutos). Solo ids: los nombres los pone la pantalla.
import type { Evento, Temporada } from '../temporada/temporada';
import { quintetoInicial } from './avanzada';

/** Con reloj en directo mandan sus segundos; si no, lo escrito a mano. */
export const conReloj = (e: Pick<Evento, 'vivo'>): boolean => Object.keys(e.vivo?.min ?? {}).length > 0;
export const segundosDe = (e: Pick<Evento, 'vivo' | 'minutos'>, id: string): number => (conReloj(e) ? e.vivo!.min[id] ?? 0 : (e.minutos?.[id] ?? 0) * 60);
const tieneMinutos = (e: Evento) => conReloj(e) || Object.keys(e.minutos ?? {}).length > 0;

export interface PartidoMinutos {
  evento: Evento;
  reloj: boolean;
  /** Minutos apuntados entre todas y los que tocan (5 en pista por lo que dura el partido). */
  suma: number;
  tocan: number;
}

export interface FilaMinutos {
  id: string;
  /** Minutos en cada partido; null si ese partido no tiene minutos apuntados o no estaba convocada. */
  celdas: (number | null)[];
  total: number;
  partidos: number;
  titular: number;
  media: number;
  /** Parte del tiempo de los partidos a los que fue convocada, de 0 a 100. */
  pct: number | null;
  /** Juega menos de la mitad que la media del equipo. */
  poco: boolean;
}

export interface TablaMinutos {
  partidos: PartidoMinutos[];
  filas: FilaMinutos[];
}

/** `duracion`: minutos de un partido entero con las reglas del equipo (para los que no se llevaron en directo). */
export function tablaMinutos(t: Pick<Temporada, 'eventos'> | undefined, ids: string[], hoy: string, duracion: number): TablaMinutos {
  const eventos = (t?.eventos ?? []).filter((e) => e.tipo === 'partido' && (e.fecha <= hoy || !!e.resultado))
    .sort((a, b) => (b.fecha + b.hora).localeCompare(a.fecha + a.hora)); // el más reciente, primero
  const partidos = eventos.map((evento): PartidoMinutos => {
    const reloj = conReloj(evento);
    const todas = Object.keys(reloj ? evento.vivo!.min : evento.minutos ?? {});
    const seg = todas.reduce((n, id) => n + segundosDe(evento, id), 0);
    return { evento, reloj, suma: Math.round(seg / 60), tocan: reloj ? Math.round(seg / 60) : duracion * 5 };
  });
  const filas = ids.map((id): FilaMinutos => {
    let seg = 0, posibles = 0, jugados = 0, titular = 0;
    const celdas = partidos.map(({ evento: e, tocan }) => {
      if (!tieneMinutos(e)) return null;
      const s = segundosDe(e, id);
      if (!s && e.convocados && !e.convocados.includes(id)) return null;
      seg += s;
      posibles += tocan / 5;
      if (s > 0) jugados++;
      const cinco = e.quinteto?.length ? e.quinteto : reloj5(e);
      if (cinco.includes(id)) titular++;
      return Math.round(s / 60);
    });
    const total = Math.round(seg / 60);
    return { id, celdas, total, partidos: jugados, titular, media: jugados ? Math.round((seg / 60 / jugados) * 10) / 10 : 0, pct: posibles ? Math.round((seg / 60 / posibles) * 100) : null, poco: false };
  });
  const con = filas.filter((f) => f.pct !== null);
  const medio = con.length ? con.reduce((n, f) => n + f.pct!, 0) / con.length : 0;
  return { partidos, filas: filas.map((f) => ({ ...f, poco: f.pct !== null && f.pct < medio / 2 })) };
}

const reloj5 = (e: Evento): string[] => (e.vivo && conReloj(e) ? quintetoInicial(e.vivo) : []);

/** Escribe a mano los minutos de una jugadora; vacío los borra. No toca un partido llevado con el reloj. */
export function ponerMinutos(e: Evento, id: string, min: number | null): Evento {
  if (conReloj(e)) return e;
  const { minutos: antes, ...resto } = e;
  const m = { ...antes };
  if (min === null) delete m[id];
  else m[id] = Math.min(80, Math.max(0, Math.trunc(min)));
  return Object.keys(m).length ? { ...resto, minutos: m } : resto;
}

/** Solo minutos válidos (al cargar la temporada o una copia). */
export function limpiarMinutos(x: unknown): Record<string, number> | undefined {
  if (!x || typeof x !== 'object' || Array.isArray(x)) return undefined;
  const m = Object.fromEntries(Object.entries(x as Record<string, unknown>).filter(([id, n]) => id && id.length < 80 && Number.isInteger(n) && (n as number) >= 0 && (n as number) <= 80).slice(0, 40)) as Record<string, number>;
  return Object.keys(m).length ? m : undefined;
}
