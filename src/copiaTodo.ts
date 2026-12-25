// Reunir todo lo de este dispositivo en una copia y volcar una copia aquí. Lo usan la pantalla Más y la carpeta compartida.
import { armarCopia, juntar, juntarPorId, leerCopia, unirTextos } from './copia';
import { guardarDiario, juntarDiario, leerDiario } from './diario/diario';
import { guardarReflexiones, juntarReflexiones, leerReflexiones } from './diario/reflexion';
import { guardarLista, leerLista, listasPropias } from './equipo/porEquipo';
import { guardarFavoritos, leerFavoritos } from './favoritos';
import { guardarEtiquetas, leerEtiquetas } from './habilidades/habilidades';
import { guardarFichas, juntarFichas, leerFichas } from './recursos/fichas';
import { guardarRecursos, juntarRecursos, leerRecursos } from './recursos/recursos';
import { guardarSesiones, juntarSesiones, leerSesiones } from './sesiones/sesiones';
import { guardarTodosMios, leerMios } from './sistemas/almacen';
import { guardarEspacios, leerEspacios } from './sistemas/espacios';
import { guardarSemana, leerSemana } from './sistemas/libro';
import { guardarTodosMisVideos, juntarVideos, todosMisVideos } from './sistemas/videos';
import { leerColores } from './temas';
import { guardarTemporadas, juntarTemporadas, leerTemporadas } from './temporada/temporada';

export type Copia = ReturnType<typeof leerCopia>;
const n = (c: number, uno: string, varios: string) => `${c} ${c === 1 ? uno : varios}`;

/** Todo lo de este dispositivo (sin salud ni claves) y una frase que lo resume. */
export function reunirCopia(): { texto: string; resumen: string } {
  const mios = leerMios();
  const sesiones = leerSesiones();
  const d = leerDiario();
  const texto = armarCopia(mios, leerColores(), d, leerTemporadas(), leerRecursos(), leerFichas(), false, leerEtiquetas(), leerReflexiones(), { sesiones, espacios: leerEspacios(), videos: todosMisVideos(), favoritos: leerFavoritos(), semana: leerSemana(), porEquipo: { favoritos: listasPropias('favoritos'), semana: listasPropias('semana') } });
  return { texto, resumen: `${n(d.equipos.length, 'equipo', 'equipos')}, ${n(d.jugadoras.length, 'jugador o jugadora', 'jugadores y jugadoras')}, ${n(sesiones.length, 'sesión', 'sesiones')}, ${n(mios.length, 'jugada', 'jugadas')} y tus colores` };
}

/** Vuelca una copia junto a lo que ya hay. Cada trozo se guarda por separado: si uno falla, se dice qué entró y qué no. */
export function volcarCopia(copia: Copia): { bien: boolean; aviso: string } {
  const pasos: [string, () => boolean][] = [
    ['las jugadas', () => { guardarTodosMios(juntar(leerMios(), copia.mios)); return true; }],
    ['la plantilla', () => !copia.diario || guardarDiario(juntarDiario(leerDiario(), copia.diario))],
    ['la temporada', () => !copia.temporadas || guardarTemporadas(juntarTemporadas(leerTemporadas(), copia.temporadas))],
    ['los recursos', () => !copia.recursos || guardarRecursos(juntarRecursos(leerRecursos(), copia.recursos))],
    ['las fichas', () => !copia.fichas || guardarFichas(juntarFichas(leerFichas(), copia.fichas))],
    ['las etiquetas', () => !copia.etiquetas || guardarEtiquetas({ ...leerEtiquetas(), ...copia.etiquetas })],
    ['el diario', () => !copia.reflexiones || guardarReflexiones(juntarReflexiones(leerReflexiones(), copia.reflexiones))],
    ['las sesiones', () => !copia.sesiones || guardarSesiones(juntarSesiones(leerSesiones(), copia.sesiones))],
    ['los espacios de la cancha', () => !copia.espacios || guardarEspacios(juntarPorId(leerEspacios(), copia.espacios))],
    ['los vídeos pegados', () => { if (copia.videos) guardarTodosMisVideos(juntarVideos(todosMisVideos(), copia.videos)); return true; }],
    ['los favoritos', () => !copia.favoritos || guardarFavoritos(unirTextos(leerFavoritos(), copia.favoritos))],
    ['el libro de la semana', () => !copia.semana || guardarSemana(unirTextos(leerSemana(), copia.semana))],
    ['lo de cada equipo', () => {
      for (const lista of ['favoritos', 'semana'] as const)
        for (const [id, valor] of Object.entries(copia.porEquipo?.[lista] ?? {})) guardarLista(lista, unirTextos(leerLista(lista, id), valor), id);
      return true;
    }],
  ];
  const hechos: string[] = [];
  for (const [nombre, paso] of pasos) {
    let bien = false;
    try { bien = paso(); } catch { /* cuenta como fallo */ }
    if (!bien) return { bien: false, aviso: `Se cargó a medias. No pude guardar ${nombre}: libera espacio y vuelve a cargar la copia.${hechos.length ? ` Sí entraron: ${hechos.join(', ')}.` : ''}` };
    hechos.push(nombre);
  }
  return { bien: true, aviso: `Copia cargada: ${n(copia.mios.length, 'jugada', 'jugadas')}${copia.diario ? `, ${n(copia.diario.equipos.length, 'equipo', 'equipos')} con ${copia.diario.jugadoras.length} jugadores y jugadoras` : ''}${copia.sesiones?.length ? `, ${n(copia.sesiones.length, 'sesión', 'sesiones')}` : ''}${copia.colores ? ' y los colores' : ''}.` };
}

/** Foto de lo guardado aquí, para poder deshacer una carga. */
export function fotoAlmacen(): { volver: () => void; igual: () => boolean } {
  const leer = () => Object.keys(localStorage).sort().map((k) => [k, localStorage.getItem(k)!] as const);
  const antes = leer();
  const volver = () => {
    localStorage.clear();
    for (const [k, v] of antes) localStorage.setItem(k, v);
  };
  return { volver, igual: () => JSON.stringify(leer()) === JSON.stringify(antes) };
}
