// Biblioteca (opción A de Adam, 30/10): ramas arriba, buscador siempre a la vista, favoritos y los filtros en una hoja.
// Cuatro ramas a la vista (Jugadas, Zonas, Ejercicios, Recursos); Mis ejercicios y Pedir a Claude son botones dentro de Ejercicios.
import { useDeferredValue, useState } from 'react';
import { Libro } from '../imprimir/Libro';
import { useHoja } from '../ui/useHoja';
import { formatos, todosLosEjercicios, type Filtro } from '../ejercicios/ejercicios';
import { alternarFavorito, jugadasFavoritas, leerFavoritos } from '../favoritos';
import type { Ejercicio as EjercicioIA } from '../recursos/guardarEjercicioIA';
import type { Cuestionario } from '../recursos/ia';
import type { Recurso } from '../recursos/recursos';
import { DEFENSAS_RIVAL, DIFICULTADES, FAMILIAS, NIVELES, type Dificultad } from '../sistemas/tipos';
import { ESCUELAS, SITUACIONES } from '../sistemas/enciclopedia/formato';
import { ContraZona } from './ContraZona';
import { Chips, Ejercicios } from './Ejercicios';
import { Sistemas, type FiltroJugadas } from './Sistemas';
import { VistasEjercicios, type Vista } from './VistasEjercicios';

export type Rama = 'jugadas' | 'zonas' | 'ejercicios' | 'recursos';

const RAMAS: { id: Rama; nombre: string }[] = [
  { id: 'jugadas', nombre: 'Jugadas' },
  { id: 'zonas', nombre: 'Zonas' },
  { id: 'ejercicios', nombre: 'Ejercicios' },
  { id: 'recursos', nombre: 'Recursos' },
];

const TIPOS = [
  { id: 'ataque' as const, nombre: 'Ataque' },
  { id: 'defensa' as const, nombre: 'Defensa' },
];

