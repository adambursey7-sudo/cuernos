import { memo, useCallback, useRef, useState } from 'react';
import { Pista } from '../pizarra/Pista';
import { JugadaVideo } from './JugadaVideo';
import { coincide } from '../favoritos';
import { todosLosSistemas } from '../sistemas/almacen';
import { rindeContra } from '../sistemas/defensas';
import { escuelaDe, situacionDe } from '../sistemas/enciclopedia/clasificar';
import type { Escuela, Situacion } from '../sistemas/enciclopedia/formato';
import { alternarSemana, leerSemana } from '../sistemas/libro';
import { type DefensaRival, type Dificultad, type Familia, type Nivel, type Sistema, FAMILIAS, NIVELES } from '../sistemas/tipos';

const nombreNivel = (id: string) => NIVELES.find((n) => n.id === id)?.nombre ?? id;
const orden = (n: Nivel) => NIVELES.findIndex((x) => x.id === n);

export interface FiltroJugadas {
  nivel?: Nivel;
  tipo?: 'ataque' | 'defensa';
  familia?: Familia;
  semana?: boolean;
  dificultad?: Dificultad;
  /** Contra qué defensa del rival rinde la jugada. */
  defensa?: DefensaRival;
  /** Europa, NBA, universidad, cantera o de todas partes. */
  escuela?: Escuela;
  /** Jugada cantada, continuidad, saque, final, contra zona… */
  situacion?: Situacion;
}

/** Grupo del libro en el que sale una jugada: su familia, o ataque/defensa si no tiene. */
export const grupoDe = (s: Sistema) => FAMILIAS.find((f) => f.id === (s.familia ?? s.tipo))?.nombre ?? 'Otras';

/** Agrupa conservando el orden del libro (FAMILIAS) y, dentro, el de la lista. */
export function agrupar(lista: Sistema[]): { nombre: string; jugadas: Sistema[] }[] {
  const por = new Map<string, Sistema[]>();
  for (const f of FAMILIAS) por.set(f.nombre, []);
  for (const s of lista) {
    const g = grupoDe(s);
    por.set(g, [...(por.get(g) ?? []), s]);
  }
  return [...por.entries()].filter(([, l]) => l.length > 0).map(([nombre, jugadas]) => ({ nombre, jugadas }));
}

export function Estrella({ puesta, alternar, nombre }: { puesta: boolean; alternar: () => void; nombre: string }) {
  return (
    <button className={puesta ? 'estrella on' : 'estrella'} aria-pressed={puesta} aria-label={`Favorito: ${nombre}`} onClick={alternar}>
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m12 3.6 2.6 5.4 5.9.8-4.3 4.1 1 5.9L12 17l-5.2 2.8 1-5.9L3.5 9.8l5.9-.8z" /></svg>
    </button>
  );
}

/** Aviso cuando la búsqueda o los filtros no dejan nada: dice qué pasa y ofrece quitarlos. */
export function SinResultados({ favoritos, que, quitarFiltros }: { favoritos: boolean; que: string; quitarFiltros: () => void }) {
  return (
    <div className="siguiente vacio-card">
      <b className="titulo-sig">{favoritos ? `Aún no tienes ${que}s favorit${que === "jugada" ? "as" : "os"}` : `No sale ning${que === "jugada" ? "una" : "ún"} ${que}`}</b>
      <span className="meta">{favoritos ? 'Toca la estrella para tenerlos aquí a mano.' : 'Prueba con otra palabra o quita los filtros.'}</span>
      <button className="accion-sig suave" onClick={quitarFiltros}>Quitar filtros</button>
    </div>
  );
}

/** Un grupo se ve abierto si tiene pocas jugadas, si hay búsqueda o filtros, o si el entrenador lo abrió. Cerrado, no se pinta. */
export const grupoAbierto = (cuantas: number, filtrando: boolean, abiertoAMano: boolean) => filtrando || cuantas <= 4 || abiertoAMano;

const TarjetaSistema = memo(function TarjetaSistema({ s, favorito, semana, abrir, alternarFavorito, alternarSemana }: {
  s: Sistema;
  favorito: boolean;
  semana: boolean;
  abrir: (id: string) => void;
  alternarFavorito: (id: string) => void;
  alternarSemana: (id: string) => void;
}) {
  return (
    <li className="con-estrella">
      <button className="tarjeta" onClick={() => abrir(s.id)}>
        <span className="mini">
          <Pista sistema={s} t={0} />
        </span>
        <span className="datos">
          <span className="nombre">{s.nombre}</span>
          <span className="meta">
            Desde {nombreNivel(s.nivelMinimo).toLowerCase()} · {s.pasos.length} {s.pasos.length === 1 ? 'paso' : 'pasos'}
          </span>
          {s.propio && <span className="mia">Mía</span>}
          {semana && <span className="mia">Esta semana</span>}
          {(s.borrador || s.revisar) && <span className="aviso">Borrador por revisar</span>}
        </span>
      </button>
      <Estrella puesta={favorito} alternar={() => alternarFavorito(s.id)} nombre={s.nombre} />
      <button className={semana ? 'boton-filtro on' : 'boton-filtro'} aria-pressed={semana} aria-label={`Esta semana: ${s.nombre}`} onClick={() => alternarSemana(s.id)}>Semana</button>
    </li>
  );
});

