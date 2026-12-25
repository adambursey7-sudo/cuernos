// Pasar los datos entre el móvil y el ordenador. Con Chrome o Edge se elige una vez la carpeta de la nube donde el móvil guarda
// la copia y Horns avisa cuando hay una nueva. En cualquier navegador también se puede soltar el archivo encima.
import { useEffect, useState } from 'react';
import { leerCopia } from '../copia';
import { anotarCopia } from '../copiaFecha';
import { fotoAlmacen, reunirCopia, volcarCopia } from '../copiaTodo';
import { anotarTraida, dejarCopia, elegirCarpeta, hayCarpetas, leerCarpeta, masNueva, olvidarCarpeta, permiso, recordarCarpeta, yaTraida, type Archivo, type Carpeta } from '../carpeta/carpeta';
import { bajar } from '../exportar/bajar';
import { aplicarColores, leerColores } from '../temas';
import { textoDeFallo } from '../ui/aviso';

const cuando = (ms: number) => new Date(ms).toLocaleString('es-ES', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' });

export function CarpetaMovil({ cambiado }: { cambiado: () => void }) {
  const [carpeta, setCarpeta] = useState<Carpeta>();
  const [listo, setListo] = useState(false);
  const [nueva, setNueva] = useState<Archivo>();
  const [aviso, setAviso] = useState('');
  const [deshacer, setDeshacer] = useState<{ volver: () => void; igual: () => boolean } | null>(null);
  const [seguro, setSeguro] = useState(false);
  const [encima, setEncima] = useState(false);
  const [ocupado, setOcupado] = useState(false);

  const mirar = async (c: Carpeta) => { const a = await masNueva(c); setNueva(a); return a; };
  useEffect(() => {
    if (!hayCarpetas()) return;
    let vivo = true;
    void (async () => {
      const c = await leerCarpeta();
      if (!c || !vivo) return;
      setCarpeta(c);
      if (!(await permiso(c, false)) || !vivo) return;
      setListo(true);
      await mirar(c);
    })().catch(() => { if (vivo) setAviso('No encuentro la carpeta de antes. Elígela otra vez.'); });
    return () => { vivo = false; };
  }, []);

  const traer = async (a: Pick<Archivo, 'text'>, esCarpeta?: Archivo) => {
    try {
      const copia = leerCopia(await a.text());
      const antes = fotoAlmacen();
      const r = volcarCopia(copia);
      if (copia.colores) aplicarColores(copia.colores);
      if (r.bien && esCarpeta) anotarTraida(esCarpeta);
      setAviso(r.aviso);
      cambiado();
      // Foto de cómo queda: si después se apunta algo más, deshacer avisa antes de borrarlo.
      setSeguro(false);
      setDeshacer({ volver: antes.volver, igual: fotoAlmacen().igual });
    } catch (e) {
      setAviso(textoDeFallo(e, 'No se ha podido leer ese archivo.'));
    }
  };
  const con = async (f: () => Promise<void>) => {
    setOcupado(true);
    try { await f(); } catch (e) {
      // Cerrar el selector sin elegir no es un fallo.
      if (!(e instanceof DOMException && e.name === 'AbortError')) setAviso('No he podido usar esa carpeta. Comprueba que existe y que has dado permiso.');
    } finally { setOcupado(false); }
  };
  const elegir = () => con(async () => {
    const c = await elegirCarpeta();
    await recordarCarpeta(c);
    setCarpeta(c); setListo(true);
    setAviso((await mirar(c)) ? '' : 'Carpeta elegida. Aún no hay ninguna copia del móvil dentro.');
  });
  const abrirPermiso = () => con(async () => { if (carpeta && (await permiso(carpeta, true))) { setListo(true); await mirar(carpeta); } });
  const dejar = () => con(async () => {
    const { texto, resumen } = reunirCopia();
    await dejarCopia(carpeta!, texto);
    anotarCopia();
    setAviso(`Dejado para el móvil: ${resumen}. En el móvil: Más → Cargar copia, y elige el archivo que acaba en «ordenador».`);
  });
  const pendiente = nueva && !yaTraida(nueva);

  return (
    <section className={encima ? 'bloque-equipo carpeta-movil encima' : 'bloque-equipo carpeta-movil'} aria-label="Móvil y ordenador"
      onDragOver={(e) => { e.preventDefault(); setEncima(true); }} onDragLeave={() => setEncima(false)}
      onDrop={(e) => { e.preventDefault(); setEncima(false); const a = e.dataTransfer.files[0]; if (a) void traer(a); }}>
      <h2 className="sub">Móvil y ordenador</h2>
      {listo && carpeta ? (
        <>
          <p className="meta">Carpeta: <b>{carpeta.name}</b></p>
          {pendiente ? <p><b>Hay una copia nueva del móvil</b>, del {cuando(nueva.lastModified)}.</p> : <p className="meta">{nueva ? `Ya tienes la última copia del móvil, del ${cuando(nueva.lastModified)}.` : 'Todavía no hay copias del móvil en la carpeta.'}</p>}
          {nueva && <button className={pendiente ? 'principal ancho' : 'secundario ancho'} disabled={ocupado} onClick={() => void con(() => traer(nueva, nueva))}>{pendiente ? 'Traer lo del móvil' : 'Volver a traerla'}</button>}
          <div className="dos-botones">
            <button className="secundario" disabled={ocupado} onClick={() => void dejar()}>Dejar para el móvil</button>
            <button className="secundario" disabled={ocupado} onClick={() => void con(async () => { await mirar(carpeta); })}>Mirar otra vez</button>
          </div>
          <button className="ver-todas" onClick={() => void con(async () => { await olvidarCarpeta(); setCarpeta(undefined); setListo(false); setNueva(undefined); })}>Usar otra carpeta</button>
        </>
      ) : carpeta ? (
        <button className="principal ancho" disabled={ocupado} onClick={() => void abrirPermiso()}>Abrir la carpeta «{carpeta.name}»</button>
      ) : hayCarpetas() ? (
        <>
          <p className="meta">En el móvil, guarda la copia (Más → Guardar copia) en una carpeta tuya de OneDrive, Google Drive o iCloud. Aquí elige esa misma carpeta una vez y Horns te avisará cuando haya datos nuevos.</p>
          <button className="principal ancho" disabled={ocupado} onClick={() => void elegir()}>Elegir la carpeta</button>
        </>
      ) : <p className="meta">Este navegador no deja recordar una carpeta: con Chrome o Edge es más cómodo. Aquí puedes cargar el archivo a mano.</p>}
      <div className="copia">
        <label className="cargar">Cargar un archivo<input type="file" accept="application/json,.json" onChange={(e) => { const a = e.target.files?.[0]; e.target.value = ''; if (a) void traer(a); }} /></label>
        <button onClick={() => { const { texto, resumen } = reunirCopia(); bajar(texto, `horns-copia-${new Date().toISOString().slice(0, 10)}-ordenador.json`, 'application/json'); anotarCopia(); setAviso(`Copia descargada: ${resumen}.`); }}>Descargar copia</button>
      </div>
      <p className="meta">También puedes soltar el archivo encima. Al traer se juntan los dos: si cambiaste lo mismo en los dos sitios, gana lo que viene en el archivo. Lleva los nombres de la plantilla: usa una carpeta que solo veas tú.</p>
      {aviso && <p className="aviso-copia" role="status">{aviso}</p>}
      {deshacer && <button className="secundario" onClick={() => { if (!seguro && !deshacer.igual()) { setSeguro(true); setAviso('Has apuntado cosas después de traer la copia y se perderían. Si aun así quieres deshacer, pulsa otra vez.'); return; } deshacer.volver(); setDeshacer(null); setSeguro(false); aplicarColores(leerColores()); setAviso('Deshecho: todo está como antes de traer la copia.'); cambiado(); }}>{seguro ? 'Sí, deshacer y perder lo último' : 'Deshacer la carga'}</button>}
    </section>
  );
}
