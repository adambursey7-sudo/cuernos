// Un sistema en la pizarra: número de paso enorme, pista, explicación y botones grandes para usarlo en la banda.
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { HojaCompartir } from '../compartir/HojaCompartir';
import { numerosActivos } from '../diario/puestos';
import { Pista } from '../pizarra/Pista';
import { SelectorNumeros } from '../pizarra/SelectorNumeros';
import { useJugada } from '../pizarra/useJugada';
import { borrarMio } from '../sistemas/almacen';
import { DEFENSAS_RIVAL, DIFICULTADES, NIVELES, type Nivel, type Sistema as SistemaDatos } from '../sistemas/tipos';
import { Ficha } from '../imprimir/Ficha';
import { AnadirASesion } from './AnadirASesion';
import { fichaParaSesion } from '../recursos/fichaDeJugada';
import type { Ficha as FichaDatos } from '../recursos/fichas';
import { Tarjetas } from '../imprimir/Tarjetas';
import { guardarUltima } from '../ultima';
import { Presentacion } from './Presentacion';
import { VideosJugada } from './VideosJugada';
import { videosDeLaBiblioteca } from '../sistemas/enciclopedia';
import { ESCUELAS, SITUACIONES, type Ampliacion } from '../sistemas/enciclopedia/formato';

const CLAVE_DEFENSA = 'cuernos.defensa';
/** Lo que hay que mover el dedo en horizontal (px) para que cuente como deslizar y no como toque. */
const DESLIZAR = 40;

function leerDefensa(): boolean {
  try {
    return localStorage.getItem(CLAVE_DEFENSA) !== 'no';
  } catch {
    return true;
  }
}

function guardarDefensa(si: boolean) {
  try {
    localStorage.setItem(CLAVE_DEFENSA, si ? 'si' : 'no');
  } catch {
    /* sin almacenamiento: vale solo hasta cerrar */
  }
}

/** Sistemas con varias lecturas (Princeton): un botón por lectura y la pista cambia a sus pasos. */
export function Sistema(props: { s: SistemaDatos; pasoInicial?: number; volver: () => void; editar: (base: SistemaDatos) => void; abrirEjercicio?: (id: string) => void }) {
  const lecturas = props.s.lecturasPista;
  const [lectura, setLectura] = useState(0);
  if (!lecturas || lecturas.length === 0) return <SistemaPantalla {...props} />;
  const actual = lecturas[Math.min(lectura, lecturas.length - 1)];
  const botones = (
    <>
      <div className="niveles lecturas" role="tablist" aria-label="Lectura del sistema">
        {lecturas.map((l, i) => (
          <button key={l.nombre} role="tab" aria-selected={l === actual} className={l === actual ? 'chip on' : 'chip'} onClick={() => setLectura(i)}>
            {l.nombre}
          </button>
        ))}
      </div>
      <p className="lectura-frase">
        {actual.texto}
        {actual.revisar && <span className="aviso"> Por revisar</span>}
      </p>
    </>
  );
  // La llave reinicia el paso al cambiar de lectura; los pasos de la lectura sustituyen a los del sistema.
  return <SistemaPantalla key={actual.nombre} {...props} s={{ ...props.s, pasos: actual.pasos }} botones={botones} />;
}

