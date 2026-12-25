import { ReglasEquipo } from './ReglasEquipo';
import { ParteSalud } from './ParteSalud';
import { reglasDeTexto, resumenReglas, type Reglas } from '../reglas/reglas';
// Equipo (tramo 1 del loop Diario): plantilla con dorsal grande y ficha de cada jugadora con tres pestañas (opción A, Adam 30/10).
// Los datos viven solo en este móvil. La ficha se guarda sola al escribir.
import { useEffect, useMemo, useRef, useState } from 'react';
import {
  POSICIONES, ROLES, disponibles, guardarDiario, guardarEquipo, guardarJugadora, hoy, leerDiario, nuevaJugadora, plantilla, quitarEquipo, quitarJugadora, repetida,
  type Diario, type Equipo as EquipoDatos, type Jugadora, type TipoEquipo,
} from '../diario/diario';
import { esSenior, palabras } from '../diario/tipo';
import { NOMBRE_PUESTO, PUESTOS, rellenarPuestos } from '../diario/puestos';
import { leerTexto, textoDePdf, type Candidata } from '../diario/importar';
import { guardarTemporadas, guardarTemporada, leerTemporadas, resumenAsistencia, temporadaDe } from '../temporada/temporada';
import { Asistente } from '../equipo/Asistente';
import { EscudoEquipo } from '../equipo/EscudoEquipo';
import { anadirEquipo, type EquipoMontado } from '../equipo/equipos';
import { AccionesEquipo, CuerpoTecnico, IdentidadEquipo, Objetivos } from '../equipo/FichaExtras';
import { MANOS, esFemenino } from '../equipo/modelo';
import { asistenciaPorMes, nombreMes } from '../equipo/familias';
import { SelectorEquipo } from '../equipo/SelectorEquipo';
import { olvidarListas } from '../equipo/porEquipo';
import { guardarReflexiones, leerReflexiones } from '../diario/reflexion';
import { alinearSesiones, guardarSesiones, leerSesiones } from '../sesiones/sesiones';
import { DiarioSesion } from './DiarioSesion';
import { Habilidades } from './Habilidades';
import { Rotacion } from './Rotacion';
import { Temporada } from './Temporada';
import { Cifras } from './Cifras';
import { Minutos } from './Minutos';

type Vista = { tipo: 'asistente' } | { tipo: 'plantilla' } | { tipo: 'temporada' } | { tipo: 'cifras' } | { tipo: 'minutos' } | { tipo: 'habilidades' } | { tipo: 'rotacion' } | { tipo: 'diario' } | { tipo: 'equipo' } | { tipo: 'jugadora'; id: string } | { tipo: 'importar' };

function Campo({ etiqueta, valor, cambiar, filas = 3, ayuda }: { etiqueta: string; valor: string; cambiar: (v: string) => void; filas?: number; ayuda?: string }) {
  return (
    <label className="campo-diario">
      <span>{etiqueta}</span>
      <textarea value={valor} rows={filas} onChange={(ev) => cambiar(ev.target.value)} placeholder={ayuda} />
    </label>
  );
}

function ElegirTipo({ tipo, cambiar }: { tipo: TipoEquipo; cambiar: (t: TipoEquipo) => void }) {
  return (
    <div className="niveles filtro" role="group" aria-label="Tipo de equipo">
      {([['formacion', 'Formación'], ['senior', 'Senior']] as const).map(([id, nombre]) => (
        <button key={id} className={tipo === id ? 'chip on' : 'chip'} aria-pressed={tipo === id} onClick={() => cambiar(id)}>{nombre}</button>
      ))}
    </div>
  );
}

