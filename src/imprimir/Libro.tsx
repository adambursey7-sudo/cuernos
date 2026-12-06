// «Mi libro de jugadas»: las favoritas, una por folio, listas para imprimir o guardar en PDF desde el móvil.
import { useEffect, useState } from 'react';
import { flushSync } from 'react-dom';
import { todosLosSistemas } from '../sistemas/almacen';
import type { Nivel } from '../sistemas/tipos';
import { Papel } from './Ficha';
import './imprimir.css';

/** Folios que se pintan de golpe y de cuántos en cuántos llegan los demás: con cientos de favoritas, abrir el libro bloqueaba el móvil varios segundos. */
export const PRIMEROS_FOLIOS = 6;
export const LOTE_FOLIOS = 12;
export const siguienteLote = (pintados: number, total: number) => Math.min(total, pintados + LOTE_FOLIOS);

export function Libro({ ids, nivel, volver }: { ids: string[]; nivel: Nivel; volver: () => void }) {
  useEffect(() => {
    const tecla = (e: KeyboardEvent) => e.key === 'Escape' && volver();
    window.addEventListener('keydown', tecla);
    return () => window.removeEventListener('keydown', tecla);
  }, [volver]);
  const elegidas = new Set(ids);
  const jugadas = todosLosSistemas().filter((s) => elegidas.has(s.id));
  const [pintados, setPintados] = useState(PRIMEROS_FOLIOS);
  // Los demás folios llegan por tandas sin bloquear la pantalla.
  useEffect(() => {
    if (pintados >= jugadas.length) return;
    const t = setTimeout(() => setPintados((n) => siguienteLote(n, jugadas.length)), 30);
    return () => clearTimeout(t);
  }, [pintados, jugadas.length]);
  // Para imprimir hacen falta todos: se pintan de golpe antes de abrir la impresión (también con Ctrl+P).
  useEffect(() => {
    const todos = () => flushSync(() => setPintados(Infinity));
    window.addEventListener('beforeprint', todos);
    return () => window.removeEventListener('beforeprint', todos);
  }, []);
  const imprimir = () => { flushSync(() => setPintados(Infinity)); window.print(); };
  return (
    <section className="pantalla ficha-imprimir libro">
      <div className="no-imprimir ficha-barra">
        <button className="atras" onClick={volver} aria-label="Volver">‹</button>
        <button className="chip on" onClick={imprimir} disabled={jugadas.length === 0}>⎙ Imprimir o guardar PDF</button>
      </div>
      <h1 className="no-imprimir titulo">Mi libro</h1>
      {jugadas.length > 0 ? (
        <p className="no-imprimir meta">{jugadas.length} {jugadas.length === 1 ? 'jugada favorita' : 'jugadas favoritas'}, una por folio.</p>
      ) : (
        <div className="no-imprimir siguiente vacio-card">
          <b className="titulo-sig">Aún no hay jugadas en tu libro</b>
          <span className="meta">Marca con la estrella las jugadas que quieras tener en papel: cada una sale en un folio, lista para imprimir.</span>
          <button className="accion-sig suave" onClick={volver}>Elegir jugadas</button>
        </div>
      )}
      {jugadas.slice(0, pintados).map((s) => (
        <div key={s.id} className="libro-folio">
          <Papel s={s} nivel={nivel === 'minibasket' ? s.nivelMinimo : nivel} />
        </div>
      ))}
    </section>
  );
}
