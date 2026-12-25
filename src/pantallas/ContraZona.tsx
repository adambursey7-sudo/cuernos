// Contra zona: se elige la defensa que hace el rival y sale su dibujo con los huecos marcados, cómo colocarse, qué hacer y
// las jugadas de la biblioteca que valen. Desde aquí se añade al plan del próximo partido y se abre la ficha para defenderla.
import { useState } from 'react';
import { hoy } from '../diario/diario';
import { leerEquipoActivo } from '../equipo/equipos';
import { avisarTemporadaGuardada } from '../partido/guardar';
import { Cancha, Suelo } from '../pizarra/Cancha';
import { Pista } from '../pizarra/Pista';
import { buscarSistema } from '../sistemas/almacen';
import { sumarAlPlan, ZONAS, type GuiaZona } from '../sistemas/zonas';
import { corta } from '../temporada/fechas';
import { guardarEvento, guardarTemporada, guardarTemporadas, leerTemporadas, proximoPartido, temporadaDe } from '../temporada/temporada';

function PistaZona({ z, ataque }: { z: GuiaZona; ataque: boolean }) {
  return (
    <svg className="pista pista-zona" viewBox="0 0 150 140" role="img" aria-label={`${z.nombre}: huecos en ${z.huecos.map((h) => h.nombre.toLowerCase()).join(', ')}`}>
      <Suelo />
      <Cancha />
      {z.huecos.map((h, i) => <circle key={i} className="hueco" cx={h.en[0]} cy={h.en[1]} r="11" />)}
      {z.defensores.map(([x, y], i) => <path key={i} className="defensor" transform={`translate(${x} ${y})`} d="M-4 -4L4 4M4 -4L-4 4" />)}
      {ataque && z.ataque.map(([x, y], i) => (
        <g key={i} className="jugador" transform={`translate(${x} ${y})`}><circle r="6" /><text>{i + 1}</text></g>
      ))}
    </svg>
  );
}

// Al volver de una jugada se sigue en la zona que se estaba mirando.
let ultima = ZONAS[0].id;

export function ContraZona({ abrir }: { abrir: (id: string) => void }) {
  const [id, setId] = useState(ultima);
  const [ataque, setAtaque] = useState(true);
  const [aviso, setAviso] = useState('');
  const z = ZONAS.find((x) => x.id === id)!;
  const equipo = leerEquipoActivo();
  const t = equipo ? temporadaDe(leerTemporadas(), equipo.id) : undefined;
  const partido = t ? proximoPartido(t, hoy()) : undefined;
  const jugadas = z.jugadas.flatMap((j) => buscarSistema(j) ?? []);
  const propia = z.defenderla ? buscarSistema(z.defenderla) : undefined;

  const alPlan = () => {
    if (!t || !partido) return;
    const r = sumarAlPlan(partido.plan, z);
    if (r.estado === 'ya') return setAviso('Esta zona ya estaba en el plan de ese partido.');
    if (r.estado === 'no-cabe') return setAviso('No cabe: el plan de ese partido está casi lleno. Recórtalo y vuelve a probar.');
    const bien = guardarTemporadas(guardarTemporada(leerTemporadas(), guardarEvento(t, { ...partido, plan: r.plan })));
    if (bien) avisarTemporadaGuardada();
    setAviso(bien ? `Añadido al plan contra ${partido.titulo || 'el próximo rival'} (${corta(partido.fecha)}).` : 'No se ha podido guardar: libera espacio e inténtalo otra vez.');
  };

  return (
    <section className="pantalla ancha contra-zona">
      <h1 className="titulo titulo-lista">Contra zona</h1>
      <div className="niveles envuelto" role="group" aria-label="Qué defensa hacen">
        {ZONAS.map((x) => <button key={x.id} className={x.id === id ? 'chip on' : 'chip'} aria-pressed={x.id === id} onClick={() => { ultima = x.id; setId(x.id); setAviso(''); }}>{x.nombre.replace(/^Zona (?=\d)/, '').replace('Zona que se empareja (match-up)', 'Match-up')}</button>)}
      </div>
      <div className="cz-cuerpo">
        <div className="cz-pista">
          <div className="pizarra"><PistaZona z={z} ataque={ataque} /></div>
          <p className="meta cz-leyenda"><i className="cz-hueco" /> Hueco para atacar · <b className="cz-x">✕</b> Defensor</p>
          <button className={ataque ? 'chip on' : 'chip'} aria-pressed={ataque} onClick={() => setAtaque(!ataque)}>Ver a mis cinco colocados</button>
        </div>
        <div className="cz-texto">
          <h2 className="nombre-sistema">{z.nombre}</h2>
          <p><b>Cómo la reconoces.</b> {z.reconocer}</p>
          <p><b>Cómo colocarse.</b> {z.colocacion}.</p>
          <h3 className="sub">Qué hacer</h3>
          <ul>{z.hacer.map((x) => <li key={x}>{x}</li>)}</ul>
          <h3 className="sub">Qué evitar</h3>
          <ul>{z.evitar.map((x) => <li key={x}>{x}</li>)}</ul>
          {partido && <button className="principal ancho" onClick={alPlan}>Añadir al plan del próximo partido</button>}
          {aviso && <p className="aviso-copia" role="status">{aviso}</p>}
        </div>
      </div>
      <h3 className="sub">Jugadas para atacarla</h3>
      <ul className="lista en-columnas">
        {jugadas.map((s) => (
          <li key={s.id}><button className="tarjeta" onClick={() => abrir(s.id)}><span className="mini"><Pista sistema={s} t={0} /></span><span className="datos"><span className="nombre">{s.nombre}</span><span className="meta">{s.pasos.length} pasos</span></span></button></li>
        ))}
      </ul>
      {propia && <button className="secundario ancho" onClick={() => abrir(propia.id)}>Jugar nosotros esta defensa: {propia.nombre}</button>}
      {z.revisar && <p className="pie-borrador"><b>Por revisar.</b> {z.revisar}</p>}
      {z.fuentes.length > 0 && <p className="meta">Fuentes: {z.fuentes.map((f, i) => <span key={f.titulo}>{i > 0 && ' · '}<a href={f.url} target="_blank" rel="noopener noreferrer">{f.titulo}</a></span>)}. Los puntos del dibujo son orientativos.</p>}
    </section>
  );
}