function Ficha({ d, j, cambiar, borrar, volver }: { d: Diario; j: Jugadora; cambiar: (j: Jugadora) => void; borrar: () => void; volver: () => void }) {
  const [pestana, setPestana] = useState<'perfil' | 'entrenar' | 'notas'>('perfil');
  const [seguro, setSeguro] = useState(false);
  const [nota, setNota] = useState('');
  const otra = repetida(d, j);
  const eq = d.equipos.find((x) => x.id === j.equipoId);
  const w = palabras(eq);
  const sen = esSenior(eq);
  const asis = useMemo(() => resumenAsistencia(temporadaDe(leerTemporadas(), j.equipoId), j.id), [j.equipoId, j.id]);
  const porMes = useMemo(() => asistenciaPorMes(temporadaDe(leerTemporadas(), j.equipoId), j.id), [j.equipoId, j.id]);
  const poner = (c: Partial<Jugadora>) => cambiar({ ...j, ...c });
  return (
    <section className="pantalla ficha-jugadora">
      <div className="cabecera">
        <button className="atras" onClick={volver} aria-label="Volver a la plantilla">‹</button>
        <span className="dorsal grande-dorsal" aria-hidden>{j.numero || '–'}</span>
        <h1 className="nombre-sistema">{j.nombre || w.nueva}</h1>
      </div>
      <div className="niveles filtro" role="tablist" aria-label="Apartados de la ficha">
        {([['perfil', 'Perfil'], ['entrenar', 'Entrenar'], ['notas', `Notas${j.notas.length ? ` (${j.notas.length})` : ''}`]] as const).map(([id, nombre]) => (
          <button key={id} role="tab" aria-selected={pestana === id} className={pestana === id ? 'chip on' : 'chip'} onClick={() => setPestana(id)}>{nombre}</button>
        ))}
      </div>

      {pestana === 'perfil' && (
        <>
          <div className="fila-campos">
            <label className="campo-diario nombre">
              <span>Nombre o apodo</span>
              <input value={j.nombre} maxLength={40} onChange={(ev) => poner({ nombre: ev.target.value })} autoComplete="off" />
            </label>
            <label className="campo-diario num">
              <span>Dorsal</span>
              <input value={j.numero} maxLength={2} inputMode="numeric" onChange={(ev) => poner({ numero: ev.target.value.replace(/\D/g, '') })} />
            </label>
          </div>
          <div className="fila-campos">
            <label className="campo-diario num">
              <span>Año de nacimiento</span>
              <input value={j.nacimiento ?? ''} maxLength={4} inputMode="numeric" placeholder="2010" onChange={(ev) => { const v = ev.target.value.replace(/\D/g, ''); const { nacimiento: _n, ...resto } = j; cambiar(v ? { ...resto, nacimiento: Number(v) } : resto); }} />
            </label>
            <div className="niveles filtro" role="group" aria-label="Mano buena">
              {MANOS.map(([id, nombre]) => <button key={id} className={j.mano === id ? 'chip on' : 'chip'} aria-pressed={j.mano === id} onClick={() => poner({ mano: j.mano === id ? undefined : id })}>{nombre}</button>)}
            </div>
          </div>
          {asis.de > 0 && <p className="meta">Asistencia: ha venido a <b>{asis.vino} de {asis.de}</b> entrenos con lista.</p>}
          {porMes.length > 1 && (
            <ul className="lista progreso-mes" aria-label="Asistencia mes a mes">
              {porMes.map((m) => <li key={m.mes} className="meta">{nombreMes(m.mes)}: <b>{m.vino} de {m.de}</b></li>)}
            </ul>
          )}
          {otra && <p className="aviso">El {j.numero} ya lo lleva {otra.nombre || (sen ? 'otro jugador' : 'otra jugadora')}.</p>}
          <div className="niveles filtro" role="group" aria-label="Posición">
            {POSICIONES.map((p) => (
              <button key={p} className={j.posicion === p ? 'chip on' : 'chip'} aria-pressed={j.posicion === p} onClick={() => poner({ posicion: j.posicion === p ? '' : p })}>{p}</button>
            ))}
          </div>
          {sen && (
            <div className="niveles filtro" role="group" aria-label="Rol en el equipo">
              {ROLES.map(([id, nombre]) => (
                <button key={id} className={j.rol === id ? 'chip on' : 'chip'} aria-pressed={j.rol === id} onClick={() => poner({ rol: j.rol === id ? undefined : id })}>{nombre}</button>
              ))}
            </div>
          )}
          <div className="lesion">
            {sen ? (
              <div className="niveles filtro" role="group" aria-label="Estado">
                {([['ok', 'Disponible'], ['duda', 'Duda'], ['lesion', 'Lesionado']] as const).map(([id, nombre]) => {
                  const actual = !j.lesion ? 'ok' : j.lesion.duda ? 'duda' : 'lesion';
                  return (
                    <button key={id} className={actual === id ? 'chip on' : 'chip'} aria-pressed={actual === id}
                      onClick={() => poner({ lesion: id === 'ok' ? undefined : { desde: j.lesion?.desde ?? hoy(), nota: j.lesion?.nota ?? '', ...(id === 'duda' ? { duda: true } : {}) } })}>{nombre}</button>
                  );
                })}
              </div>
            ) : (
              <button className={j.lesion ? 'chip on estado-trabajar' : 'chip'} aria-pressed={!!j.lesion} onClick={() => poner({ lesion: j.lesion ? undefined : { desde: hoy(), nota: '' } })}>{j.lesion ? 'Lesionada' : 'Marcar lesión'}</button>
            )}
            <ParteSalud jugadoraId={j.id} />
          </div>
          <Campo etiqueta="Puntos fuertes" valor={j.fuertes} cambiar={(fuertes) => poner({ fuertes })} ayuda="Lo que hace bien" />
          <Campo etiqueta="A mejorar" valor={j.mejorar} cambiar={(mejorar) => poner({ mejorar })} ayuda="Lo que le falta" />
          <Campo etiqueta="Cómo juega" valor={j.forma} cambiar={(forma) => poner({ forma })} ayuda="Su forma de jugar, su papel en el equipo" filas={4} />
        </>
      )}

      {pestana === 'entrenar' && (
        <>
          <Campo etiqueta={w.entrenarla} valor={j.entrenar} cambiar={(entrenar) => poner({ entrenar })} ayuda="Qué trabajar con ella y cómo" filas={7} />
          {j.mejorar && (
            <p className="meta">Lo que quieres mejorar: <b>{j.mejorar}</b></p>
          )}
        </>
      )}

      {pestana === 'notas' && (
        <>
          <label className="campo-diario">
            <span>Nota nueva · {hoy().split('-').reverse().join('/')}</span>
            <textarea value={nota} rows={3} onChange={(ev) => setNota(ev.target.value)} placeholder="Qué has visto hoy" />
          </label>
          <button className="principal ancho" disabled={!nota.trim()} onClick={() => { poner({ notas: [{ fecha: hoy(), texto: nota.trim() }, ...j.notas] }); setNota(''); }}>Guardar nota</button>
          <ul className="lista notas">
            {j.notas.map((n, i) => (
              <li key={`${n.fecha}${i}`} className="nota-jugadora">
                <span className="meta">{n.fecha.split('-').reverse().join('/')}</span>
                <p>{n.texto}</p>
                <button className="chip pequeno" onClick={() => poner({ notas: j.notas.filter((_, k) => k !== i) })}>Borrar</button>
              </li>
            ))}
          </ul>
          {j.notas.length === 0 && <p className="vacio">Aún no hay notas. Apunta lo que veas en entrenamientos y partidos.</p>}
        </>
      )}

      <div className="peligro">
        {seguro ? (
          <>
            <button className="chip" onClick={() => setSeguro(false)}>No borrar</button>
            <button className="chip on" onClick={borrar}>Sí, borrar esta ficha</button>
          </>
        ) : (
          <button className="chip" onClick={() => setSeguro(true)}>Borrar {w.jugadora}</button>
        )}
      </div>
    </section>
  );
}

