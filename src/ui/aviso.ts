// Fallos que se enseñan al entrenador. Solo los mensajes escritos para él (en castellano llano) salen en pantalla;
// los del navegador («Failed to fetch», «Unexpected token…») se cambian por uno sencillo.

/** Error con un mensaje pensado para el entrenador: se enseña tal cual. */
export class Aviso extends Error {}

/** El texto que ve el entrenador: el del aviso, o `porDefecto` si el fallo viene de dentro (y en inglés). */
export const textoDeFallo = (e: unknown, porDefecto: string): string => (e instanceof Aviso && e.message ? e.message : porDefecto);
