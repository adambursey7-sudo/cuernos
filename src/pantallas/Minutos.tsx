// Minutos de la temporada: jugadoras en filas y partidos en columnas. Los partidos llevados en directo ya traen sus minutos;
// en los demás se escriben a mano en la propia casilla. Se baja como hoja de cálculo o se imprime.
import { useEffect, useState } from 'react';
import { hoy, type Equipo, type Jugadora } from '../diario/diario';
import { palabras } from '../diario/tipo';
import { ponerMinutos, tablaMinutos } from '../estadistica/minutosTemporada';
import { csvMinutos } from '../exportar/exportar';
import { bajar } from '../exportar/bajar';
import { alGuardarTemporada, avisarTemporadaGuardada } from '../partido/guardar';
import { reglasDe } from '../reglas/reglas';
import { guardarEvento, guardarTemporada, guardarTemporadas, leerTemporadas, temporadaDe } from '../temporada/temporada';
import { Vacio } from '../ui/Vacio';

const dm = (f: string) => `${f.slice(8)}/${f.slice(5, 7)}`;

export function Minutos({ equipo, jugadoras }: { equipo: Equipo; jugadoras: Jugadora[] }) {
  const [t, setT] = useState(() => temporadaDe(leerTemporadas(), equipo.id));
  const [fallo, setFallo] = useState(false);
  useEffect(() => alGuardarTemporada(() => setT(temporadaDe(leerTemporadas(), equipo.id))), [equipo.id]);
  const reglas = reglasDe(equipo);
  const w = palabras(equipo);
  const { partidos, filas } = tablaMinutos(t, jugadoras.map((j) => j.id), hoy(), reglas.periodos * reglas.minutos);

  if (!jugadoras.length) return <p className="vacio">Apunta antes a {w.jugadoras === 'jugadores' ? 'los jugadores' : 'las jugadoras'} en la plantilla para llevar sus minutos.</p>;
  if (!partidos.length) return <Vacio dibujo="grafico" titulo="Aún no hay partidos jugados" texto="Apunta los partidos en Temporada. Si los llevas en directo, los minutos salen solos; si no, los escribes aquí." />;

  const poner = (eventoId: string, id: string, texto: string) => {
    const limpio = texto.replace(/\D/g, '');
    const lista = leerTemporadas();
    const actual = temporadaDe(lista, equipo.id);
    const e = actual?.eventos.find((x) => x.id === eventoId);
    if (!actual || !e) return;
    const bien = guardarTemporadas(guardarTemporada(lista, guardarEvento(actual, ponerMinutos(e, id, limpio === '' ? null : Number(limpio)))));
    setFallo(!bien);
    if (bien) avisarTemporadaGuardada();
  };
  const de = (id: string) => jugadoras.find((j) => j.id === id)!;
  const tope = Math.max(1, ...filas.flatMap((f) => f.celdas.map((c) => c ?? 0)));
  const archivo = `horns-minutos-${hoy()}.csv`;

  return (
    <div className="minutos-temporada">
      <p className="meta">Cuanto más color, más ha jugado. En los partidos con ⏱ los minutos son los del reloj; en los demás, escríbelos en la casilla.</p>
      {fallo && <p className="aviso" role="alert">No se ha podido guardar: libera espacio o haz una copia.</p>}
      <div className="mt-marco" tabIndex={0} role="region" aria-label="Tabla de minutos">
        <table className="mt-tabla">
          <thead>
            <tr>
              <th scope="col" className="mt-quien">{w.Jugadora}</th>
              <th scope="col">Total</th><th scope="col">Media</th><th scope="col">Del tiempo</th><th scope="col">Partidos</th><th scope="col">De inicio</th>
              {partidos.map(({ evento: e, reloj }) => (
                <th key={e.id} scope="col" className="mt-partido"><span>{dm(e.fecha)}{reloj ? ' ⏱' : ''}</span><small>{e.titulo || 'Sin rival'}</small><small>{e.resultado ? `${e.resultado.a}–${e.resultado.c}` : 'sin resultado'}</small></th>
              ))}
            </tr>
          </thead>
          <tbody>
            {filas.map((f) => {
              const j = de(f.id);
              return (
                <tr key={f.id}>
                  <th scope="row" className="mt-quien"><b>#{j.numero || '–'}</b> {j.nombre || 'Sin nombre'}</th>
                  <td><b>{f.total}</b></td><td>{f.media.toLocaleString('es-ES')}</td>
                  <td className={f.poco ? 'mt-poco' : ''}>{f.pct === null ? '–' : `${f.pct}%`}{f.poco && <small>juega poco</small>}</td>
                  <td>{f.partidos}</td><td>{f.titular}</td>
                  {partidos.map(({ evento: e, reloj }, i) => {
                    const v = f.celdas[i];
                    const color = v ? { background: `color-mix(in srgb, var(--principal) ${Math.round((v / tope) * 45)}%, transparent)` } : undefined;
                    if (reloj) return <td key={e.id} style={color}>{v ?? '–'}</td>;
                    return <td key={e.id} style={color}><input key={`${e.minutos?.[f.id]}`} inputMode="numeric" maxLength={2} defaultValue={e.minutos?.[f.id] ?? ''} aria-label={`Minutos del ${j.numero || j.nombre || 'sin dorsal'} el ${dm(e.fecha)}`} onKeyDown={(ev) => { if (ev.key === 'Enter') ev.currentTarget.blur(); }} onBlur={(ev) => { if (ev.target.value !== String(e.minutos?.[f.id] ?? '')) poner(e.id, f.id, ev.target.value); }} /></td>;
                  })}
                </tr>
              );
            })}
          </tbody>
          <tfoot>
            <tr>
              <th scope="row" className="mt-quien">Suma</th><td colSpan={5} />
              {partidos.map((p) => <td key={p.evento.id} className={!p.reloj && p.suma > 0 && p.suma !== p.tocan ? 'mt-poco' : ''}>{p.suma || '–'}{!p.reloj && p.suma > 0 && p.suma !== p.tocan && <small>de {p.tocan}</small>}</td>)}
            </tr>
          </tfoot>
        </table>
      </div>
      <div className="copia">
        <button onClick={() => bajar(csvMinutos(partidos, filas, Object.fromEntries(jugadoras.map((j) => [j.id, j.numero]))), archivo, 'text/csv')}>Bajar para Excel (solo dorsales)</button>
        <button onClick={() => window.print()}>Imprimir</button>
      </div>
    </div>
  );
}