function FichaEquipo({ d, e, jugadoras, cambiar, borrar, volver, ir, aplicar, elegir, cambiado }: { d: Diario; e: EquipoDatos; jugadoras: Jugadora[]; cambiar: (e: EquipoDatos) => void; borrar: () => void; volver: () => void; ir: (t: 'ejercicios' | 'jugadas') => void; aplicar: (d: Diario) => void; elegir: (id: string) => void; cambiado: () => void }) {
  const [seguro, setSeguro] = useState(false);
  return (
    <section className="pantalla ficha-jugadora">
      <div className="cabecera">
        <button className="atras" onClick={volver} aria-label="Volver a la plantilla">‹</button>
        <h1 className="nombre-sistema">{e.nombre}</h1>
      </div>
      <label className="campo-diario">
        <span>Nombre del equipo</span>
        <input value={e.nombre} maxLength={40} onChange={(ev) => cambiar({ ...e, nombre: ev.target.value })} />
      </label>
      <ElegirTipo tipo={e.tipo ?? 'formacion'} cambiar={(tipo) => { const { tipo: _antes, ...resto } = e; cambiar(tipo === 'senior' ? { ...resto, tipo } : resto); }} />
      <IdentidadEquipo e={e} cambiar={cambiar} />
      <CuerpoTecnico e={e} cambiar={cambiar} />
      <Objetivos e={e} cambiar={cambiar} />
      <ReglasEquipo e={e} cambiar={cambiar} />
      <Campo etiqueta="Forma de jugar" valor={e.forma} cambiar={(forma) => cambiar({ ...e, forma })} ayuda="Cómo quieres que juegue el equipo" filas={4} />
      <Campo etiqueta="Virtudes del equipo" valor={e.virtudes} cambiar={(virtudes) => cambiar({ ...e, virtudes })} ayuda="En qué es bueno" />
      <Campo etiqueta="A trabajar" valor={e.trabajar} cambiar={(trabajar) => cambiar({ ...e, trabajar })} ayuda="Lo que hay que mejorar" />
      <Campo etiqueta="Cómo entrenarlo" valor={e.como} cambiar={(como) => cambiar({ ...e, como })} ayuda="Qué tipo de ejercicios y sistemas, y cuánto" filas={5} />
      <div className="puestos">
        <h2 className="sub">Quién es quién en la pizarra</h2>
        <p className="meta">Cada puesto de las jugadas (1 a 5) con {esFemenino(e) ? 'la jugadora' : 'el jugador'} que lo hace. En la pizarra puedes enseñar su dorsal en vez del puesto.</p>
        {PUESTOS.map((p) => (
          <label key={p} className="puesto">
            <span className="dorsal" aria-hidden>{p}</span>
            <span className="meta">{NOMBRE_PUESTO[p]}</span>
            <select value={e.puestos?.[p] ?? ''} onChange={(ev) => cambiar({ ...e, puestos: { ...e.puestos, [p]: ev.target.value || undefined } })} aria-label={`Quién hace el puesto ${p}, ${NOMBRE_PUESTO[p]}`}>
              <option value="">Sin elegir</option>
              {jugadoras.map((j) => <option key={j.id} value={j.id}>{j.numero ? `#${j.numero}` : '#–'} {j.nombre}</option>)}
            </select>
          </label>
        ))}
        <button className="secundario" onClick={() => cambiar(rellenarPuestos({ equipos: [e], jugadoras }, e))}>Rellenar según su posición</button>
      </div>
      <div className="dos-botones">
        <button className="secundario" onClick={() => ir('ejercicios')}>Buscar ejercicios</button>
        <button className="secundario" onClick={() => ir('jugadas')}>Buscar jugadas</button>
      </div>
      <AccionesEquipo d={d} e={e} aplicar={aplicar} elegir={elegir} cambiado={cambiado} />
      <div className="peligro">
        {seguro ? (
          <>
            <button className="chip" onClick={() => setSeguro(false)}>No borrar</button>
            <button className="chip on" onClick={borrar}>Sí, borrar equipo y plantilla</button>
          </>
        ) : (
          <button className="chip" onClick={() => setSeguro(true)}>Borrar equipo</button>
        )}
      </div>
    </section>
  );
}

