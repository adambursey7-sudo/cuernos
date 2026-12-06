// Sin conexión: abre la versión compilada una vez (el service worker guarda la app), corta la red, recarga y recorre las
// pantallas principales. Cada una debe verse (sin la pantalla de «No se ha podido abrir» ni errores) y lo guardado sin red
// debe seguir ahí tras recargar. Lo que necesita internet debe decirlo con un aviso claro.
// Uso: npm run build; npx vite preview --port 5175; node scripts/sin-conexion.mjs [url] [carpeta de capturas]
import { pathToFileURL } from 'node:url';
import { semilla } from './semilla-datos.mjs';
const { chromium } = await import(pathToFileURL((process.env.PLAYWRIGHT_CORE ?? 'C:/dev/e2e-herramientas/node_modules/playwright-core') + '/index.mjs').href);
const [url = 'http://localhost:5175/', salida] = process.argv.slice(2);

const tab = (n) => ({ tab: n });
const b = (n) => ({ b: n });
const t = (n) => ({ t: n });
// Pantallas a recorrer sin red; `aviso`: texto que debe salir porque esa parte necesita internet.
const RECORRIDOS = {
  hoy: [tab('Hoy')],
  'hoy-partido': [tab('Hoy'), b('Empezar partido')],
  biblioteca: [tab('Biblioteca')],
  sistema: [tab('Biblioteca'), { buscar: 'Cuernos' }, t('Cuernos')],
  'sistema-paso2': [tab('Biblioteca'), { buscar: 'Cuernos' }, t('Cuernos'), b('Siguiente')],
  'mi-libro': [tab('Biblioteca'), b('Favoritos'), b('Mi libro')],
  editor: [tab('Biblioteca'), b('+ Nueva')],
  'desde-video': [tab('Biblioteca'), b('▶ Desde vídeo')],
  ejercicios: [tab('Biblioteca'), b('Ejercicios')],
  'pedir-claude': [tab('Biblioteca'), b('Ejercicios'), b('Pedir a Claude')],
  recursos: [tab('Biblioteca'), b('Recursos')],
  sesiones: [tab('Sesiones')],
  'sesion-nueva': [tab('Sesiones'), t('+ Sesión de 90 minutos')],
  equipo: [tab('Equipo')],
  jugadora: [tab('Equipo'), t('Ejemplo 1')],
  'equipo-importar': [tab('Equipo'), b('Importar PDF o lista')],
  habilidades: [tab('Equipo'), b('Habilidades')],
  rotacion: [tab('Equipo'), b('Rotación')],
  diario: [tab('Equipo'), b('Diario')],
  temporada: [tab('Equipo'), b('Temporada')],
  cifras: [tab('Equipo'), b('Cifras')],
  mas: [tab('Más')],
  bandeja: [tab('Más'), t('Bandeja de entrada')],
  conexiones: [tab('Más'), t('Conexiones y exportar')],
};

async function pulsar(p, paso) {
  if (paso.tab) return p.locator('nav.pestanas button', { hasText: paso.tab }).click({ timeout: 5000 });
  if (paso.b) return p.getByRole('button', { name: paso.b, exact: true }).or(p.getByRole('tab', { name: paso.b, exact: true })).first().click({ timeout: 5000 });
  if (paso.buscar !== undefined) return p.getByRole('searchbox').fill(paso.buscar, { timeout: 5000 });
  if (paso.t) return p.locator('main button:visible, [role=dialog] button:visible', { hasText: paso.t }).first().click({ timeout: 5000 });
  return p.locator(paso.css).first().click({ timeout: 5000 });
}

/** Un PDF mínimo hecho a mano con dos líneas de plantilla (nombres inventados). */
function pdfDePrueba() {
  const flujo = 'BT /F1 12 Tf 20 150 Td (4 Ejemplo Uno Base) Tj 0 -20 Td (7 Ejemplo Dos Alero) Tj ET';
  const objetos = [
    '<< /Type /Catalog /Pages 2 0 R >>',
    '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
    '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 300 200] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>',
    `<< /Length ${flujo.length} >>\nstream\n${flujo}\nendstream`,
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>',
  ];
  let pdf = '%PDF-1.4\n';
  const sitios = objetos.map((o, i) => { const at = pdf.length; pdf += `${i + 1} 0 obj\n${o}\nendobj\n`; return at; });
  const xref = pdf.length;
  pdf += `xref\n0 ${objetos.length + 1}\n0000000000 65535 f \n${sitios.map((n) => `${String(n).padStart(10, '0')} 00000 n \n`).join('')}`;
  pdf += `trailer\n<< /Size ${objetos.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`;
  return Buffer.from(pdf, 'latin1');
}

