// La enciclopedia de jugadas de punta a punta, como un entrenador en el móvil (390x844) y en el portátil (1280x800):
//  1. filtrar la Biblioteca por escuela (Europa / NBA), nivel y situación;
//  2. abrir una jugada, animarla (jugar, pausa, seguir, paso a paso, velocidad);
//  3. pegarle un vídeo de YouTube con su trozo, que se incrusta empezando y acabando donde toca, y sigue al recargar;
//  4. sin conexión: la jugada y la animación siguen; los vídeos dicen que necesitan internet.
// Capturas de cada pantalla en la carpeta de salida. Sale con código 1 si algo falla.
// Uso: `npm run e2e`. A mano: node scripts/e2e-biblioteca.mjs [url] [carpeta de capturas] (sin url, preview propio en 127.0.0.1:5175).
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { semilla } from './semilla-datos.mjs';
import { puertoLibre, elegirServidor, HOST, PUERTO } from './puerto-e2e.mjs';
const { chromium } = await import(pathToFileURL((process.env.PLAYWRIGHT_CORE ?? 'C:/dev/e2e-herramientas/node_modules/playwright-core') + '/index.mjs').href);
const [urlArgumento, salida = join(tmpdir(), 'horns-e2e-biblioteca')] = process.argv.slice(2);
const { url, propio } = elegirServidor(urlArgumento);
mkdirSync(salida, { recursive: true });