export function Sistemas({ abrir, crear, q, soloFavoritos, filtro, favoritos, alternarFavorito, quitarFiltros }: {
  abrir: (id: string) => void;
  crear: () => void;
  q: string;
  soloFavoritos: boolean;
  filtro: FiltroJugadas;
  favoritos: string[];
  alternarFavorito: (id: string) => void;
  quitarFiltros: () => void;
}) {
  const [semana, setSemana] = useState(leerSemana);
  const [video, setVideo] = useState(false);
  const [version, setVersion] = useState(0);
  const abierto = !!(q || soloFavoritos || Object.values(filtro).some(Boolean));
  const favs = new Set(favoritos);
  const lista = todosLosSistemas().filter(
    (s) =>
      coincide(q, s.nombre, ...(s.otrosNombres ?? []), s.idea, s.contra) &&
      (!soloFavoritos || favs.has(`j:${s.id}`)) &&
      (!filtro.tipo || s.tipo === filtro.tipo) &&
      (!filtro.familia || s.familia === filtro.familia) &&
      (!filtro.semana || semana.includes(s.id)) &&
      (!filtro.defensa || rindeContra(s, filtro.defensa)) &&
      (!filtro.dificultad || s.dificultad === filtro.dificultad) &&
      (!filtro.escuela || escuelaDe(s) === filtro.escuela) &&
      (!filtro.situacion || situacionDe(s) === filtro.situacion) &&
      (!filtro.nivel || orden(s.nivelMinimo) <= orden(filtro.nivel)),
  );
  // Con cientos de jugadas, solo se pintan los grupos abiertos, y cada tarjeta se repinta solo si cambia lo suyo.
  const [abiertos, setAbiertos] = useState<ReadonlySet<string>>(() => new Set());
  const enSemana = new Set(semana);
  const ultimo = useRef({ abrir, alternarFavorito });
  ultimo.current = { abrir, alternarFavorito };
  const alAbrir = useCallback((id: string) => ultimo.current.abrir(id), []);
  const alFavorito = useCallback((id: string) => ultimo.current.alternarFavorito(`j:${id}`), []);
  const alSemana = useCallback((id: string) => setSemana((l) => alternarSemana(l, id)), []);
  if (video) return <JugadaVideo volver={() => setVideo(false)} guardada={() => setVersion(version + 1)} />;
  return (
    <section className="pantalla" data-v={version}>
      <div className="titulo-fila">
        <h1 className="titulo titulo-lista">Jugadas <span className="cuenta" aria-live="polite">{lista.length}</span></h1>
        <div className="acciones-titulo">
          <button className="chip" onClick={() => setVideo(true)}>▶ Desde vídeo</button>
          <button className="nueva" onClick={crear}>+ Nueva</button>
        </div>
      </div>
      {lista.length === 0 ? (
        <SinResultados favoritos={soloFavoritos && !q} que="jugada" quitarFiltros={quitarFiltros} />
      ) : (
        agrupar(lista).map((g) => {
          const abiertoYa = grupoAbierto(g.jugadas.length, abierto, abiertos.has(g.nombre));
          return (
            <details
              key={g.nombre}
              className="grupo-jugadas"
              open={abiertoYa}
              onToggle={(e) => {
                // Los que abre o cierra la app sola (búsqueda, filtros, grupos cortos) no cuentan como abiertos a mano.
                if (grupoAbierto(g.jugadas.length, abierto, false)) return;
                const si = e.currentTarget.open;
                setAbiertos((a) => (a.has(g.nombre) === si ? a : si ? new Set(a).add(g.nombre) : new Set([...a].filter((n) => n !== g.nombre))));
              }}
            >
              <summary><b>{g.nombre}</b> <span className="meta">{g.jugadas.length}</span></summary>
              {abiertoYa && (
                <ul className="lista">
                  {g.jugadas.map((s) => (
                    <TarjetaSistema key={s.id} s={s} favorito={favs.has(`j:${s.id}`)} semana={enSemana.has(s.id)} abrir={alAbrir} alternarFavorito={alFavorito} alternarSemana={alSemana} />
                  ))}
                </ul>
              )}
            </details>
          );
        })
      )}
    </section>
  );
}
