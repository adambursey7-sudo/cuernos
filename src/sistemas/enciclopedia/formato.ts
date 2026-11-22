// Formato de la enciclopedia de jugadas: una ficha por jugada o sistema, escrita con unas pocas funciones cortas para que
// añadir una nueva sea copiar una ficha, cambiar los textos y mover los puntos. La IA no inventa jugadas: cada ficha parte
// de un concepto conocido, explica con palabras propias, cita sus fuentes y queda «por revisar» hasta que Adam la valide.
//
// Pista: media pista FIBA en decímetros, x de 0 a 150 (de banda a banda), y de 0 (línea de fondo) a 140 (medio campo).
// Canasta (75, 12) · codos (51, 58) y (99, 58) · zona de x 50,5 a 99,5 · arco de 6,75 m (arriba en y ≈ 80) ·
// esquinas (8, 10) y (142, 10) · alas (20, 70) y (130, 70) · arriba (75, 100) · postes bajos (56, 22) y (94, 22).
import type { DefensaRival, Dificultad, Jugador, Movimiento, Nivel, Paso, Punto, Sistema } from '../tipos';

/** De qué escuela o liga sale la jugada (para el filtro «Europa / NBA…»). */
export type Escuela = 'europa' | 'nba' | 'ncaa' | 'formacion' | 'universal';
export const ESCUELAS: { id: Escuela; nombre: string }[] = [
  { id: 'europa', nombre: 'Europa' },
  { id: 'nba', nombre: 'NBA' },
  { id: 'ncaa', nombre: 'Universidad (EE. UU.)' },
  { id: 'formacion', nombre: 'Formación y cantera' },
  { id: 'universal', nombre: 'De todas partes' },
];

/** En qué momento del partido se usa (para el filtro «Situación»). */
export type Situacion =
  | 'set' | 'continuidad' | 'transicion' | 'saque-fondo' | 'saque-banda' | 'ato' | 'ultimo-tiro'
  | 'contra-zona' | 'contra-presion' | 'defensa' | 'reglas';
export const SITUACIONES: { id: Situacion; nombre: string }[] = [
  { id: 'set', nombre: 'Jugada cantada' },
  { id: 'continuidad', nombre: 'Sistema o continuidad' },
  { id: 'transicion', nombre: 'Contraataque' },
  { id: 'saque-fondo', nombre: 'Saque de fondo' },
  { id: 'saque-banda', nombre: 'Saque de banda' },
  { id: 'ato', nombre: 'Tras tiempo muerto' },
  { id: 'ultimo-tiro', nombre: 'Último tiro' },
  { id: 'contra-zona', nombre: 'Contra zona' },
  { id: 'contra-presion', nombre: 'Contra presión' },
  { id: 'defensa', nombre: 'Defensa' },
  { id: 'reglas', nombre: 'Reglas FIBA y NBA' },
];

export interface Fuente {
  /** Libro, clínica, web o canal, dicho de forma que se pueda encontrar. */
  titulo: string;
  url?: string;
}

/** Un trozo de vídeo de internet (YouTube o Vimeo) que enseña la jugada. Los segundos son del vídeo original. */
export interface Clip {
  url: string;
  titulo: string;
  /** Canal o autor (liga, equipo o canal de entrenadores). */
  canal?: string;
  inicio?: number;
  fin?: number;
}

/** Lo que cada ficha de la enciclopedia trae además de lo de cualquier jugada. */
export interface Ampliacion {
  /** Nombre en inglés (también lo encuentra el buscador). */
  ingles: string;
  escuela: Escuela;
  situacion: Situacion;
  /** Puestos de salida y espacios: dónde está cada uno y por qué. */
  espacios: string;
  primeraLectura: string;
  segundaLectura: string;
  /** Qué hace la defensa para pararla. */
  respuestasDefensa: string[];
  /** Y qué hace el ataque cuando la defensa responde así (contras). */
  contras: string[];
  /** Puntos clave para enseñarla. */
  claves: string[];
  /** Quién la hizo famosa (equipo, entrenador, jugador). */
  famosa: string;
  fuentes: Fuente[];
  videos?: Clip[];
}

export type Entrada = Sistema & Ampliacion;

// ---------- Ayudas para escribir los pasos ----------
export const corte = (jugador: Jugador, a: Punto, por?: Punto): Movimiento => ({ tipo: 'corte', jugador, a, ...(por ? { por } : {}) });
export const bote = (jugador: Jugador, a: Punto, por?: Punto): Movimiento => ({ tipo: 'bote', jugador, a, ...(por ? { por } : {}) });
export const bloqueo = (jugador: Jugador, a: Punto, por?: Punto): Movimiento => ({ tipo: 'bloqueo', jugador, a, ...(por ? { por } : {}) });
export const pase = (de: Jugador, a: Jugador): Movimiento => ({ tipo: 'pase', de, a });
export const paso = (texto: string, ...movimientos: Movimiento[]): Paso => ({ texto, movimientos });

/** Lo que se escribe a mano en cada ficha; lo demás (tipo, familia, fuente en texto…) lo pone `entrada`. */
export interface Borrador extends Ampliacion {
  id: string;
  nombre: string;
  otrosNombres?: string[];
  grupo: string;
  /** Contra qué defensa del rival se usa (en las defensas: contra qué ataque). */
  contra: string;
  nivelMinimo: Nivel;
  dificultad: Dificultad;
  /** Para qué sirve, en dos o tres frases. */
  idea: string;
  objetivo: string;
  cuando: string;
  inicio: Record<Jugador, Punto>;
  /** Quién tiene el balón al empezar (en las defensas no se dibuja). */
  balon?: Jugador;
  pasos: Paso[];
  variantes: string[];
  errores: string[];
  ejercicios: string[];
  progresion?: Partial<Record<Nivel, string>>;
  lecturas?: Partial<Record<Nivel, string>>;
  defensas?: { bien: DefensaRival[]; mal: DefensaRival[] };
  noUsar?: string[];
  /** Lecturas animadas con botón propio en la pizarra; la primera usa los mismos pasos que la ficha. */
  lecturasPista?: Sistema['lecturasPista'];
  /** Frase final: qué equipo puede usarla. */
  cierre?: string;
}

const FAMILIA: Record<Situacion, NonNullable<Sistema['familia']>> = {
  set: 'ataque', continuidad: 'ataque', transicion: 'ataque', 'contra-zona': 'ataque', reglas: 'ataque',
  'saque-fondo': 'parado', 'saque-banda': 'parado', ato: 'final', 'ultimo-tiro': 'final',
  'contra-presion': 'presion', defensa: 'defensa',
};

/** Convierte lo escrito a mano en una jugada que la pizarra, el buscador y los filtros ya saben usar. */
export function entrada(b: Borrador): Entrada {
  const defensa = b.situacion === 'defensa';
  return {
    ...b,
    otrosNombres: [b.ingles, ...(b.otrosNombres ?? [])],
    tipo: defensa ? 'defensa' : 'ataque',
    familia: FAMILIA[b.situacion],
    balon: b.balon ?? '1',
    sinBalon: defensa || undefined,
    lecturas: b.lecturas ?? { [b.nivelMinimo]: `${b.primeraLectura} ${b.segundaLectura}` },
    revisar: true,
    fuente: b.fuentes.map((f) => f.titulo).join(' · '),
  };
}