const contesta = () => fetch(url).then((r) => r.ok, () => false);
let servidor;
if (propio) {
  if (!(await puertoLibre(PUERTO, HOST))) {
    console.error(`El puerto ${PUERTO} ya está ocupado (¿otro vite preview o dev en marcha?). Páralo, o pasa su dirección a mano.`);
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

const resultados = [];
let fallo = false;
function comprobar(si, mensaje) { if (!si) throw new Error(mensaje); }

const nav = await chromium.launch({ channel: 'chrome', headless: true });
const VIDEO = 'https://www.youtube.com/watch?v=AbCdEfGhIjK';

async function probar(tam) {
  const movil = tam.width < 600;
  const ctx = await nav.newContext({ viewport: tam, deviceScaleFactor: 1, hasTouch: movil, isMobile: movil, serviceWorkers: 'block' });
  // Los vídeos no se cargan de verdad: se comprueba la dirección del marco (y así la prueba no depende de YouTube).
  await ctx.route(/youtube(-nocookie)?\.com|vimeo\.com|ytimg\.com/, (r) => r.fulfill({ status: 200, contentType: 'text/html; charset=utf-8', body: '<html><body style="background:#000;color:#fff">vídeo</body></html>' }));
  const p = await ctx.newPage();
  const errores = [];
  p.on('pageerror', (e) => errores.push(e.message));
  p.setDefaultTimeout(8000);
  const nombreTam = `${tam.width}`;
  const foto = (n) => p.screenshot({ path: join(salida, `biblioteca-${nombreTam}-${n}.png`), fullPage: false });
  const boton = (n, donde = p) => donde.getByRole('button', { name: n, exact: true }).first().click();
  async function flujo(nombre, pasos) {
    errores.length = 0;
    const t0 = Date.now();
    try {
      await pasos();
      comprobar(!(await p.getByText('No se ha podido abrir esta pantalla').count()), 'salió la pantalla de error');
      comprobar(errores.length === 0, `errores en la página: ${errores.join(' / ')}`);
      resultados.push(`OK  ${nombreTam} px · ${nombre} (${((Date.now() - t0) / 1000).toFixed(1)} s)`);
    } catch (e) {
      fallo = true;
      resultados.push(`MAL ${nombreTam} px · ${nombre}: ${e.message.split('\n')[0]}`);
      await foto(`fallo-${nombre.replace(/\W+/g, '-')}`);
    }
  }
  const cuenta = async () => Number(await p.locator('h1 .cuenta').innerText());
  const filtrar = async (grupo, opcion) => p.getByRole('group', { name: grupo }).getByRole('button', { name: opcion, exact: true }).click();

  await p.goto(url);
  await p.evaluate((s) => { localStorage.clear(); for (const [k, v] of Object.entries(s)) if (!k.startsWith('horns.favoritos')) localStorage.setItem(k, v); }, semilla(0, 12));
  await p.reload();
  await p.waitForSelector('nav.pestanas');

  await flujo('filtrar la biblioteca', async () => {
    await p.locator('nav.pestanas button', { hasText: 'Biblioteca' }).click();
    const todas = await cuenta();
    comprobar(todas >= 60, `la Biblioteca debería tener muchas jugadas y tiene ${todas}`);
    await p.waitForTimeout(600);
    await foto('1-lista');
    await boton('Filtros');
    await filtrar('Escuela', 'Europa');
    await filtrar('Situación', 'Jugada cantada');
    await foto('2-filtros');
    await boton('Ver resultados');
    const europa = await cuenta();
    comprobar(europa > 0 && europa < todas, `con «Europa + jugada cantada» salen ${europa} de ${todas}`);
    await p.locator('.tarjeta', { hasText: 'Cuernos Twist' }).waitFor();
    comprobar(!(await p.locator('.tarjeta', { hasText: 'Cuernos codo y mano a mano' }).count()), 'sale una jugada que no es europea');
    // Nivel: con «Infantil» no sale el Twist (es de júnior).
    await boton('Filtros · 2');
    await filtrar('Nivel del equipo', 'Infantil');
    await boton('Ver resultados');
    comprobar(!(await p.locator('.tarjeta', { hasText: 'Cuernos Twist' }).count()), 'con nivel infantil sale una jugada de júnior');
    // NBA y búsqueda por el nombre en inglés.
    await boton('Filtros · 3');
    await boton('Quitar todos');
    await filtrar('Escuela', 'NBA');
    await boton('Ver resultados');
    const nba = await cuenta();
    comprobar(nba > 0, 'con «NBA» no sale ninguna');
    await boton('Filtros · 1');
    await boton('Quitar todos');
    await boton('Ver resultados');
    await p.getByRole('searchbox').fill('horns twist');
    await p.locator('.tarjeta', { hasText: 'Cuernos Twist' }).waitFor();
    await foto('3-busqueda');
  });

  await flujo('abrir y animar', async () => {
    await p.locator('.tarjeta', { hasText: 'Cuernos Twist' }).first().click();
    await p.getByRole('heading', { name: 'Cuernos Twist' }).waitFor();
    await p.getByText('En inglés: Horns Twist').waitFor();
    for (const h of ['Puestos y espacios', 'Primera lectura', 'Segunda lectura', 'Cómo la para la defensa', 'Y qué hace el ataque entonces', 'Claves para enseñarla', 'Quién la hizo famosa', 'Fuentes', 'Vídeos'])
      await p.getByRole('heading', { name: h, exact: true }).waitFor();
    const numero = () => p.locator('.marcador .numero').innerText();
    comprobar((await numero()) === '1', 'no empieza en el paso 1');
    await boton('Siguiente');
    await p.waitForTimeout(1900);
    comprobar((await numero()) === '2', `«Siguiente» no pasa al paso 2 (${await numero()})`);
    await boton('Atrás');
    comprobar((await numero()) === '1', '«Atrás» no vuelve al paso 1');
    await p.getByRole('button', { name: /de velocidad/ }).click();
    comprobar((await p.getByRole('button', { name: /de velocidad/ }).innerText()) === '2×', 'la velocidad no cambia a 2×');
    await p.getByRole('button', { name: 'Ver la jugada entera' }).click();
    await p.getByRole('button', { name: 'Pausa' }).waitFor();
    await p.waitForTimeout(1300);
    await p.getByRole('button', { name: 'Pausa' }).click();
    await p.getByRole('button', { name: 'Seguir la jugada' }).waitFor();
    const enPausa = await numero();
    await p.waitForTimeout(600);
    comprobar((await numero()) === enPausa, 'en pausa la jugada sigue moviéndose');
    const transform = await p.locator('.pizarra g.jugador').first().getAttribute('transform');
    await foto('4-jugada-en-pausa');
    await p.getByRole('button', { name: 'Seguir la jugada' }).click();
    await p.waitForTimeout(500);
    comprobar((await p.locator('.pizarra g.jugador').first().getAttribute('transform')) !== transform || (await numero()) !== enPausa, 'al seguir no se mueve');
    // Espera al final de la jugada (6 pasos a 2×) y deja el botón listo para verla otra vez.
    await p.getByRole('button', { name: 'Ver la jugada entera' }).waitFor({ timeout: 10000 });
    comprobar((await numero()) === '6', `al acabar debería estar en el paso 6 (${await numero()})`);
    // Otra lectura con botón propio: la pizarra cambia a sus pasos y se puede jugar igual.
    await p.getByRole('tab', { name: 'Si cambian' }).click();
    comprobar((await p.getByRole('tab', { name: 'Si cambian' }).getAttribute('aria-selected')) === 'true', 'la lectura «Si cambian» no queda elegida');
    comprobar((await numero()) === '1', 'al cambiar de lectura no vuelve al paso 1');
    await boton('Siguiente');
    await p.waitForTimeout(1200);
    comprobar((await numero()) === '2', 'la otra lectura no avanza');
    await foto('4b-otra-lectura');
    await p.getByRole('tab', { name: 'Twist: segundo bloqueo por el otro lado' }).click();
  });

  await flujo('pegar un vídeo', async () => {
    await boton('+ Añadir vídeo de internet');
    await p.getByLabel('Enlace de YouTube o Vimeo').fill('esto no es un enlace');
    await boton('Guardar vídeo');
    await p.getByRole('alert').filter({ hasText: 'YouTube o de Vimeo' }).waitFor();
    await p.getByLabel('Enlace de YouTube o Vimeo').fill(VIDEO.replace('www.youtube.com/watch?v=', 'youtu.be/'));
    await p.getByLabel('Título (opcional)').fill('Twist en un partido');
    await p.getByLabel('Empieza en').fill('0:30');
    await p.getByLabel('Acaba en').fill('0:50');
    await boton('Guardar vídeo');
    const marco = p.locator('.video-marco iframe');
    await marco.waitFor();
    const src = await marco.getAttribute('src');
    comprobar(/youtube-nocookie\.com\/embed\/AbCdEfGhIjK\?/.test(src) && src.includes('start=30') && src.includes('end=50'), `el vídeo no empieza y acaba en el trozo: ${src}`);
    await p.getByText('Tuyo · 0:30–0:50').waitFor();
    await marco.scrollIntoViewIfNeeded();
    await foto('5-video');
    // Sigue ahí al volver a abrir la app.
    await p.reload();
    await p.waitForSelector('nav.pestanas');
    await p.locator('nav.pestanas button', { hasText: 'Biblioteca' }).click();
    await p.getByRole('searchbox').fill('twist');
    await p.locator('.tarjeta', { hasText: 'Cuernos Twist' }).first().click();
    await p.getByText('Twist en un partido').waitFor();
  });

  await flujo('sin conexión', async () => {
    await ctx.setOffline(true);
    await p.getByText('Los vídeos necesitan internet').waitFor();
    comprobar(await p.getByRole('button', { name: '▶ Ver' }).first().isDisabled(), 'sin conexión se puede intentar abrir el vídeo');
    await boton('Siguiente');
    await p.waitForTimeout(1900);
    comprobar((await p.locator('.marcador .numero').innerText()) === '2', 'sin conexión la animación no avanza');
    await p.getByText('Los vídeos necesitan internet').scrollIntoViewIfNeeded();
    await foto('6-sin-conexion');
    await ctx.setOffline(false);
    await p.getByText('Los vídeos necesitan internet').waitFor({ state: 'detached' });
    // Quitar el vídeo propio.
    await p.getByRole('button', { name: 'Quitar el vídeo Twist en un partido' }).click();
    comprobar(!(await p.getByText('Twist en un partido').count()), 'el vídeo no se quita');
  });
  await ctx.close();
}

await probar({ width: 390, height: 844 });
await probar({ width: 1280, height: 800 });
await nav.close();
pararServidor();
console.log(resultados.join('\n'));
console.log(`\nCapturas en ${salida}`);
if (fallo) { console.error('\nHay flujos que fallan.'); process.exit(1); }
console.log('Todos los flujos de la Biblioteca funcionan.');
