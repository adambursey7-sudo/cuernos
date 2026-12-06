// Rendimiento en un móvil lento: CPU 4 veces más lenta y red «4G lenta» (como el ajuste de Chrome) sobre la versión compilada
// (`npm run build` y `npx vite preview --port 5175`). Llena la app con muchos datos (cientos de jugadas propias, todas en
// favoritas, un equipo de 30) tal como los guarda la app en el móvil, y mide la primera carga y lo que tarda cada pantalla.
// Uso: PLAYWRIGHT_CORE=<ruta>/playwright-core node scripts/rendimiento.mjs <url> <salida> [jugadas=400]
import { writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
const { chromium } = await import(pathToFileURL((process.env.PLAYWRIGHT_CORE ?? 'C:/dev/e2e-herramientas/node_modules/playwright-core') + '/index.mjs').href);
const [url = 'http://localhost:5175/', salida = '.', n = '400'] = process.argv.slice(2);
const JUGADAS = Number(n);
import { ACCESO, semilla as semillaBase } from './semilla-datos.mjs';
const semilla = () => semillaBase(JUGADAS);

const quieta = (p) => p.evaluate(() => new Promise((res) => {
  const t0 = performance.now();
  let ultimo = t0;
  const ob = new MutationObserver(() => { ultimo = performance.now(); });
  ob.observe(document.body, { childList: true, subtree: true, characterData: true, attributes: true });
  const mirar = () => {
    const ahora = performance.now();
    // Mientras se vea un esqueleto (pantalla que aún llega por la red) no está quieta.
    if (document.querySelector('.esq, .esqueleto')) ultimo = ahora;
    if (ahora - ultimo >= 500 || ahora - t0 > 30000) { ob.disconnect(); res(Math.round(ultimo - t0)); } else setTimeout(mirar, 50);
  };
  setTimeout(mirar, 50);
}));

const largas = (p) => p.evaluate(() => (window.__largas ?? []).splice(0));
const resumenLargas = (l) => ({ largas: l.length, bloqueo: l.reduce((s, d) => s + Math.max(0, d - 50), 0), maxima: Math.max(0, ...l) });

async function abrir(nav, { lento = true, datos = true } = {}) {
  const ctx = await nav.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true, serviceWorkers: 'block' });
  const p = await ctx.newPage();
  const errores = [];
  p.on('pageerror', (e) => errores.push(e.message));
  const s = datos ? semilla() : { 'horns.acceso': ACCESO, 'horns.intro.off': '1' };
  await p.addInitScript((s) => {
    if (!sessionStorage.getItem('sembrado')) { for (const [k, v] of Object.entries(s)) localStorage.setItem(k, v); sessionStorage.setItem('sembrado', '1'); }
    window.__largas = [];
    try { new PerformanceObserver((l) => { for (const e of l.getEntries()) window.__largas.push(Math.round(e.duration)); }).observe({ type: 'longtask', buffered: true }); } catch {}
  }, s);
  const cdp = await ctx.newCDPSession(p);
  if (lento) {
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
    await cdp.send('Network.enable');
    // «4G lenta» de Chrome: 562,5 ms de latencia, 1,6 Mbit/s de bajada y 750 kbit/s de subida (con el 0,9 que aplica DevTools).
    await cdp.send('Network.emulateNetworkConditions', { offline: false, latency: 562.5, downloadThroughput: (1.6 * 1024 * 1024) / 8 * 0.9, uploadThroughput: (750 * 1024) / 8 * 0.9 });
  }
  return { ctx, p, errores };
}

async function pulsar(p, paso) {
  if (paso.tab) return p.locator('nav.pestanas button', { hasText: paso.tab }).click({ timeout: 30000 });
  if (paso.b) return p.getByRole('button', { name: paso.b, exact: true }).or(p.getByRole('tab', { name: paso.b, exact: true })).first().click({ timeout: 30000 });
  if (paso.buscar !== undefined) return p.getByRole('searchbox').pressSequentially(paso.buscar, { delay: 120, timeout: 30000 });
  return p.locator(paso.css).first().click({ timeout: 30000 });
}

const RECORRIDOS = {
  biblioteca: [{ tab: 'Biblioteca' }],
  'biblioteca-buscar': [{ tab: 'Biblioteca' }, { buscar: 'prueba 1' }],
  'biblioteca-abrir-grupo': [{ tab: 'Biblioteca' }, { css: 'details.grupo-jugadas > summary' }],
  'biblioteca-favorito': [{ tab: 'Biblioteca' }, { css: 'details.grupo-jugadas > summary' }, { b: 'Favorito: Jugada de prueba 1' }],
  'mi-libro': [{ tab: 'Biblioteca' }, { b: 'Favoritos' }, { b: 'Mi libro', espera: '.libro-folio' }],
  ejercicios: [{ tab: 'Biblioteca' }, { b: 'Ejercicios' }],
  'sesion-nueva': [{ tab: 'Sesiones' }, { css: 'main button:has-text("+ Sesión de 90 minutos")' }, { b: '+ Añadir ejercicio' }],
  equipo: [{ tab: 'Equipo' }],
  rotacion: [{ tab: 'Equipo' }, { b: 'Rotación' }],
  sesiones: [{ tab: 'Sesiones' }],
  mas: [{ tab: 'Más' }],
};