export function Biblioteca({ rama, cambiar, abrir, abrirEjercicio, crear, retocar, enlaceInicial }: {
  rama: Rama;
  cambiar: (r: Rama) => void;
  abrir: (id: string) => void;
  abrirEjercicio: (id: string) => void;
  crear: () => void;
  retocar: (e: EjercicioIA, c: Cuestionario, recurso?: Recurso) => void;
  enlaceInicial?: string;
}) {
  const [vista, setVista] = useState<Vista>(enlaceInicial || rama === 'recursos' ? 'recursos' : 'lista');
  // Al cambiar de rama la vista se coloca sola: Recursos enseña sus enlaces y Ejercicios, su lista.
  const elegirRama = (r: Rama) => { if (r === 'recursos') setVista('recursos'); else if (r === 'ejercicios' && vista === 'recursos') setVista('lista'); cambiar(r); };
  const [q, setQ] = useState('');
  // La lista sigue a la búsqueda sin frenar el teclado: con cientos de jugadas, cada letra ya no espera a repintar la lista.
  const qLista = useDeferredValue(q);
  const [soloFavoritos, setSoloFavoritos] = useState(false);
  const [hoja, setHoja] = useState(false);
  const [libro, setLibro] = useState(false);
  const refHoja = useHoja<HTMLDivElement>(hoja, () => setHoja(false));
  const [favoritos, setFavoritos] = useState(leerFavoritos);
  const [jugadas, setJugadas] = useState<FiltroJugadas>({});
  const [ejercicios, setEjercicios] = useState<Filtro>({});

  const activos = rama === 'jugadas' ? Object.values(jugadas).filter(Boolean).length : Object.values(ejercicios).filter(Boolean).length;
  const quitarFiltros = () => { setQ(''); setSoloFavoritos(false); setJugadas({}); setEjercicios({}); };
  const alternar = (id: string) => setFavoritos((l) => alternarFavorito(l, id));

  const todos = todosLosEjercicios();
  const sistemas = [...new Map(todos.map((e) => [e.sistema.id, e.sistema.nombre])).entries()].map(([id, nombre]) => ({ id, nombre }));

  const delLibro = jugadasFavoritas(favoritos);
  if (libro) return <Libro ids={delLibro} nivel={jugadas.nivel ?? 'cadete'} volver={() => setLibro(false)} />;
  return (
    <>
      <header className="cabecera-app">
        <div className="ramas" role="tablist" aria-label="Biblioteca">
          {RAMAS.map((r) => (
            <button key={r.id} role="tab" aria-selected={r.id === rama} className={r.id === rama ? 'on' : ''} onClick={() => elegirRama(r.id)}>
              {r.nombre}
            </button>
          ))}
        </div>
        {(rama === 'jugadas' || (rama === 'ejercicios' && vista === 'lista')) && <div className="busqueda">
          <input
            type="search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder={rama === 'jugadas' ? 'Buscar una jugada' : 'Buscar un ejercicio'}
            aria-label="Buscar"
            enterKeyHint="search"
          />
          <button className={soloFavoritos ? 'boton-filtro on' : 'boton-filtro'} aria-pressed={soloFavoritos} onClick={() => setSoloFavoritos(!soloFavoritos)}>
            Favoritos
          </button>
          {rama === 'jugadas' && soloFavoritos && delLibro.length > 0 && <button className="boton-filtro" onClick={() => setLibro(true)}>Mi libro</button>}
          <button className={activos ? 'boton-filtro on' : 'boton-filtro'} aria-haspopup="dialog" onClick={() => setHoja(true)}>
            Filtros{activos ? ` · ${activos}` : ''}
          </button>
        </div>}
      </header>

      {rama === 'zonas' ? <ContraZona abrir={abrir} /> : rama === 'jugadas' ? (
        <Sistemas abrir={abrir} crear={crear} q={qLista} soloFavoritos={soloFavoritos} filtro={jugadas} favoritos={favoritos} alternarFavorito={alternar} quitarFiltros={quitarFiltros} />
      ) : (
        <VistasEjercicios rama={rama} cambiarRama={cambiar} vista={vista} cambiar={setVista} enlaceInicial={enlaceInicial} retocar={retocar} lista={
          <Ejercicios abrir={abrirEjercicio} q={qLista} soloFavoritos={soloFavoritos} filtro={ejercicios} favoritos={favoritos} alternarFavorito={alternar} quitarFiltros={quitarFiltros} />
        } />
      )}

      {hoja && (
        <div className="velo" onClick={() => setHoja(false)}>
          <div ref={refHoja} className="hoja" role="dialog" aria-modal="true" aria-label="Filtros" onClick={(e) => e.stopPropagation()}>
            <div className="hoja-cabeza">
              <h2 className="sub">Filtros</h2>
              <button className="ver-todas" onClick={() => { setJugadas({}); setEjercicios({}); }}>Quitar todos</button>
            </div>
            {rama === 'jugadas' ? (
              <>
                <Chips etiqueta="Tipo" todos="Ataque y defensa" opciones={TIPOS} valor={jugadas.tipo} cambiar={(tipo) => setJugadas({ ...jugadas, tipo })} />
                <Chips etiqueta="Escuela" todos="Todas" opciones={ESCUELAS} valor={jugadas.escuela} cambiar={(escuela) => setJugadas({ ...jugadas, escuela })} />
                <Chips etiqueta="Situación" todos="Todas" opciones={SITUACIONES} valor={jugadas.situacion} cambiar={(situacion) => setJugadas({ ...jugadas, situacion })} />
                <Chips etiqueta="Libro de jugadas" todos="Todas" opciones={FAMILIAS} valor={jugadas.familia} cambiar={(familia) => setJugadas({ ...jugadas, familia })} />
                <Chips etiqueta="Esta semana" todos="Todas" opciones={[{ id: 'si' as const, nombre: 'Solo las de esta semana' }]} valor={jugadas.semana ? 'si' : undefined} cambiar={(v) => setJugadas({ ...jugadas, semana: v === 'si' })} />
                <Chips etiqueta="Nivel del equipo" todos="Cualquier nivel" opciones={NIVELES} valor={jugadas.nivel} cambiar={(nivel) => setJugadas({ ...jugadas, nivel })} />
                <Chips etiqueta="Contra qué defensa" todos="Cualquiera" opciones={DEFENSAS_RIVAL} valor={jugadas.defensa} cambiar={(defensa) => setJugadas({ ...jugadas, defensa })} />
                <Chips etiqueta="Dificultad" todos="Cualquiera" opciones={DIFICULTADES.map((d) => ({ id: String(d.id), nombre: d.nombre }))} valor={jugadas.dificultad ? String(jugadas.dificultad) : undefined} cambiar={(d) => setJugadas({ ...jugadas, dificultad: d ? (Number(d) as Dificultad) : undefined })} />
              </>
            ) : (
              <>
                <Chips etiqueta="Formato" todos="Todos" opciones={formatos(todos).map((x) => ({ id: x, nombre: x }))} valor={ejercicios.formato} cambiar={(formato) => setEjercicios({ ...ejercicios, formato })} />
                <Chips etiqueta="Sistema" todos="Todos los sistemas" opciones={sistemas} valor={ejercicios.sistema} cambiar={(sistema) => setEjercicios({ ...ejercicios, sistema })} />
                <Chips etiqueta="Nivel del equipo" todos="Cualquier nivel" opciones={NIVELES} valor={ejercicios.nivel} cambiar={(nivel) => setEjercicios({ ...ejercicios, nivel })} />
              </>
            )}
            <button className="accion-sig" onClick={() => setHoja(false)}>Ver resultados</button>
          </div>
        </div>
      )}
    </>
  );
}