function SistemaPantalla({ s, pasoInicial = 0, volver, editar, botones, abrirEjercicio }: { s: SistemaDatos; pasoInicial?: number; volver: () => void; editar: (base: SistemaDatos) => void; botones?: ReactNode; abrirEjercicio?: (id: string) => void }) {
  const [borrando, setBorrando] = useState(false);
  const a = s as SistemaDatos & Partial<Ampliacion>;
  const total = s.pasos.length;
  const niveles = NIVELES.slice(NIVELES.findIndex((n) => n.id === s.nivelMinimo));
  const [nivel, setNivel] = useState<Nivel>(niveles.some((n) => n.id === 'cadete') ? 'cadete' : niveles[0].id);
  const jugada = useJugada(total, pasoInicial);
  const { paso, t } = jugada;
  useEffect(() => guardarUltima({ id: s.id, paso }), [s.id, paso]);
  const [conDefensa, setConDefensa] = useState(leerDefensa);
  const [presentando, setPresentando] = useState(false);
  const [imprimiendo, setImprimiendo] = useState(false);
  const [tarjetas, setTarjetas] = useState(false);
  const inicioDedo = useRef<number | null>(null);
  const [, setVersion] = useState(0);
  const cambiarDefensa = () => {
    setConDefensa(!conDefensa);
    guardarDefensa(!conDefensa);
  };
  const lectura = s.lecturas[nivel];
  // GIF de la jugada: null = nada; número = creándose (0 a 1); Blob = listo para enviar.
  const [gif, setGif] = useState<number | { blob: Blob; url: string } | null>(null);
  const [compartiendo, setCompartiendo] = useState(false);
  const [falloGif, setFalloGif] = useState(false);
  const hacerGif = async () => {
    setGif(0);
    setFalloGif(false);
    try {
      const { crearGif } = await import('../pizarra/gif');
      const blob = await crearGif(s, conDefensa, setGif);
      setGif({ blob, url: URL.createObjectURL(blob) });
    } catch {
      setGif(null);
      setFalloGif(true);
    }
  };
  const cerrarGif = () => {
    if (gif && typeof gif === 'object') URL.revokeObjectURL(gif.url);
    setGif(null);
  };

  if (imprimiendo) return <Ficha s={s} nivel={nivel} volver={() => setImprimiendo(false)} />;
  if (tarjetas) return <Tarjetas inicial={s} volver={() => setTarjetas(false)} />;
  if (presentando)
    return <Presentacion sistema={s} jugada={jugada} conDefensa={conDefensa} cambiarDefensa={cambiarDefensa} cerrar={() => setPresentando(false)} />;

  return (
    <section className="pantalla sistema">
      <div className="sistema-juego">
      <div className="cabecera">
        <button className="atras" onClick={volver} aria-label="Volver">‹</button>
        <h1 className="nombre-sistema">{s.nombre}</h1>
      </div>
      {(a.ingles || a.escuela || a.situacion) && (
        <p className="meta subtitulo-sistema">
          {[a.ingles && `En inglés: ${a.ingles}`, ESCUELAS.find((e) => e.id === a.escuela)?.nombre, SITUACIONES.find((e) => e.id === a.situacion)?.nombre].filter(Boolean).join(' · ')}
        </p>
      )}
      <div className="niveles" role="tablist" aria-label="Nivel del equipo">
        {niveles.map((n) => (
          <button key={n.id} role="tab" aria-selected={n.id === nivel} className={n.id === nivel ? 'chip on' : 'chip'} onClick={() => setNivel(n.id)}>
            {n.nombre}
          </button>
        ))}
      </div>

      {botones}
      <div className="marcador-fila">
        <div className="marcador" aria-live="polite">
          <span className="numero">{paso + 1}</span>
          <span className="de">/ {total}</span>
        </div>
        <div className="extras">
          <button className="chip" onClick={() => jugada.cambiarVelocidad()} aria-label={`${String(jugada.velocidad).replace('.', ',')}× de velocidad: cambiar`}>
            {String(jugada.velocidad).replace('.', ',')}×
          </button>
          <SelectorNumeros cambio={() => setVersion((v) => v + 1)} />
          <button className={conDefensa ? 'chip defensa on' : 'chip defensa'} aria-pressed={conDefensa} onClick={cambiarDefensa} aria-label="Enseñar u ocultar la defensa">
            ✕
          </button>
          <button className="chip" onClick={() => setCompartiendo(true)} disabled={gif !== null}>↗ Compartir</button>
          <button className="chip" onClick={() => setPresentando(true)} aria-label="Presentar en pantalla completa">⛶</button>
        </div>
      </div>
      <div
        className="pizarra"
        onPointerDown={(e) => (inicioDedo.current = e.clientX)}
        onPointerUp={(e) => {
          if (inicioDedo.current === null) return;
          const dx = e.clientX - inicioDedo.current;
          inicioDedo.current = null;
          if (dx < -DESLIZAR) jugada.siguiente();
          else if (dx > DESLIZAR) jugada.anterior();
        }}
      >
        <Pista sistema={s} t={t} conDefensa={conDefensa} />
      </div>
      {compartiendo && (
        <HojaCompartir s={s} conDefensa={conDefensa} paso={paso} cerrar={() => setCompartiendo(false)} hacerGif={() => { setCompartiendo(false); hacerGif(); }} />
      )}
      {falloGif && <p className="aviso" role="alert">No se ha podido crear el GIF. Inténtalo otra vez.</p>}
      {gif !== null && (
        <div className="vista-gif" role="status">
          {typeof gif === 'number' ? (
            <>
              <span>Creando el GIF…</span>
              <progress value={gif} max={1} />
            </>
          ) : (
            <>
              <img src={gif.url} alt={`GIF de ${s.nombre}`} />
              <div className="fila-chips">
                <button className="chip on" onClick={async () => (await import('../pizarra/gif')).compartirGif(gif.blob, s.nombre)}>Enviar o guardar</button>
                <button className="chip" onClick={cerrarGif}>Cerrar</button>
              </div>
            </>
          )}
        </div>
      )}
      <p className="explica">
        {s.pasos[paso].texto}
        {s.pasos[paso].revisar && <span className="aviso"> Por revisar</span>}
      </p>
      {numerosActivos() && (
        <p className="meta" aria-label="Qué dorsal hace cada puesto">
          La explicación usa los puestos: {Object.entries(numerosActivos()!).map(([p, n]) => `${p} = ${n}`).join(' · ')}
        </p>
      )}
      <div className="mandos">
        <button onClick={() => jugada.anterior()} disabled={t <= 1}>Atrás</button>
        <button onClick={() => (jugada.jugando ? jugada.parar() : jugada.aMedias ? jugada.seguir() : jugada.todo())} aria-label={jugada.jugando ? 'Pausa' : jugada.aMedias ? 'Seguir la jugada' : 'Ver la jugada entera'}>
          {jugada.jugando ? '❚❚ Pausa' : jugada.aMedias ? '▶ Seguir' : '▶ Jugada'}
        </button>
        <button className="principal" onClick={() => jugada.siguiente()} disabled={t >= total}>Siguiente</button>
      </div>

      </div>

      <div className="sistema-ficha">
      {s.noUsar && s.noUsar.length > 0 && (
        <div className="no-usar">
          <h2>Cuándo no usarlo</h2>
          <ul>{s.noUsar.map((e) => <li key={e}>{e}</li>)}</ul>
        </div>
      )}
      {s.cierre && <p className="cierre-sistema">{s.cierre}</p>}

      <div className="ficha">
        <h2>Para qué sirve</h2>
        <p>{s.idea}</p>
        {a.espacios && (<><h2>Puestos y espacios</h2><p>{a.espacios}</p></>)}
        {a.primeraLectura && (<><h2>Primera lectura</h2><p>{a.primeraLectura}</p></>)}
        {a.segundaLectura && (<><h2>Segunda lectura</h2><p>{a.segundaLectura}</p></>)}
        {a.respuestasDefensa && a.respuestasDefensa.length > 0 && (<><h2>{s.tipo === 'defensa' ? 'Cómo la atacan' : 'Cómo la para la defensa'}</h2><ul>{a.respuestasDefensa.map((e) => <li key={e}>{e}</li>)}</ul></>)}
        {a.contras && a.contras.length > 0 && (<><h2>{s.tipo === 'defensa' ? 'Y qué hace la defensa entonces' : 'Y qué hace el ataque entonces'}</h2><ul>{a.contras.map((e) => <li key={e}>{e}</li>)}</ul></>)}
        <h2>Lectura en {NIVELES.find((n) => n.id === nivel)!.nombre.toLowerCase()}</h2>
        <p>{lectura ?? 'Esta ficha aún no tiene lectura para este nivel.'}</p>
        {s.objetivo && (<><h2>Objetivo</h2><p>{s.objetivo}</p></>)}
        {s.cuando && (<><h2>Cuándo usarlo</h2><p>{s.cuando}</p></>)}
        {s.progresion?.[nivel] && (<><h2>Cómo se enseña en {NIVELES.find((n) => n.id === nivel)!.nombre.toLowerCase()}</h2><p>{s.progresion[nivel]}</p></>)}
        {a.claves && a.claves.length > 0 && (<><h2>Claves para enseñarla</h2><ul>{a.claves.map((e) => <li key={e}>{e}</li>)}</ul></>)}
        <h2>Errores típicos</h2>
        <ul>{s.errores.map((e) => <li key={e}>{e}</li>)}</ul>
        {s.variantes && s.variantes.length > 0 && (<><h2>Variantes</h2><ul>{s.variantes.map((e) => <li key={e}>{e}</li>)}</ul></>)}
        {(s.defensas || s.sufre) && (
          <>
            <h2>Contra qué defensa</h2>
            {s.defensas && s.defensas.bien.length > 0 && <p>Funciona contra: {s.defensas.bien.map((d) => DEFENSAS_RIVAL.find((x) => x.id === d)?.nombre.toLowerCase()).join(', ')}.</p>}
            {s.sufre && <p>Sufre: {s.sufre}</p>}
          </>
        )}
        <h2>Ejercicios para trabajarlo</h2>
        <ul>
          {s.ejercicios.map((e, i) => (
            <li key={e}>{abrirEjercicio ? <button className="enlace" onClick={() => abrirEjercicio(`${s.id}~${i}`)}>{e}</button> : e}</li>
          ))}
        </ul>
        <p className="pie">{s.tipo === 'defensa' ? `Se usa contra ${s.contra}.` : `Contra defensa ${s.contra}.`}{s.dificultad ? ` Dificultad: ${DIFICULTADES.find((d) => d.id === s.dificultad)?.nombre.toLowerCase()}.` : ''}</p>
        {a.famosa && (<><h2>Quién la hizo famosa</h2><p>{a.famosa}</p></>)}
        {a.fuentes && a.fuentes.length > 0 ? (
          <>
            <h2>Fuentes</h2>
            <ul className="fuentes">{a.fuentes.map((f) => <li key={f.titulo}>{f.url ? <a href={f.url} target="_blank" rel="noopener noreferrer">{f.titulo}</a> : f.titulo}</li>)}</ul>
            {s.revisar && <p className="aviso">Ficha por revisar: explicada con palabras propias a partir de estas fuentes.</p>}
          </>
        ) : s.revisar && <p className="aviso">Borrador por revisar. Fuente: {s.fuente}</p>}
      </div>

      <VideosJugada key={s.id} id={s.id} nombre={s.nombre} deLaBiblioteca={videosDeLaBiblioteca(s)} />

      <MandarASesion s={s} />

      <div className="acciones-jugada">
        <button onClick={() => setImprimiendo(true)}>⎙ Imprimir ficha</button>
        <button onClick={() => setTarjetas(true)}>✂ Tarjetas de bolsillo</button>
        {s.propio ? (
          <>
            <button onClick={() => editar(s)}>✎ Editar</button>
            {borrando ? (
              <span className="confirmar">
                ¿Borrar «{s.nombre}»?
                <button className="peligro" onClick={() => { borrarMio(s.id); volver(); }}>Sí, borrar</button>
                <button onClick={() => setBorrando(false)}>No</button>
              </span>
            ) : (
              <button onClick={() => setBorrando(true)}>Borrar</button>
            )}
          </>
        ) : (
          <button onClick={() => editar(s)}>⧉ Duplicar como variante</button>
        )}
      </div>
      </div>
    </section>
  );
}

/** «Mandar a una sesión»: la jugada se hace ficha una vez y se elige la sesión con un toque. */
function MandarASesion({ s }: { s: SistemaDatos }) {
  const [ficha, setFicha] = useState<FichaDatos | null | undefined>();
  if (ficha === null) return <p className="aviso" role="alert">El móvil no deja guardar: libera espacio e inténtalo otra vez.</p>;
  if (ficha) return <AnadirASesion f={ficha} />;
  return <button className="secundario ancho" onClick={() => setFicha(fichaParaSesion(s) ?? null)}>Mandar a una sesión</button>;
}
