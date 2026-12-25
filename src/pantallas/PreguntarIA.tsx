// Preguntar a una IA sobre el equipo. Se ve lo que se va a enviar (solo dorsales) y se manda a la IA conectada, o se copia para
// pegarlo en la que use el entrenador.
import { useEffect, useRef, useState } from 'react';
import { hechosEquipo, PREGUNTAS, promptEquipo } from '../conexiones/contexto';
import { ErrorIA, preguntar, proveedorActivo } from '../conexiones/ia';
import { prepararEnvio } from '../conexiones/redactar';
import { hoy, leerDiario, plantilla, type Equipo } from '../diario/diario';
import { tablaMinutos } from '../estadistica/minutosTemporada';
import { reglasDe } from '../reglas/reglas';
import { leerTemporadas, proximoPartido, temporadaDe } from '../temporada/temporada';

export function PreguntarIA({ equipo, conectar }: { equipo: Equipo; conectar?: () => void }) {
  const [pregunta, setPregunta] = useState<string>(PREGUNTAS[0]);
  const [envio, setEnvio] = useState<{ hechos: string; peticion: string } | null>(null);
  const [respuesta, setRespuesta] = useState('');
  const [aviso, setAviso] = useState('');
  const [esperando, setEsperando] = useState(false);
  const cancelado = useRef(false);
  useEffect(() => () => { cancelado.current = true; }, []);
  const quien = proveedorActivo();

  const preparar = () => {
    const js = plantilla(leerDiario(), equipo.id);
    const t = temporadaDe(leerTemporadas(), equipo.id);
    const r = reglasDe(equipo);
    const hechos = hechosEquipo({ t, tabla: tablaMinutos(t, js.map((j) => j.id), hoy(), r.periodos * r.minutos), plantilla: js, categoria: equipo.categoria, proximo: t && proximoPartido(t, hoy()) });
    setEnvio(prepararEnvio(hechos, pregunta, js));
    setAviso(''); setRespuesta('');
  };
  /** Lo que se retoca en la vista previa se vuelve a mirar: si se coló un nombre, se cambia, se enseña y no sale todavía. */
  const revisado = (): boolean => {
    const r = prepararEnvio(envio!.hechos, envio!.peticion, plantilla(leerDiario(), equipo.id));
    if (!r.cambios) return true;
    setEnvio(r);
    setAviso('Habías escrito algún nombre: lo he cambiado por su dorsal. Míralo y vuelve a pulsar.');
    return false;
  };
  const enviar = async () => {
    if (!revisado()) return;
    cancelado.current = false;
    setEsperando(true); setAviso('');
    try {
      const r = await preguntar(promptEquipo(envio!.hechos, envio!.peticion), () => cancelado.current);
      if (!cancelado.current) { setRespuesta(r); setEnvio(null); }
    } catch (e) {
      if (!cancelado.current) setAviso(e instanceof ErrorIA ? e.message : 'Algo ha fallado. Inténtalo otra vez.');
    } finally { setEsperando(false); }
  };
  const copiar = async () => {
    if (!revisado()) return;
    try { await navigator.clipboard.writeText(promptEquipo(envio!.hechos, envio!.peticion)); setAviso('Copiado. Pégalo en la IA que uses: ChatGPT, Claude, Gemini…'); } catch { setAviso('El navegador no deja copiar.'); }
  };

  return (
    <section className="bloque-equipo preguntar-ia" aria-label="Preguntar a la IA">
      <h2 className="sub">Pregunta a tu IA</h2>
      {!envio ? (
        <>
          <div className="niveles envuelto">{PREGUNTAS.map((p) => <button key={p} className={p === pregunta ? 'chip on' : 'chip'} aria-pressed={p === pregunta} onClick={() => setPregunta(p)}>{p}</button>)}</div>
          <label className="campo-diario"><span>O escribe la tuya</span><textarea rows={2} maxLength={600} value={pregunta} onChange={(e) => setPregunta(e.target.value)} /></label>
          <button className="principal ancho" disabled={!pregunta.trim()} onClick={preparar}>Preparar la pregunta</button>
        </>
      ) : (
        <>
          <p className="meta">Esto es lo que saldría de aquí: dorsales, sin nombres de tu plantilla. He quitado las frases que hablan de salud. Borra lo que no quieras enviar.</p>
          <label className="campo-diario"><span>Datos del equipo</span><textarea rows={8} value={envio.hechos} onChange={(e) => setEnvio({ ...envio, hechos: e.target.value })} /></label>
          <label className="campo-diario"><span>Pregunta</span><textarea rows={2} value={envio.peticion} onChange={(e) => setEnvio({ ...envio, peticion: e.target.value })} /></label>
          {quien && <button className="principal ancho" disabled={esperando} onClick={() => void enviar()}>{esperando ? 'Pensando…' : `Enviar a ${quien === 'gemini' ? 'Gemini' : 'Jarvis'}`}</button>}
          <button className={quien ? 'secundario ancho' : 'principal ancho'} onClick={() => void copiar()}>Copiar para pegar en otra IA</button>
          {!quien && conectar && <button className="secundario ancho" onClick={conectar}>Conectar una IA para que conteste aquí</button>}
          <button className="ver-todas" onClick={() => { cancelado.current = true; setEsperando(false); setEnvio(null); }}>Volver</button>
        </>
      )}
      {aviso && <p className="aviso-copia" role="status">{aviso}</p>}
      {respuesta && <div className="respuesta-ia" role="status">{respuesta}<p className="meta">Es una sugerencia de la IA: compruébala antes de usarla.</p></div>}
    </section>
  );
}