function Importar({ equipoId, w, existentes, crear, volver, usarReglas }: { usarReglas: (r: Reglas) => void; equipoId: string; w: ReturnType<typeof palabras>; existentes: string[]; crear: (c: Candidata[]) => void; volver: () => void }) {
  const [texto, setTexto] = useState('');
  const [lista, setLista] = useState<(Candidata & { ok: boolean })[] | null>(null);
  const [mensaje, setMensaje] = useState('');
  const [leyendo, setLeyendo] = useState(false);
  const [reglasHalladas, setReglasHalladas] = useState<Reglas | undefined>();
  const leer = (t: string) => {
    const r = leerTexto(t);
    setReglasHalladas(reglasDeTexto(t));
    setLista(r.map((c) => ({ ...c, ok: true })));
    setMensaje(r.length ? '' : `No he encontrado ${w.jugadoras}. Hace falta un dorsal y un nombre en cada línea.`);
  };
  const subir = async (archivo: File | undefined) => {
    if (!archivo) return;
    setLeyendo(true);
    setMensaje('');
    try {
      const t = /\.pdf$/i.test(archivo.name) || archivo.type === 'application/pdf' ? await textoDePdf(archivo) : await archivo.text();
      setTexto(t);
      leer(t);
    } catch {
      setMensaje('No he podido leer ese archivo. Si es un PDF escaneado (una foto), copia el texto y pégalo aquí.');
    } finally {
      setLeyendo(false);
    }
  };
  const yaEsta = (c: Candidata) => existentes.includes(`${c.numero}|${c.nombre.trim().toLowerCase()}`);
  const elegidas = lista?.filter((c) => c.ok && c.nombre.trim() && !yaEsta(c)) ?? [];
  return (
    <section className="pantalla ficha-jugadora" data-equipo={equipoId}>
      <div className="cabecera">
        <button className="atras" onClick={volver} aria-label="Volver a la plantilla">‹</button>
        <h1 className="nombre-sistema">Importar plantilla</h1>
      </div>
      <p className="meta">Sube un PDF, un CSV o un texto con el dorsal y el nombre de cada {w.jugadora}. Se lee en tu móvil; no se manda a ningún sitio.</p>
      <label className="subir-archivo">
        <input type="file" accept=".pdf,.csv,.txt,text/plain,text/csv,application/pdf" onChange={(ev) => { void subir(ev.target.files?.[0]); ev.target.value = ''; }} />
        {leyendo ? 'Leyendo…' : 'Elegir PDF o archivo'}
      </label>
      <Campo etiqueta="O pega aquí la lista" valor={texto} cambiar={setTexto} filas={5} ayuda={'4 Ejemplo Uno Base\n7 Ejemplo Dos Alero'} />
      <button className="principal ancho" disabled={!texto.trim()} onClick={() => leer(texto)}>Leer lista</button>
      {mensaje && <p className="aviso">{mensaje}</p>}
      {reglasHalladas && (
        <div className="siguiente">
          <b className="titulo-sig">Normas encontradas: {resumenReglas(reglasHalladas)}</b>
          <span className="meta">Revisa que sean las de tu competición antes de usarlas.</span>
          <button className="accion-sig suave" onClick={() => { usarReglas(reglasHalladas); setReglasHalladas(undefined); }}>Usar estas reglas en el equipo</button>
        </div>
      )}
      {lista && lista.length > 0 && (
        <>
          <h2 className="sub">Vista previa</h2>
          <ul className="lista">
            {lista.map((c, i) => (
              <li key={i} className="fila-previa">
                <input type="checkbox" checked={c.ok} aria-label={`Crear a ${c.nombre}`} onChange={(ev) => setLista(lista.map((x, k) => (k === i ? { ...x, ok: ev.target.checked } : x)))} />
                <input className="p-num" value={c.numero} inputMode="numeric" maxLength={2} aria-label="Dorsal" onChange={(ev) => setLista(lista.map((x, k) => (k === i ? { ...x, numero: ev.target.value.replace(/\D/g, '') } : x)))} />
                <input className="p-nom" value={c.nombre} aria-label="Nombre" onChange={(ev) => setLista(lista.map((x, k) => (k === i ? { ...x, nombre: ev.target.value } : x)))} />
                <span className="meta">{yaEsta(c) ? 'Ya está' : c.posicion}</span>
              </li>
            ))}
          </ul>
          <button className="principal ancho" disabled={elegidas.length === 0} onClick={() => crear(elegidas)}>
            Crear {elegidas.length} {elegidas.length === 1 ? w.jugadora : w.jugadoras}
          </button>
        </>
      )}
    </section>
  );
}

