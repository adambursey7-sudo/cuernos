import { useState } from 'react';
import { cerrarSesion, usuarioActual } from '../Acceso';
import { introActiva, ponerIntroActiva } from '../Intro';
import { EspaciosCancha } from './EspaciosCancha';
import { Pista } from '../pizarra/Pista';
import { guardarDiario, juntarDiario, leerDiario } from '../diario/diario';
import { anotarCopia } from '../copiaFecha';
import { armarCopia, juntar, juntarPorId, leerCopia, unirTextos } from '../copia';
import { guardarFavoritos, leerFavoritos } from '../favoritos';
import { guardarLista, leerLista, listasPropias } from '../equipo/porEquipo';
import { guardarSesiones, juntarSesiones, leerSesiones } from '../sesiones/sesiones';
import { guardarSemana, leerSemana } from '../sistemas/libro';
import { guardarReflexiones, juntarReflexiones, leerReflexiones } from '../diario/reflexion';
import { guardarEtiquetas, leerEtiquetas } from '../habilidades/habilidades';
import { guardarFichas, juntarFichas, leerFichas } from '../recursos/fichas';
import { guardarRecursos, juntarRecursos, leerRecursos } from '../recursos/recursos';
import { guardarTemporadas, juntarTemporadas, leerTemporadas } from '../temporada/temporada';
import { guardarTodosMios, leerMios } from '../sistemas/almacen';
import { guardarEspacios, leerEspacios } from '../sistemas/espacios';
import { guardarTodosMisVideos, juntarVideos, todosMisVideos } from '../sistemas/videos';
import { SISTEMAS } from '../sistemas/datos';
import { aplicarLectura, ESCALAS, leerLectura, NOMBRES_LETRA, type Letra } from '../preferencias';
import { aplicarColores, ASPECTOS, guardarAspecto, leerAspecto, leerColores, NOMBRES_COLOR, PALETAS, type Colores } from '../temas';
import { textoDeFallo } from '../ui/aviso';

const CAMPOS = Object.keys(NOMBRES_COLOR) as (keyof Colores)[];
const igual = (a: Colores, b: Colores) => CAMPOS.every((k) => a[k].toLowerCase() === b[k].toLowerCase());

