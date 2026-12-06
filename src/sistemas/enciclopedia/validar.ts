// Comprobaciones de una animación: que se pueda jugar de verdad. Las usan las pruebas y sirven al escribir fichas nuevas.
//  - todo dentro de la media pista;
//  - el balón siempre en manos de alguien o volando en un pase: solo pasa quien lo tiene, un pase por paso,
//    solo bota quien lo tiene y quien lo tiene no anda sin botar (eso sería pasos) ni bloquea;
//  - nadie se monta encima de otro (a menos de 4 dm) en ningún momento.
import { foto, inicios, JUGADORES } from '../../pizarra/animar';
import type { Jugador, Punto, Sistema } from '../tipos';

const dentro = ([x, y]: Punto) => Number.isFinite(x) && Number.isFinite(y) && x >= 0 && x <= 150 && y >= 0 && y <= 140;
export const SEPARACION_MINIMA = 4;

export function problemasDeAnimacion(s: Sistema): string[] {
  const mal: string[] = [];
  const quienes: Jugador[] = s.visibles ?? JUGADORES;
  for (const j of JUGADORES) if (!dentro(s.inicio[j])) mal.push(`${j} empieza fuera de la pista`);
  const marcas = inicios(s);
  s.pasos.forEach((p, i) => {
    const n = `paso ${i + 1}`;
    const tiene = marcas[i].balon;
    const pases = p.movimientos.filter((m) => m.tipo === 'pase');
    for (const m of p.movimientos) {
      if (m.tipo === 'pase') {
        if (!JUGADORES.includes(m.de) || !JUGADORES.includes(m.a)) mal.push(`${n}: pase con un jugador que no existe`);
        if (m.de === m.a) mal.push(`${n}: ${m.de} se pasa a sí mismo`);
        continue;
      }
      if (!JUGADORES.includes(m.jugador)) mal.push(`${n}: mueve a un jugador que no existe`);
      for (const q of m.por ? [m.a, m.por] : [m.a]) if (!dentro(q)) mal.push(`${n}: ${m.jugador} sale de la pista`);
    }
    const quienMueve = p.movimientos.flatMap((m) => (m.tipo === 'pase' ? [] : [m.jugador]));
    if (new Set(quienMueve).size !== quienMueve.length) mal.push(`${n}: un jugador tiene dos movimientos`);
    if (s.sinBalon) return;
    if (pases.length > 1) mal.push(`${n}: dos pases en el mismo paso (sepáralos)`);
    const pase = pases[0];
    if (pase && pase.tipo === 'pase' && pase.de !== tiene) mal.push(`${n}: pasa ${pase.de} pero el balón lo tiene ${tiene}`);
    for (const m of p.movimientos) {
      if (m.tipo === 'pase') continue;
      if (m.tipo === 'bote' && m.jugador !== tiene) mal.push(`${n}: bota ${m.jugador} sin tener el balón`);
      if (m.tipo === 'bote' && pase) mal.push(`${n}: bote y pase en el mismo paso (sepáralos)`);
      if (m.jugador === tiene && !pase && m.tipo !== 'bote') mal.push(`${n}: ${tiene} se mueve con el balón sin botar`);
    }
  });
  // Separación: se mira cada décima de paso.
  for (let t = 0; t <= s.pasos.length + 1e-9; t += 0.1) {
    const f = foto(s, t).jugadores;
    for (const a of quienes) for (const b of quienes) {
      if (a >= b) continue;
      const d = Math.hypot(f[a][0] - f[b][0], f[a][1] - f[b][1]);
      if (d < SEPARACION_MINIMA) { mal.push(`${a} y ${b} se montan (${d.toFixed(1)} dm) en t=${t.toFixed(1)}`); break; }
    }
  }
  return [...new Set(mal)];
}
