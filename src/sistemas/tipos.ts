// Coordenadas de media pista FIBA en decímetros: x de 0 a 150 (ancho), y de 0 a 140 (fondo → medio campo).
// La canasta está en (75, 12).
export type Punto = [number, number];
export type Jugador = '1' | '2' | '3' | '4' | '5';
export type Nivel = 'minibasket' | 'infantil' | 'cadete' | 'junior' | 'senior';

export type Familia = 'ataque' | 'parado' | 'final' | 'presion' | 'defensa';

export const FAMILIAS: { id: Familia; nombre: string }[] = [
  { id: 'ataque', nombre: 'Ataque' },
  { id: 'parado', nombre: 'Balón parado' },
  { id: 'final', nombre: 'Final de partido' },
  { id: 'presion', nombre: 'Salida de presión' },
  { id: 'defensa', nombre: 'Defensa' },
];

export type Movimiento =
  | { tipo: 'corte' | 'bote' | 'bloqueo'; jugador: Jugador; a: Punto; por?: Punto }
  | { tipo: 'pase'; de: Jugador; a: Jugador };

export interface Paso {
  texto: string;
  movimientos: Movimiento[];
  /** Algo de la ficha que Adam aún tiene que confirmar. */
  revisar?: boolean;
}

/** Una lectura de un sistema con su propia pista: se elige con un botón y la pizarra cambia a sus pasos. */
export interface LecturaPista {
  nombre: string;
  /** Una frase que resume qué se lee y qué se hace. */
  texto: string;
  pasos: Paso[];
  /** Esta lectura la describe una sola fuente: Adam debe confirmarla. */
  revisar?: boolean;
}

export interface Sistema {
  id: string;
  nombre: string;
  /** Otros nombres con los que se conoce (en inglés o en el argot de banquillo): también los busca el buscador. */
  otrosNombres?: string[];
  tipo: 'ataque' | 'defensa';
  contra: string;
  nivelMinimo: Nivel;
  idea: string;
  inicio: Record<Jugador, Punto>;
  balon: Jugador;
  pasos: Paso[];
  lecturas: Partial<Record<Nivel, string>>;
  errores: string[];
  ejercicios: string[];
  borrador?: boolean;
  /** Para agrupar en el libro de jugadas. */
  familia?: Familia;
  /** Creado por el entrenador en el editor (se guarda en su móvil). */
  propio?: boolean;
  /** Solo se dibujan estos jugadores (la pizarra de un ejercicio 2x0 o 3x3). Sin él, los cinco. */
  visibles?: Jugador[];
  /** El balón lo tiene alguien que no sale en el ejercicio: no se dibuja. */
  sinBalon?: boolean;
  /** Subgrupo dentro del libro («Saques», «Zonas», «Presiones»…); sirve para ordenar la lista. */
  grupo?: string;
  /** Ficha técnica ampliada (biblioteca de sistemas). */
  objetivo?: string;
  cuando?: string;
  variantes?: string[];
  /** 1 = fácil de enseñar, 2 = media, 3 = difícil. */
  dificultad?: Dificultad;
  /** Cómo se enseña por edad: qué se trabaja en cada nivel, de menos a más. */
  progresion?: Partial<Record<Nivel, string>>;
  /** Pendiente de que Adam lo valide; va siempre con su fuente. */
  revisar?: boolean;
  /** Lecturas con botón propio (la ficha de Princeton): cada una trae su pista. Los `pasos` del sistema son los de la primera. */
  lecturasPista?: LecturaPista[];
  /** «Cuándo no usarlo»: motivos para no elegir este sistema. */
  noUsar?: string[];
  /** Frase final: qué equipo puede usarlo. */
  cierre?: string;
  /** Contra qué defensas del rival rinde y cuáles le cuestan (alimenta el filtro). */
  defensas?: { bien: DefensaRival[]; mal: DefensaRival[] };
  /** Una frase: contra qué defensa sufre y por qué. */
  sufre?: string;
  /** De dónde sale la idea (escuela, entrenador o reglamento). Sin fuente no hay sistema. */
  fuente?: string;
}

/** Tipos de defensa del rival para el filtro «contra qué defensa». */
export type DefensaRival = 'individual' | 'zona' | 'presion';
export const DEFENSAS_RIVAL: { id: DefensaRival; nombre: string }[] = [
  { id: 'individual', nombre: 'Individual' },
  { id: 'zona', nombre: 'Zona' },
  { id: 'presion', nombre: 'Presión' },
];

export type Dificultad = 1 | 2 | 3;
export const DIFICULTADES: { id: Dificultad; nombre: string }[] = [
  { id: 1, nombre: 'Fácil' },
  { id: 2, nombre: 'Media' },
  { id: 3, nombre: 'Difícil' },
];

export const NIVELES: { id: Nivel; nombre: string }[] = [
  { id: 'minibasket', nombre: 'Minibasket' },
  { id: 'infantil', nombre: 'Infantil' },
  { id: 'cadete', nombre: 'Cadete' },
  { id: 'junior', nombre: 'Júnior' },
  { id: 'senior', nombre: 'Sénior' },
];
