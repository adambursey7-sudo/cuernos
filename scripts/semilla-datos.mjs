// Datos de prueba grandes para las pruebas en el navegador (rendimiento, sin conexión, flujos). Todo inventado.
// En la versión compilada solo valen los usuarios de verdad (el acceso es de mentira y no sale del móvil).
import { readFileSync } from 'node:fs';
// Se toma el primer usuario de src/Acceso.tsx (o HORNS_USUARIO) para no repetir aquí ningún nombre.
const usuarioDeAcceso = () => readFileSync(new URL('../src/Acceso.tsx', import.meta.url), 'utf8').match(/USUARIOS[^{]*\{\s*(\w+):/)?.[1];
export const ACCESO = process.env.HORNS_USUARIO ?? usuarioDeAcceso() ?? 'prueba';

/** Datos de prueba inventados, con la forma con la que la app los guarda en localStorage. */
export function semilla(jugadas = 400, plantilla = 30, acceso = ACCESO) {
  const eq = 'e-prueba';
  const pos = ['Base', 'Escolta', 'Alero', 'Ala-pívot', 'Pívot'];
  const inicio = { 1: [75, 100], 2: [20, 80], 3: [130, 80], 4: [40, 30], 5: [110, 30] };
  const mios = Array.from({ length: jugadas }, (_, i) => ({
    id: `mio-prueba-${i}`, nombre: `Jugada de prueba ${i + 1}`, tipo: i % 5 === 4 ? 'defensa' : 'ataque', familia: ['ataque', 'parado', 'final', 'presion', 'defensa'][i % 5],
    nivelMinimo: ['minibasket', 'infantil', 'cadete', 'junior', 'senior'][i % 5], idea: 'Bloqueo directo y continuación', contra: 'Individual', lecturas: {}, errores: [], ejercicios: [], inicio, balon: '1',
    pasos: [
      { texto: 'El 1 bota hacia la derecha.', movimientos: [{ tipo: 'bote', jugador: '1', a: [100, 90] }, { tipo: 'corte', jugador: '4', a: [60, 60], por: [50, 45] }] },
      { texto: 'Pase al 4.', movimientos: [{ tipo: 'pase', de: '1', a: '4' }, { tipo: 'bloqueo', jugador: '5', a: [90, 70] }] },
    ],
  }));
  const jugadoras = Array.from({ length: plantilla }, (_, i) => ({
    id: `j-prueba-${i}`, equipoId: eq, nombre: `Ejemplo ${i + 1}`, numero: String(i + 4), posicion: pos[i % 5], fuertes: '', mejorar: '', forma: '', entrenar: '', notas: [],
  }));
  const ids = jugadoras.map((j) => j.id);
  const rotacion = [0, 1, 2, 3].map((c) => ids.slice((c * 5) % 25, (c * 5) % 25 + 5));
  return {
    'horns.acceso': acceso,
    'horns.intro.off': '1',
    'horns.equipoActivo': eq,
    'cuernos.mios': JSON.stringify(mios),
    'horns.diario': JSON.stringify({ equipos: [{ id: eq, nombre: 'Equipo de prueba', forma: '', virtudes: '', trabajar: '', como: '', rotacion }], jugadoras }),
    [`horns.favoritos.${eq}`]: JSON.stringify(['j:cuernos', ...mios.map((s) => `j:${s.id}`)]),
  };
}