const nav = await chromium.launch({ channel: 'chrome', headless: true });
const informe = { url, jugadas: JUGADAS, carga: {}, pantallas: {} };

// Primera carga en frío (sin caché ni service worker): hasta ver el menú de abajo y hasta que la página se queda quieta.
// FILTRO=<expresión regular> mide solo esas pantallas (sin la primera carga).
const FILTRO = process.env.FILTRO ? new RegExp(process.env.FILTRO) : null;
for (const [nombre, datos] of FILTRO ? [] : [['vacia', false], ['llena', true]]) {
  const veces = [];
  for (let i = 0; i < 2; i++) {
    const { ctx, p, errores } = await abrir(nav, { datos });
    const t0 = Date.now();
    await p.goto(url, { waitUntil: 'commit' });
    await p.waitForSelector('nav.pestanas', { timeout: 60000 });
    const menu = Date.now() - t0;
    await quieta(p);
    const quietaMs = Date.now() - t0 - 500;
    const fcp = await p.evaluate(() => Math.round(performance.getEntriesByName('first-contentful-paint')[0]?.startTime ?? 0));
    const bytes = await p.evaluate(() => Math.round(performance.getEntriesByType('resource').reduce((s, r) => s + (r.transferSize || 0), 0) / 1024));
    veces.push({ menu, quieta: quietaMs, fcp, kb: bytes, ...resumenLargas(await largas(p)), errores: errores.length });
    if (i === 0) await p.screenshot({ path: `${salida}/carga-${nombre}.png` });
    await ctx.close();
  }
  informe.carga[nombre] = veces;
}

// Cada pantalla: tiempo desde el toque hasta que la página se queda quieta, con los datos grandes.
for (const [nombre, pasos] of Object.entries(RECORRIDOS)) {
  if (FILTRO && !FILTRO.test(nombre)) continue;
  const { ctx, p, errores } = await abrir(nav);
  await p.goto(url);
  await p.waitForSelector('nav.pestanas', { timeout: 60000 });
  await quieta(p);
  await largas(p);
  const r = { pasos: [] };
  for (const paso of pasos) {
    // Lo que tarda en verse lo primero se mide dentro de la página (desde el toque hasta que se pinta), sin la espera de Playwright.
    if (paso.espera) await p.evaluate((sel) => {
      window.__t0 = null; window.__visto = null;
      addEventListener('click', () => { window.__t0 ??= performance.now(); }, { capture: true, once: true });
      const ob = new MutationObserver(() => { if (window.__t0 && document.querySelector(sel)) { ob.disconnect(); requestAnimationFrame(() => setTimeout(() => { window.__visto = performance.now() - window.__t0; })); } });
      ob.observe(document.body, { childList: true, subtree: true });
    }, paso.espera);
    const t0 = Date.now();
    try { await pulsar(p, paso); } catch (e) { r.fallo = `no se pudo tocar ${JSON.stringify(paso)}`; break; }
    // Hasta ver lo primero (p. ej. el primer folio del libro), además de hasta que la página se queda quieta.
    const visto = paso.espera ? Math.round(await (await p.waitForFunction(() => window.__visto, null, { timeout: 60000 })).jsonValue()) : undefined;
    await quieta(p);
    r.pasos.push({ paso: Object.values(paso)[0], ms: Date.now() - t0 - 500, ...(visto ? { visto } : {}), ...resumenLargas(await largas(p)) });
  }
  r.nodos = await p.evaluate(() => document.querySelectorAll('*').length);
  r.errores = errores;
  await p.screenshot({ path: `${salida}/pantalla-${nombre}.png` });
  informe.pantallas[nombre] = r;
  await ctx.close();
}
await nav.close();
writeFileSync(`${salida}/rendimiento.json`, JSON.stringify(informe, null, 1));
for (const [k, v] of Object.entries(informe.carga)) console.log(`carga ${k}: ${v.map((x) => `menú ${x.menu} ms, quieta ${x.quieta} ms, FCP ${x.fcp} ms, ${x.kb} KB, bloqueo ${x.bloqueo} ms`).join(' | ')}`);
for (const [k, r] of Object.entries(informe.pantallas)) console.log(`${k}: ${r.fallo ?? ''} ${r.pasos.map((x) => `${x.paso} ${x.visto ? `se ve en ${x.visto} ms, ` : ''}${x.ms} ms (bloqueo ${x.bloqueo}, máx ${x.maxima})`).join(' → ')} | nodos ${r.nodos}${r.errores.length ? ' | ERRORES ' + r.errores.join('; ') : ''}`);
