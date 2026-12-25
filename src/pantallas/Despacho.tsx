// Hoy en el ordenador: el equipo entero de un vistazo. A la izquierda lo siguiente y el estado; a la derecha los partidos y los
// minutos; debajo, pasar datos con el móvil y preguntar a la IA. En el móvil sigue saliendo Inicio.
import { useState } from 'react';
import { hoy, leerDiario, plantilla } from '../diario/diario';
import { leerEquipoActivo } from '../equipo/equipos';
import { jugados } from '../estadistica/resumen';
import { pedirPartido } from '../partido/abrir';
import { avisarTemporadaGuardada } from '../partido/guardar';
import { corta } from '../temporada/fechas';
import { leerTemporadas, temporadaDe } from '../temporada/temporada';
import { CarpetaMovil } from './CarpetaMovil';
import { Minutos } from './Minutos';
import { Panel } from './Panel';
import { PreguntarIA } from './PreguntarIA';

export function Despacho({ verDia, abrirSesion, irAEquipo, verZonas, crear, verSesiones, conectar, recargar }: {
  verDia: (f: string) => void; abrirSesion: (id: string) => void; irAEquipo: () => void; verZonas: () => void; crear: () => void; verSesiones: () => void; conectar: () => void; recargar: () => void;
}) {
  const [todos, setTodos] = useState(false);
  const [, repintar] = useState(0);
  const equipo = leerEquipoActivo();
  const t = equipo ? temporadaDe(leerTemporadas(), equipo.id) : undefined;
  const marca = Object.fromEntries(jugados(t).map((j) => [j.evento.id, j.marca]));
  const partidos = (t?.eventos ?? []).filter((e) => e.tipo === 'partido').sort((a, b) => (a.fecha + a.hora).localeCompare(b.fecha + b.hora));
  const porJugar = partidos.filter((e) => !e.resultado && e.fecha >= hoy());
  const pasados = partidos.filter((e) => !porJugar.includes(e)).reverse();
  const lista = todos ? [...porJugar, ...pasados] : [...porJugar.slice(0, 3), ...pasados.slice(0, 5)];

  return (
    <section className="pantalla ancha despacho">
      <div className="de-lado">
        <Panel verDia={verDia} abrirSesion={abrirSesion} irAEquipo={irAEquipo} />
        <div className="atajos">
          <button onClick={verZonas}>Contra zona</button>
          <button onClick={crear}>Dibujar jugada</button>
          <button onClick={verSesiones}>Sesiones</button>
          <button onClick={irAEquipo}>Plantilla</button>
        </div>
      </div>
      <div className="de-centro">
        {equipo && (
          <>
            <section className="bloque-equipo" aria-label="Partidos">
              <h2 className="sub">Partidos</h2>
              {partidos.length === 0 ? <p className="vacio">Aún no hay partidos. Apúntalos en Equipo → Temporada.</p> : (
                <table className="de-partidos">
                  <thead><tr><th scope="col">Día</th><th scope="col">Rival</th><th scope="col">Dónde</th><th scope="col">Resultado</th><th scope="col"><span className="solo-lector">Abrir</span></th></tr></thead>
                  <tbody>{lista.map((e) => (
                    <tr key={e.id}>
                      <td>{corta(e.fecha)} · {e.hora}</td><th scope="row">{e.titulo || 'Sin rival'}</th><td>{e.casa === false ? 'Fuera' : 'En casa'}</td>
                      <td>{e.resultado ? <><b className={`de-marca ${marca[e.id]}`}>{marca[e.id]}</b> {e.resultado.a}–{e.resultado.c}</> : 'Por jugar'}</td>
                      <td><button className="chip pequeno" onClick={() => verDia(e.fecha)}>{porJugar.includes(e) ? 'Preparar' : 'Ver el día'}</button>{(e.vivo || porJugar.includes(e)) && <> <button className="chip pequeno" onClick={() => pedirPartido(e.id)}>{e.vivo ? 'Ver partido' : 'En directo'}</button></>}</td>
                    </tr>
                  ))}</tbody>
                </table>
              )}
              {partidos.length > lista.length || todos ? <button className="ver-todas" onClick={() => setTodos(!todos)}>{todos ? 'Ver menos' : `Ver los ${partidos.length} partidos`}</button> : null}
            </section>
            <section className="bloque-equipo" aria-label="Minutos">
              <h2 className="sub">Minutos</h2>
              <Minutos key={equipo.id} equipo={equipo} jugadoras={plantilla(leerDiario(), equipo.id)} />
            </section>
          </>
        )}
        <div className="de-dos">
          <CarpetaMovil cambiado={() => { avisarTemporadaGuardada(); repintar((n) => n + 1); recargar(); }} />
          {equipo && <PreguntarIA key={equipo.id} equipo={equipo} conectar={conectar} />}
        </div>
      </div>
    </section>
  );
}