export function Ajustes({ abrirBandeja, abrirConexiones }: { abrirBandeja: () => void; abrirConexiones: () => void }) {
  const [c, setC] = useState(leerColores);
  const [aspecto, setAspecto] = useState(leerAspecto);
  const [aviso, setAviso] = useState('');
  const [intro, setIntro] = useState(introActiva);
  const [verEspacios, setVerEspacios] = useState(false);
  const [lectura, setLectura] = useState(leerLectura);
  const leer = (n: typeof lectura) => { setLectura(n); aplicarLectura(n); };
  const poner = (n: Colores) => {
    setC(n);
    aplicarColores(n);
  };

  const descargar = async () => {
    const mios = leerMios();
    const nombre = `horns-copia-${new Date().toISOString().slice(0, 10)}.json`;
    const sesiones = leerSesiones();
    const archivo = new File([armarCopia(mios, c, leerDiario(), leerTemporadas(), leerRecursos(), leerFichas(), false, leerEtiquetas(), leerReflexiones(), { sesiones, espacios: leerEspacios(), videos: todosMisVideos(), favoritos: leerFavoritos(), semana: leerSemana(), porEquipo: { favoritos: listasPropias('favoritos'), semana: listasPropias('semana') } })], nombre, { type: 'application/json' });
    const njug = leerDiario().jugadoras.length;
    const nequ = leerDiario().equipos.length;
    const resumen = `${nequ} ${nequ === 1 ? 'equipo' : 'equipos'}, ${njug} ${njug === 1 ? 'jugador o jugadora' : 'jugadores y jugadoras'}, ${sesiones.length} ${sesiones.length === 1 ? 'sesión' : 'sesiones'}, ${mios.length} ${mios.length === 1 ? 'jugada' : 'jugadas'} y tus colores`;
    // En el móvil se abre el menú de compartir (Drive, Archivos, AirDrop…); si no hay, se descarga.
    if (navigator.canShare?.({ files: [archivo] })) {
      try {
        await navigator.share({ files: [archivo], title: 'Copia de Horns' });
        anotarCopia();
        setAviso(`Copia guardada: ${resumen}.`);
      } catch { /* cerró el menú sin guardar: no se anota */ }
      return;
    }
    const enlace = document.createElement('a');
    enlace.href = URL.createObjectURL(archivo);
    enlace.download = nombre;
    enlace.click();
    // Safari empieza la descarga más tarde: si se suelta el archivo enseguida, la copia sale vacía.
    setTimeout(() => URL.revokeObjectURL(enlace.href), 60_000);
    anotarCopia();
    setAviso(`Copia descargada: ${resumen}.`);
  };

  const cargar = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const archivo = e.target.files?.[0];
    e.target.value = '';
    if (!archivo) return;
    let copia: ReturnType<typeof leerCopia>;
    try {
      copia = leerCopia(await archivo.text());
    } catch (err) {
      setAviso(textoDeFallo(err, 'No se ha podido cargar la copia. Comprueba que es el archivo de copia de Horns.'));
      return;
    }
    if (copia.colores) poner(copia.colores);
    // Cada trozo se guarda por separado: si uno falla, se dice qué entró y qué no.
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
      if (!bien) {
        setAviso(`Se cargó a medias. No pude guardar ${nombre}: libera espacio en el móvil y vuelve a cargar la copia.${hechos.length ? ` Sí entraron: ${hechos.join(', ')}.` : ''}`);
        return;
      }
      hechos.push(nombre);
    }
    const equiposCopia = copia.diario?.equipos.length ?? 0;
    setAviso(`Copia cargada: ${copia.mios.length} ${copia.mios.length === 1 ? 'jugada' : 'jugadas'}${copia.diario ? `, ${equiposCopia} ${equiposCopia === 1 ? 'equipo' : 'equipos'} con ${copia.diario.jugadoras.length} jugadores y jugadoras` : ''}${copia.sesiones?.length ? `, ${copia.sesiones.length} ${copia.sesiones.length === 1 ? 'sesión' : 'sesiones'}` : ''}${copia.colores ? ' y los colores' : ''}.`);
  };

  if (verEspacios)
    return (
      <section className="pantalla">
        <div className="cabecera">
          <button className="atras" onClick={() => { setVerEspacios(false); window.scrollTo(0, 0); }} aria-label="Volver a Más">‹</button>
          <h1 className="titulo">Espacios de la cancha</h1>
        </div>
        <EspaciosCancha />
      </section>
    );

  return (
    <section className="pantalla">
      <h1 className="titulo">Más</h1>
      <div className="lista-mas">
        <button className="fila-mas" onClick={abrirBandeja}><b>Bandeja de entrada</b><span className="meta">Pegar datos de un partido</span></button>
        <button className="fila-mas" onClick={abrirConexiones}><b>Conexiones y exportar</b><span className="meta">IA, familias y copias</span></button>
      </div>
      <h2 className="sub">Entrada</h2>
      <label className="campo-diario casilla">
        <input type="checkbox" checked={intro} onChange={(ev) => { setIntro(ev.target.checked); ponerIntroActiva(ev.target.checked); }} /> <span>Vídeo de entrada al abrir la app (una vez al día)</span>
      </label>
      <h2 className="sub">Lectura</h2>
      <div className="letras" role="group" aria-label="Tamaño de letra">
        {(Object.keys(ESCALAS) as Letra[]).map((l) => (
          <button key={l} className={l === lectura.letra ? 'on' : ''} aria-pressed={l === lectura.letra} onClick={() => leer({ ...lectura, letra: l })} style={{ fontSize: `${ESCALAS[l]}rem` }}>
            {NOMBRES_LETRA[l]}
          </button>
        ))}
      </div>
      <label className="campo-diario casilla">
        <input type="checkbox" checked={lectura.quieto} onChange={(ev) => leer({ ...lectura, quieto: ev.target.checked })} /> <span>Reducir movimiento (sin animaciones)</span>
      </label>
      <h2 className="sub">Aspecto</h2>
      <div className="letras" role="group" aria-label="Aspecto de la app">
        {ASPECTOS.map(([id, nombre]) => (
          <button key={id} className={id === aspecto ? 'on' : ''} aria-pressed={id === aspecto} onClick={() => { guardarAspecto(id); setAspecto(id); aplicarColores(leerColores(), false); }}>
            {nombre}
          </button>
        ))}
      </div>
      <h2 className="sub">Colores</h2>
      <div className="muestra">
        <Pista sistema={SISTEMAS[0]} t={2} />
      </div>
      <h2 className="sub">Paletas</h2>
      <div className="paletas">
        {PALETAS.map((p) => (
          <button key={p.id} className={igual(p, c) ? 'paleta on' : 'paleta'} onClick={() => poner({ ...p })}>
            <span className="franjas">
              {[p.pista, p.principal, p.jugadores, p.fondo].map((x, i) => <span key={i} style={{ background: x }} />)}
            </span>
            {p.nombre}
          </button>
        ))}
      </div>
      <h2 className="sub">Cambiar un color</h2>
      <div className="colores">
        {CAMPOS.map((k) => (
          <label key={k} className="color">
            <input id={'color-' + k} type="color" value={c[k]} onChange={(e) => poner({ ...c, [k]: e.target.value })} />
            {NOMBRES_COLOR[k]}
          </label>
        ))}
      </div>
      <button className="restaurar" onClick={() => poner({ ...PALETAS[0] })} disabled={igual(PALETAS[0], c)}>
        Volver a Parqué
      </button>

      <h2 className="sub">Espacios de la cancha</h2>
      <p className="meta">Los 9 sitios donde juegan tus jugadoras. Claude los usa al dibujar tus ejercicios.</p>
      <button className="secundario ancho" onClick={() => { setVerEspacios(true); window.scrollTo(0, 0); }}>Ver y cambiar los espacios ›</button>

      <h2 className="sub">Copia de seguridad</h2>
      <p className="vacio">Tus jugadas y tu plantilla solo están en este móvil. La copia incluye los nombres de las jugadoras: guárdala donde no la vea nadie más. Guarda una copia (en Drive, Archivos…) para pasarlas a otro móvil o por si se borra Safari.</p>
      <p className="meta">Las lesiones y los datos de salud no van nunca en la copia: se quedan solo en este móvil.</p>
      <div className="copia">
        <button onClick={() => void descargar()}>Guardar copia</button>
        <label className="cargar">
          Cargar copia
          <input id="cargar-copia" type="file" accept="application/json,.json" onChange={cargar} />
        </label>
      </div>
      {aviso && <p className="aviso-copia" role="status">{aviso}</p>}

      <h2 className="sub">Sesión</h2>
      <p className="vacio">Entraste como {usuarioActual() ?? 'Adam'}.</p>
      <button className="restaurar" onClick={cerrarSesion}>Cerrar sesión</button>
    </section>
  );
}
