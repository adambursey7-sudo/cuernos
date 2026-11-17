// Ficha para imprimir de un sistema (3.2, opción A elegida por Adam): un folio con los pasos en miniatura, la idea, la lectura y los errores.
// En pantalla se ve el folio tal y como saldrá; en papel desaparece todo lo demás (ver imprimir.css).
import { useEffect } from 'react';
import { Pista } from '../pizarra/Pista';
import { NIVELES, type Nivel, type Sistema } from '../sistemas/tipos';
import './imprimir.css';

export function Ficha({ s, nivel, volver }: { s: Sistema; nivel: Nivel; volver: () => void }) {
  useEffect(() => {
    const tecla = (e: KeyboardEvent) => e.key === 'Escape' && volver();
    window.addEventListener('keydown', tecla);
    return () => window.removeEventListener('keydown', tecla);
  }, [volver]);

  return (
    <section className="pantalla ficha-imprimir">
      <div className="no-imprimir ficha-barra">
        <button className="atras" onClick={volver} aria-label="Volver">‹</button>
        <button className="chip on" onClick={() => window.print()}>⎙ Imprimir o guardar PDF</button>
      </div>

      <Papel s={s} nivel={nivel} />
    </section>
  );
}

/** El folio de una jugada: sirve para la ficha suelta y para cada página de «Mi libro de jugadas». */
export function Papel({ s, nivel }: { s: Sistema; nivel: Nivel }) {
  const nombreNivel = NIVELES.find((n) => n.id === nivel)!.nombre;
  const lectura = s.lecturas[nivel];
  const desde = NIVELES.find((n) => n.id === s.nivelMinimo)!.nombre;
  return (
    <article className="papel">
      <header>
        <h1>{s.nombre}</h1>
        <p>{s.tipo === 'ataque' ? 'Ataque' : 'Defensa'} contra defensa {s.contra} · desde {desde}</p>
        {s.borrador && <p className="papel-aviso">Borrador: falta que el entrenador lo confirme.</p>}
      </header>

      <div className="papel-pasos">
        {s.pasos.map((p, i) => (
          <figure key={i}>
            <Pista sistema={s} t={i + 0.01} />
            <figcaption>
              <b>Paso {i + 1}</b>
              {p.texto}
            </figcaption>
          </figure>
        ))}
      </div>

      <h2>Idea</h2>
      <p>{s.idea}</p>
      {s.noUsar && s.noUsar.length > 0 && (
        <>
          <h2>Cuándo no usarlo</h2>
          <ul>{s.noUsar.map((e) => <li key={e}>{e}</li>)}</ul>
        </>
      )}
      {lectura && (
        <>
          <h2>Lectura en {nombreNivel.toLowerCase()}</h2>
          <p>{lectura}</p>
        </>
      )}
      <div className="papel-columnas">
        <div>
          <h2>Errores típicos</h2>
          <ul>{s.errores.map((e) => <li key={e}>{e}</li>)}</ul>
        </div>
        <div>
          <h2>Ejercicios</h2>
          <ul>{s.ejercicios.map((e) => <li key={e}>{e}</li>)}</ul>
        </div>
      </div>
      <footer>Horns · {new Date().toLocaleDateString('es-ES')}</footer>
    </article>
  );
}