const nav = await chromium.launch({ channel: 'chrome', headless: true });
const ctx = await nav.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, hasTouch: true, isMobile: true });
const p = await ctx.newPage();
const errores = [];
p.on('pageerror', (e) => errores.push(e.message));
p.on('console', (m) => { if (m.type() === 'error') errores.push(m.text().slice(0, 200)); });
const fallos = [];
const resultado = {};

// 1. Con red: se abre una vez, se llena con datos y se espera a que el service worker controle la página con todo guardado.
await p.goto(url);
await p.evaluate((s) => { localStorage.clear(); for (const [k, v] of Object.entries(s)) localStorage.setItem(k, v); }, semilla(40, 14));
await p.evaluate(async () => { await navigator.serviceWorker.ready; });
await p.reload();
await p.waitForFunction(() => !!navigator.serviceWorker.controller, null, { timeout: 30000 });
await p.waitForSelector('nav.pestanas');
await p.waitForTimeout(500);

// 2. Sin red: recargar y recorrer.
await ctx.setOffline(true);
for (const [nombre, pasos] of Object.entries(RECORRIDOS)) {
  errores.length = 0;
  let r = 'bien';
  try {
    await p.reload({ timeout: 15000 });
    await p.waitForSelector('nav.pestanas', { timeout: 10000 });
    for (const paso of pasos) { await pulsar(p, paso); await p.waitForTimeout(250); }
    await p.waitForTimeout(400);
    const texto = await p.locator('body').innerText();
    if (/No se ha podido abrir/i.test(texto)) r = 'pantalla de error';
    else if ((await p.locator('main').innerText()).trim().length < 20) r = 'pantalla en blanco';
    else if (!/Sin conexión/i.test(texto)) r = 'sin el aviso de «Sin conexión»';
  } catch (e) {
    r = `no se pudo: ${e.message.split('\n')[0].slice(0, 120)}`;
  }
  if (errores.length) r += ` | errores: ${errores.slice(0, 2).join(' / ')}`;
  if (salida) await p.screenshot({ path: `${salida}/sin-red-${nombre}.png` });
  resultado[nombre] = r;
  if (r !== 'bien') fallos.push(`${nombre}: ${r}`);
}

// 3. Lo guardado sin red sigue ahí al recargar (sin red): una estrella nueva en la Biblioteca.
try {
  await p.reload();
  await p.waitForSelector('nav.pestanas');
  await pulsar(p, tab('Biblioteca'));
  await p.getByRole('searchbox').fill('Princeton');
  await p.getByRole('button', { name: 'Favorito: Ataque Princeton', exact: true }).click();
  await p.reload();
  await p.waitForSelector('nav.pestanas');
  await pulsar(p, tab('Biblioteca'));
  await p.getByRole('searchbox').fill('Princeton');
  const puesta = await p.getByRole('button', { name: 'Favorito: Ataque Princeton', exact: true }).getAttribute('aria-pressed');
  resultado['guardar sin red'] = puesta === 'true' ? 'bien' : 'la estrella no se guardó';
  if (puesta !== 'true') fallos.push('guardar sin red: la estrella no se guardó');
} catch (e) {
  resultado['guardar sin red'] = `no se pudo: ${e.message.split('\n')[0]}`;
  fallos.push(resultado['guardar sin red']);
}

// 4. Importar la plantilla desde un PDF sin red (pdf.js y su trabajador deben estar guardados por el service worker).
try {
  await p.reload();
  await p.waitForSelector('nav.pestanas');
  await pulsar(p, tab('Equipo'));
  await pulsar(p, b('Importar PDF o lista'));
  await p.locator('input[type=file]').setInputFiles({ name: 'plantilla.pdf', mimeType: 'application/pdf', buffer: pdfDePrueba() });
  await p.waitForFunction(() => /Ejemplo Dos/.test(document.querySelector('main textarea')?.value ?? ''), null, { timeout: 15000 });
  resultado['importar PDF sin red'] = 'bien';
} catch (e) {
  const aviso = await p.locator('main').innerText().catch(() => '');
  resultado['importar PDF sin red'] = `no se leyó: ${(aviso.match(/No he podido[^\n]*/) ?? [e.message.split('\n')[0]])[0]}`;
  fallos.push(resultado['importar PDF sin red']);
}
if (salida) await p.screenshot({ path: `${salida}/sin-red-importar-pdf.png` });

await nav.close();
for (const [k, v] of Object.entries(resultado)) console.log(`${v === 'bien' ? 'OK ' : 'MAL'} ${k}: ${v}`);
if (fallos.length) { console.error(`\n${fallos.length} fallos sin conexión`); process.exit(1); }
console.log('\nTodo funciona sin conexión.');
