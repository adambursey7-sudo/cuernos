// «Mi libro de jugadas»: las favoritas, una por folio, listas para imprimir o guardar en PDF desde el móvil.
import { useEffect } from 'react';
import { todosLosSistemas } from '../sistemas/almacen';
import type { Nivel } from '../sistemas/tipos';
import { Papel } from './Ficha';
import './imprimir.css';

export function Libro({ ids, nivel, volver }: { ids: string[]; nivel: Nivel; volver: () => void }) {
  useEffect(() => {
    const tecla = (e: KeyboardEvent) => e.key === 'Escape' && volver();
    window.addEventListener('keydown', tecla);
    return () => window.removeEventListener('keydown', tecla);
  }, [volver]);
  const jugadas = todosLosSistemas().filter((s) => ids.includes(s.id));
  return (
    <section className="pantalla ficha-imprimir libro">
      <div className="no-imprimir ficha-barra">
        <button className="atras" onClick={volver} aria-label="Volver">‹</button>
        <button className="chip on" onClick={() => window.print()} disabled={jugadas.length === 0}>⎙ Imprimir o guardar PDF</button>
      </div>
      <p className="no-imprimir meta">Mi libro de jugadas: {jugadas.length} {jugadas.length === 1 ? 'jugada' : 'jugadas'}, una por folio.</p>
      {jugadas.map((s) => (
        <div key={s.id} className="libro-folio">
          <Papel s={s} nivel={nivel === 'minibasket' ? s.nivelMinimo : nivel} />
        </div>
      ))}
    </section>
  );
}
