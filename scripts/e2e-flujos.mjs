// Flujos principales de punta a punta, tocando la app como lo haría un entrenador en el móvil (390x844):
//  1. dibujar una jugada en el editor y guardarla;
//  2. encontrarla en la Biblioteca, marcarla con la estrella y verla en «Mi libro»;
//  3. jugar un partido en directo: crear la temporada y el partido, empezar, cambios y marcador;
//  4. la rotación: cambiar quién juega un cuarto, ver los minutos y que se guarda.
// Cada vez empieza con la app vacía (solo una plantilla inventada), así se puede repetir. Sale con código 1 si algo falla.
// Uso: `npm run e2e` (compila y prueba). A mano: node scripts/e2e-flujos.mjs [url] [carpeta de capturas]. Sin url
// arranca su propio `vite preview` en 127.0.0.1:5175 con lo compilado en dist/ (y se para si el puerto ya está cogido).
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { semilla } from './semilla-datos.mjs';
import { puertoLibre, elegirServidor, HOST, PUERTO } from './puerto-e2e.mjs';
const { chromium } = await import(pathToFileURL((process.env.PLAYWRIGHT_CORE ?? 'C:/dev/e2e-herramientas/node_modules/playwright-core') + '/index.mjs').href);
const [urlArgumento, salida = join(tmpdir(), 'horns-e2e')] = process.argv.slice(2);
const { url, propio } = elegirServidor(urlArgumento);
mkdirSync(salida, { recursive: true });

// Servidor: sin dirección, siempre uno propio de NUESTRA versión compilada. Si el puerto ya está cogido (por ejemplo por
// el preview de otra carpeta de trabajo) se para: si no, se probarían sus archivos. Con dirección, ese servidor tal cual.
const contesta = () => fetch(url).then((r) => r.ok, () => false);
let servidor;
if (propio) {
  if (!(await puertoLibre(PUERTO, HOST))) {
    console.error(`El puerto ${PUERTO} ya está ocupado (¿otro vite preview o dev en marcha?). Páralo, o pasa su dirección a mano si de verdad quieres probar ese servidor: node scripts/e2e-flujos.mjs http://${HOST}:${PUERTO}/`);
    process.exit(1);
  }
  const raiz = new URL('..', import.meta.url);
  if (!existsSync(new URL('dist/index.html', raiz))) { console.error('No hay versión compilada: ejecuta antes `npm run build` (o `npm run e2e`).'); process.exit(1); }
  servidor = spawn(process.execPath, ['node_modules/vite/bin/vite.js', 'preview', '--host', HOST, '--port', String(PUERTO), '--strictPort'], { stdio: 'ignore', cwd: raiz });
  for (let i = 0; i < 50 && !(await contesta()); i++) await new Promise((r) => setTimeout(r, 200));
  if (!(await contesta())) { servidor.kill(); console.error(`No arranca vite preview en ${url}`); process.exit(1); }
} else if (!(await contesta())) {
  console.error(`No contesta nadie en ${url}.`);
  process.exit(1);
}
const pararServidor = () => { servidor?.kill(); };
process.on('exit', pararServidor);

const NOMBRE = 'Jugada e2e';
const resultados = [];
let fallo = false;

/** Comprueba algo; si no se cumple, lanza con el mensaje. */
function comprobar(si, mensaje) { if (!si) throw new Error(mensaje); }

const nav = await chromium.launch({ channel: 'chrome', headless: true });
const ctx = await nav.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, hasTouch: true, isMobile: true, serviceWorkers: 'block' });
const p = await ctx.newPage();
const errores = [];
p.on('pageerror', (e) => errores.push(e.message));
p.setDefaultTimeout(8000);

async function flujo(nombre, pasos) {
  errores.length = 0;
  const t0 = Date.now();
  try {
    await pasos();
    comprobar(!(await p.getByText('No se ha podido abrir esta pantalla').count()), 'salió la pantalla de error');
    comprobar(errores.length === 0, `errores en la página: ${errores.join(' / ')}`);
    resultados.push(`OK  ${nombre} (${((Date.now() - t0) / 1000).toFixed(1)} s)`);
  } catch (e) {
    fallo = true;
    resultados.push(`MAL ${nombre}: ${e.message.split('\n')[0]}`);
  }
  await p.screenshot({ path: join(salida, `e2e-${nombre.replace(/\W+/g, '-')}.png`) });
}