type Apartado = 'plantilla' | 'habilidades' | 'rotacion' | 'minutos' | 'diario' | 'temporada' | 'cifras';

function Apartados({ ver, vista }: { ver: (v: Apartado) => void; vista: Apartado }) {
  const caja = useRef<HTMLDivElement>(null);
  // El apartado activo siempre se ve entero: la fila se desplaza hasta él (sin animación brusca).
  useEffect(() => { caja.current?.querySelector<HTMLElement>('[aria-selected="true"]')?.scrollIntoView({ inline: 'center', block: 'nearest' }); }, [vista]);
  return (
    <div ref={caja} className="niveles filtro con-fundido" role="tablist" aria-label="Apartados del equipo">
      {([['plantilla', 'Plantilla'], ['habilidades', 'Habilidades'], ['rotacion', 'Rotación'], ['minutos', 'Minutos'], ['diario', 'Diario'], ['temporada', 'Temporada'], ['cifras', 'Cifras']] as const).map(([id, nombre]) => (
        <button key={id} role="tab" aria-selected={vista === id} className={vista === id ? 'chip on' : 'chip'} onClick={() => ver(id)}>{nombre}</button>
      ))}
    </div>
  );
}

export function Equipo({ ir, fecha, abrirSesion, abrirEjercicio, abrirSistema, activoId, elegir }: { ir: (t: 'ejercicios' | 'jugadas') => void; fecha?: string; abrirSesion: (id: string) => void; abrirEjercicio: (id: string) => void; abrirSistema: (id: string) => void; activoId: string; elegir: (id: string) => void }) {
  const [d, setD] = useState<Diario>(leerDiario);
  const activo = activoId;
  const setActivo = elegir;
  const [vista, setVista] = useState<Vista>(() => (fecha ? { tipo: 'temporada' } : { tipo: 'plantilla' }));
  const [fallo, setFallo] = useState(false);
  const [, refrescar] = useState(0);
  const primera = useRef(true);

  useEffect(() => {
    if (primera.current) { primera.current = false; return; }
    setFallo(!guardarDiario(d));
    // Si se renombró un equipo, sus sesiones lo siguen.
    const antes = leerSesiones();
    const despues = alinearSesiones(antes, d.equipos);
    if (despues !== antes) guardarSesiones(despues);
  }, [d]);

  const equipo = d.equipos.find((e) => e.id === activo) ?? d.equipos[0];

  const crearConAsistente = (m: EquipoMontado) => {
    const ok = guardarTemporadas(guardarTemporada(leerTemporadas(), m.temporada));
    setD(anadirEquipo(d, m));
    setFallo(!ok);
    setActivo(m.equipo.id);
    setVista({ tipo: 'plantilla' });
  };

  if (!equipo || vista.tipo === 'asistente')
    return (
      <>
        {!equipo && (
          <section className="pantalla">
            <h1 className="titulo">Equipo</h1>
            <p className="vacio">Aquí vive tu cuaderno: la plantilla, la ficha de cada jugador o jugadora, los horarios, el calendario y cómo juega y entrena tu equipo. Se guarda solo en este móvil.</p>
          </section>
        )}
        <Asistente existentes={d.equipos} crear={crearConAsistente} cancelar={equipo ? () => setVista({ tipo: 'plantilla' }) : undefined} />
      </>
    );

  if (vista.tipo === 'jugadora') {
    const j = d.jugadoras.find((x) => x.id === vista.id);
    if (j)
      return <Ficha d={d} j={j} cambiar={(n) => setD(guardarJugadora(d, n))} borrar={() => { setD(quitarJugadora(d, j.id)); setVista({ tipo: 'plantilla' }); }} volver={() => { if (!j.nombre.trim() && !j.numero && !j.fuertes && !j.mejorar && !j.forma && !j.entrenar && j.notas.length === 0) setD(quitarJugadora(d, j.id)); setVista({ tipo: 'plantilla' }); }} />;
  }
  if (vista.tipo === 'equipo')
    return (
      <FichaEquipo
        d={d}
        aplicar={setD}
        elegir={setActivo}
        cambiado={() => refrescar((n) => n + 1)}
        e={equipo}
        jugadoras={plantilla(d, equipo.id)}
        cambiar={(e) => setD(guardarEquipo(d, e))}
        borrar={() => { const resto = d.equipos.filter((e) => e.id !== equipo.id); olvidarListas(equipo.id); guardarTemporadas(leerTemporadas().filter((t) => t.equipoId !== equipo.id)); guardarSesiones(leerSesiones().filter((s) => s.equipoId !== equipo.id && !(s.equipoId === undefined && s.equipo === equipo.nombre))); guardarReflexiones(leerReflexiones().filter((r) => r.equipoId !== equipo.id)); setD(quitarEquipo(d, equipo.id)); setActivo(resto[0]?.id ?? ''); setVista({ tipo: 'plantilla' }); }}
        volver={() => setVista({ tipo: 'plantilla' })}
        ir={ir}
      />
    );
  if (vista.tipo === 'importar')
    return (
      <Importar
        equipoId={equipo.id}
        w={palabras(equipo)}
        existentes={plantilla(d, equipo.id).map((j) => `${j.numero}|${j.nombre.trim().toLowerCase()}`)}
        volver={() => setVista({ tipo: 'plantilla' })}
        usarReglas={(r) => setD(guardarEquipo(d, { ...equipo, reglas: r }))}
        crear={(cs) => {
          setD(cs.reduce((acc, c) => guardarJugadora(acc, nuevaJugadora(equipo.id, c)), d));
          setVista({ tipo: 'plantilla' });
        }}
      />
    );

  if (vista.tipo === 'habilidades')
    return (
      <section className="pantalla encabezado-equipo">
        <h1 className="titulo">Equipo</h1>
        <Apartados vista="habilidades" ver={(v) => setVista({ tipo: v })} />
        <SelectorEquipo equipos={d.equipos} activo={equipo.id} elegir={setActivo} />
        {fallo && <p className="aviso">El móvil no deja guardar: libera espacio o haz una copia.</p>}
        <Habilidades key={equipo.id} e={equipo} cambiar={(n) => setD(guardarEquipo(d, n))} abrirEjercicio={abrirEjercicio} abrirSistema={abrirSistema} abrirSesion={abrirSesion} />
      </section>
    );

  if (vista.tipo === 'rotacion')
    return (
      <section className="pantalla encabezado-equipo">
        <h1 className="titulo">Equipo</h1>
        <Apartados vista="rotacion" ver={(v) => setVista({ tipo: v })} />
        <SelectorEquipo equipos={d.equipos} activo={equipo.id} elegir={setActivo} />
        {fallo && <p className="aviso">El móvil no deja guardar: libera espacio o haz una copia.</p>}
        <Rotacion key={equipo.id} e={equipo} js={plantilla(d, equipo.id)} cambiar={(n) => setD(guardarEquipo(d, n))} />
      </section>
    );

  if (vista.tipo === 'diario')
    return (
      <section className="pantalla encabezado-equipo">
        <h1 className="titulo">Equipo</h1>
        <Apartados vista="diario" ver={(v) => setVista({ tipo: v })} />
        <SelectorEquipo equipos={d.equipos} activo={equipo.id} elegir={setActivo} />
        <DiarioSesion key={equipo.id} equipo={equipo} />
      </section>
    );

  if (vista.tipo === 'minutos')
    return (
      <section className="pantalla ancha encabezado-equipo">
        <h1 className="titulo">Equipo</h1>
        <Apartados vista="minutos" ver={(v) => setVista({ tipo: v })} />
        <SelectorEquipo equipos={d.equipos} activo={equipo.id} elegir={setActivo} />
        <Minutos key={equipo.id} equipo={equipo} jugadoras={plantilla(d, equipo.id)} />
      </section>
    );

  if (vista.tipo === 'cifras')
    return (
      <section className="pantalla encabezado-equipo">
        <h1 className="titulo">Equipo</h1>
        <Apartados vista="cifras" ver={(v) => setVista({ tipo: v })} />
        <SelectorEquipo equipos={d.equipos} activo={equipo.id} elegir={setActivo} />
        <Cifras key={equipo.id} equipo={equipo} jugadoras={plantilla(d, equipo.id)} />
      </section>
    );

  if (vista.tipo === 'temporada')
    return (
      <>
        <section className="pantalla encabezado-equipo">
          <h1 className="titulo">Equipo</h1>
          <Apartados vista="temporada" ver={(v) => setVista({ tipo: v })} />
          <SelectorEquipo equipos={d.equipos} activo={equipo.id} elegir={setActivo} />
        </section>
        <Temporada key={equipo.id} equipo={equipo} jugadoras={plantilla(d, equipo.id)} fechaInicial={fecha} abrirSesion={abrirSesion}
          anotar={(ns) => setD((cur) => ns.reduce((acc, n) => {
            const j = acc.jugadoras.find((x) => x.id === n.id);
            return j ? guardarJugadora(acc, { ...j, notas: [{ fecha: hoy(), texto: n.texto }, ...j.notas] }) : acc;
          }, cur))} />
      </>
    );

  const jugadoras = plantilla(d, equipo.id);
  const w = palabras(equipo);
  const sen = esSenior(equipo);
  return (
    <section className="pantalla">
      <h1 className="titulo">Equipo</h1>
      <Apartados vista="plantilla" ver={(v) => setVista({ tipo: v })} />
      <SelectorEquipo equipos={d.equipos} activo={equipo.id} elegir={setActivo} />
      <button className="tarjeta-col resumen-equipo" onClick={() => setVista({ tipo: 'equipo' })}>
        <span className="cabecera-equipo">
          <EscudoEquipo nombre={equipo.nombre} escudo={equipo.escudo} color={equipo.color} tam={44} />
          <span><span className="nombre">{equipo.nombre}</span><br /><span className="meta">{[equipo.categoria, equipo.temporada].filter(Boolean).join(' · ')}</span></span>
        </span>
        <span className="meta">{equipo.forma || equipo.virtudes || 'Toca para escribir su forma de jugar, sus virtudes y cómo entrenarlo'}</span>
      </button>
      <h2 className="sub">Plantilla · {jugadoras.length}{jugadoras.some((j) => j.lesion) ? ` · ${disponibles(jugadoras)} disponibles` : ''}</h2>
      {fallo && <p className="aviso">El móvil no deja guardar: libera espacio o haz una copia.</p>}
      {jugadoras.length === 0 && <p className="vacio">Todavía no hay {w.jugadoras}. {sen ? 'Añádelos' : 'Añádelas'} una a una o importa la lista desde un PDF.</p>}
      <ul className="lista">
        {jugadoras.map((j) => (
          <li key={j.id}>
            <button className="fila-jugadora" onClick={() => setVista({ tipo: 'jugadora', id: j.id })}>
              <span className="dorsal" aria-hidden>{j.numero || '–'}</span>
              <span className="datos">
                <b>{j.nombre || 'Sin nombre'}</b>
                <span className="meta">{[j.posicion || 'Sin posición', sen ? ROLES.find(([id]) => id === j.rol)?.[1] : ''].filter(Boolean).join(' · ')}</span>
              </span>
              {j.lesion && <span className="et mal">{j.lesion.duda ? 'duda' : 'lesión'}</span>}
              {(j.fuertes || j.mejorar) && (
                <span className="etiquetas">
                  {j.fuertes && <span className="et bien">{j.fuertes.split(/[,\n.;]/)[0].trim()}</span>}
                  {j.mejorar && <span className="et mal">{j.mejorar.split(/[,\n.;]/)[0].trim()}</span>}
                </span>
              )}
            </button>
          </li>
        ))}
      </ul>
      <div className="dos-botones">
        <button className="principal" onClick={() => { const j = nuevaJugadora(equipo.id); setD(guardarJugadora(d, j)); setVista({ tipo: 'jugadora', id: j.id }); }}>＋ {w.Jugadora}</button>
        <button className="secundario" onClick={() => setVista({ tipo: 'importar' })}>Importar PDF o lista</button>
      </div>
      <div className="nuevo-equipo">
        <button className="secundario" onClick={() => setVista({ tipo: 'asistente' })}>＋ Nuevo equipo</button>
      </div>
    </section>
  );
}