const pestana = (n) => p.locator('nav.pestanas button', { hasText: n }).click();
const boton = (n, donde = p) => donde.getByRole('button', { name: n, exact: true }).or(donde.getByRole('tab', { name: n, exact: true })).first().click();

// Con la app vacía y una plantilla de 12 jugadoras (sin jugadas propias): lo demás se hace tocando.
await p.goto(url);
await p.evaluate((s) => { localStorage.clear(); for (const [k, v] of Object.entries(s)) if (!k.startsWith('horns.favoritos')) localStorage.setItem(k, v); }, semilla(0, 12));
await p.reload();
await p.waitForSelector('nav.pestanas');

await flujo('crear jugada', async () => {
  await pestana('Biblioteca');
  await boton('+ Nueva');
  await p.getByRole('textbox', { name: 'Nombre de la jugada' }).fill(NOMBRE);
  await boton('Empezar pasos');
  // Arrastrar al 1 con el dedo hasta la esquina: sale un movimiento (bote, porque lleva el balón).
  const uno = p.locator('.editor svg.pista g.jugador', { hasText: /^1$/ }).first();
  const caja = await uno.boundingBox();
  comprobar(caja, 'no veo al jugador 1 en la pizarra');
  const x = caja.x + caja.width / 2, y = caja.y + caja.height / 2;
  await p.mouse.move(x, y);
  await p.mouse.down();
  for (let i = 1; i <= 10; i++) await p.mouse.move(x + 9 * i, y - 7 * i);
  await p.mouse.up();
  await p.getByRole('textbox', { name: 'Explicación del paso' }).fill('El 1 bota hacia el ala');
  await boton('Guardar jugada');
  // Al guardar se abre la jugada.
  await p.getByRole('heading', { name: NOMBRE }).waitFor();
});

await flujo('biblioteca y mi libro', async () => {
  await pestana('Biblioteca');
  await p.getByRole('searchbox').fill('e2e');
  await p.locator('main .tarjeta', { hasText: NOMBRE }).waitFor();
  await boton(`Favorito: ${NOMBRE}`);
  comprobar(await p.getByRole('button', { name: `Favorito: ${NOMBRE}`, exact: true }).getAttribute('aria-pressed') === 'true', 'la estrella no se queda puesta');
  await p.getByRole('searchbox').fill('');
  await boton('Favoritos');
  await boton('Mi libro');
  await p.locator('.libro-folio', { hasText: NOMBRE }).waitFor();
  const folios = await p.locator('.libro-folio').count();
  comprobar(folios === 1, `Mi libro debería tener 1 folio y tiene ${folios}`);
  // Sigue ahí al volver a abrir la app.
  await p.reload();
  await p.waitForSelector('nav.pestanas');
  await pestana('Biblioteca');
  await boton('Favoritos');
  await p.locator('main .tarjeta', { hasText: NOMBRE }).waitFor();
});

await flujo('partido en directo', async () => {
  await pestana('Hoy');
  await boton('Empezar partido');
  // Sin partido apuntado, lleva al calendario de hoy: se crea la temporada y se apunta el partido.
  await boton('Crear la temporada');
  await p.getByRole('button', { name: '＋ Partido', exact: true }).first().click();
  await p.getByPlaceholder('Ejemplo CB').fill('Rival e2e');
  await boton('Empezar partido en directo');
  const vivo = p.getByRole('dialog', { name: 'Partido en directo' });
  await vivo.waitFor();
  // Empieza el reloj.
  await boton('Empezar', vivo);
  await vivo.getByRole('button', { name: 'Parar', exact: true }).waitFor();
  // Canasta de 2 de la primera en pista y triple del rival.
  const enPista = vivo.locator('.vivo-pista button.jug');
  comprobar(await enPista.count() === 5, `debería haber 5 en pista y hay ${await enPista.count()}`);
  await enPista.first().click();
  await boton('+2', vivo);
  const sinLugar = p.getByRole('button', { name: 'Sin lugar', exact: true });
  if (await sinLugar.count()) await sinLugar.click();
  await boton('Rival suma 3', vivo);
  await vivo.getByLabel('Nosotros 2').waitFor();
  await vivo.getByLabel('Rival 3').waitFor();
  // Cambio: una del banquillo entra por la segunda en pista.
  const sale = (await enPista.nth(1).locator('.dorsal').innerText()).trim();
  const banco = vivo.locator('.vivo-banquillo button.ban').first();
  const entra = (await banco.locator('b').innerText()).trim();
  await banco.click();
  await enPista.nth(1).click();
  const dorsales = await enPista.locator('.dorsal').allInnerTexts();
  comprobar(dorsales.includes(entra) && !dorsales.includes(sale), `el cambio no se hizo: en pista ${dorsales.join(',')}, entra ${entra}, sale ${sale}`);
  await boton('Parar', vivo);
  await boton('Siguiente cuarto', vivo);
  await boton('Terminar', vivo);
  await boton('¿Terminar? Sí', vivo);
  const resumen = p.getByRole('dialog', { name: 'Resumen del partido' });
  await resumen.waitFor();
  comprobar(/2\D+3/.test(await resumen.getByRole('region', { name: 'Resultado final' }).or(resumen.locator('.resumen-marcador')).first().innerText()), 'el resultado final no es 2-3');
  await boton('Hecho', resumen);
});

await flujo('rotacion', async () => {
  await p.reload();
  await p.waitForSelector('nav.pestanas');
  await pestana('Equipo');
  await boton('Rotación');
  const tabla = p.getByRole('table', { name: 'Rotación por cuartos' });
  await tabla.waitFor();
  // «Repartir» llena los cuatro cuartos con cinco en pista.
  await p.getByRole('button', { name: /^Repartir/ }).click();
  const pie = () => tabla.locator('.rot-pie [role=cell]').allInnerTexts();
  comprobar((await pie()).every((t) => t === '5/5'), `tras repartir, los cuartos no tienen 5 en pista: ${(await pie()).join(' ')}`);
  // Quitar a una del primer cuarto: sus minutos bajan 10 y avisa de que el cuarto se queda con 4.
  const casilla = tabla.getByRole('button', { name: /cuarto 1: juega$/ }).first();
  const nombre = (await casilla.getAttribute('aria-label')).replace(/, cuarto 1.*/, '');
  const fila = tabla.getByRole('row').filter({ has: p.getByRole('button', { name: `${nombre}, cuarto 1: juega`, exact: true }) });
  const minAntes = Number(await fila.locator('[role=cell].chip').innerText());
  await casilla.click();
  const filaDespues = tabla.getByRole('row').filter({ has: p.getByRole('button', { name: `${nombre}, cuarto 1: banquillo`, exact: true }) });
  const minDespues = Number(await filaDespues.locator('[role=cell].chip').innerText());
  comprobar(minDespues === minAntes - 10, `los minutos de ${nombre} no bajan 10 (${minAntes} → ${minDespues})`);
  comprobar((await pie())[0] === '4/5', `el primer cuarto debería quedarse con 4 (${(await pie())[0]})`);
  await p.getByRole('status').filter({ hasText: 'no tienen 5 en pista' }).waitFor();
  // Se guarda: al volver a abrir la app sigue igual.
  await p.reload();
  await p.waitForSelector('nav.pestanas');
  await pestana('Equipo');
  await boton('Rotación');
  await p.getByRole('button', { name: `${nombre}, cuarto 1: banquillo`, exact: true }).waitFor();
  comprobar((await pie())[0] === '4/5', 'la rotación no se guardó');
});

await nav.close();
pararServidor();
console.log(resultados.join('\n'));
console.log(`\nCapturas en ${salida}`);
if (fallo) { console.error('\nHay flujos que fallan.'); process.exit(1); }
console.log('Todos los flujos funcionan.');
