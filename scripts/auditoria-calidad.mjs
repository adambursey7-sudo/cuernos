// Ronda de calidad: recorre las pantallas tocando botones (móvil 390x844 y escritorio 1280x800) y por cada una guarda
// una captura, los fallos de accesibilidad (axe), si la página desborda a lo ancho, textos cortados, botones pequeños
// (<44 px, solo en móvil) y lo que tarda en quedarse quieta tras el toque, con las tareas largas (>50 ms).
// Uso: PLAYWRIGHT_CORE=<ruta>/playwright-core AXE_CORE=<ruta>/axe-core node scripts/auditoria-calidad.mjs <url> <salida> [filtro como expresión regular]
import { writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
const { chromium } = await import(pathToFileURL(process.env.PLAYWRIGHT_CORE + '/index.mjs').href);
const AXE = (process.env.AXE_CORE ?? 'C:/dev/e2e-herramientas/node_modules/axe-core') + '/axe.min.js';
const [url, salida, filtro] = process.argv.slice(2);

const tamanos = { movil: { width: 390, height: 844 }, escritorio: { width: 1280, height: 800 } };

// Pasos: { tab } toca una pestaña de abajo; { b } un botón por su nombre exacto; { t } el primer botón de main que contiene el texto;
// { d } un botón de la hoja abierta; { buscar } escribe en el buscador; { css } un selector. Cada recorrido empieza con la app recién abierta.
const tab = (n) => ({ tab: n });
const buscar = (q) => ({ buscar: q });
const b = (n) => ({ b: n });
const t = (n) => ({ t: n });
const RECORRIDOS = {
  'hoy': [tab('Hoy')],
  'hoy-ver-dia': [tab('Hoy'), b('Ver el día')],
  'hoy-pasar-lista': [tab('Hoy'), b('Pasar lista')],
  'hoy-convocatoria': [tab('Hoy'), b('Ver convocatoria')],
  'hoy-cronometro': [tab('Hoy'), b('Cronómetro')],
  'hoy-pizarra': [tab('Hoy'), b('Pizarra')],
  'hoy-ver-mes': [tab('Hoy'), b('Ver mes')],
  'hoy-partido': [tab('Hoy'), b('Empezar partido')],
  'biblioteca-jugadas': [tab('Biblioteca')],
  'biblioteca-filtros': [tab('Biblioteca'), { css: 'button[aria-haspopup=dialog]' }],
  'biblioteca-filtro-defensa': [tab('Biblioteca'), { css: 'button[aria-haspopup=dialog]' }, { d: 'Zona' }, b('Ver resultados')],
  'biblioteca-favoritos-vacio': [tab('Biblioteca'), b('Favoritos')],
  'biblioteca-favoritos': [tab('Biblioteca'), buscar('Cuernos'), b('Favorito: Cuernos'), buscar('Princeton'), b('Favorito: Ataque Princeton'), buscar(''), b('Favoritos')],
  'mi-libro': [tab('Biblioteca'), buscar('Cuernos'), b('Favorito: Cuernos'), buscar('Princeton'), b('Favorito: Ataque Princeton'), buscar(''), b('Favoritos'), b('Mi libro')],
  'sistema': [tab('Biblioteca'), buscar('Cuernos'), t('Cuernos')],
  'sistema-paso2': [tab('Biblioteca'), buscar('Cuernos'), t('Cuernos'), b('Siguiente')],
  'sistema-princeton': [tab('Biblioteca'), buscar('Princeton'), t('Ataque Princeton')],
  'sistema-imprimir': [tab('Biblioteca'), buscar('Cuernos'), t('Cuernos'), b('⎙ Imprimir ficha')],
  'sistema-tarjetas': [tab('Biblioteca'), buscar('Cuernos'), t('Cuernos'), b('✂ Tarjetas de bolsillo')],
  'editor-nueva': [tab('Biblioteca'), b('+ Nueva')],
  'desde-video': [tab('Biblioteca'), b('▶ Desde vídeo')],
  'biblioteca-ejercicios': [tab('Biblioteca'), b('Ejercicios')],
  'ejercicios-filtros': [tab('Biblioteca'), b('Ejercicios'), { css: 'button[aria-haspopup=dialog]' }],
  'ejercicio': [tab('Biblioteca'), b('Ejercicios'), { css: 'main .tarjeta-ejercicio, main button.tarjeta' }],
  'mis-ejercicios': [tab('Biblioteca'), b('Ejercicios'), b('Mis ejercicios')],
  'pedir-claude': [tab('Biblioteca'), b('Ejercicios'), b('Pedir a Claude')],
  'recursos': [tab('Biblioteca'), b('Recursos')],
  'sesiones': [tab('Sesiones')],
  'sesion-nueva': [tab('Sesiones'), t('+ Sesión de 90 minutos')],
  'sesion-anadir': [tab('Sesiones'), t('+ Sesión de 90 minutos'), b('+ Añadir ejercicio')],
  'equipo': [tab('Equipo')],
  'equipo-resumen': [tab('Equipo'), { css: 'main .resumen-equipo' }],
  'jugadora': [tab('Equipo'), t('Ejemplo Uno')],
  'equipo-importar': [tab('Equipo'), b('Importar PDF o lista')],
  'equipo-nuevo': [tab('Equipo'), b('＋ Nuevo equipo')],
  'habilidades': [tab('Equipo'), b('Habilidades')],
  'rotacion': [tab('Equipo'), b('Rotación')],
  'diario': [tab('Equipo'), b('Diario')],
  'temporada': [tab('Equipo'), b('Temporada')],
  'cifras': [tab('Equipo'), b('Cifras')],
  'mas': [tab('Más')],
  'bandeja': [tab('Más'), t('Bandeja de entrada')],
  'conexiones': [tab('Más'), t('Conexiones y exportar')],
  'espacios': [tab('Más'), b('Ver y cambiar los espacios ›')],
};

/** Espera a que la página deje de cambiar (sin nodos nuevos ni textos nuevos durante 300 ms) y devuelve lo que tardó. */
const quieta = (p) => p.evaluate(() => new Promise((res) => {
  const t0 = performance.now();
  let ultimo = t0;
  const ob = new MutationObserver(() => { ultimo = performance.now(); });
  ob.observe(document.body, { childList: true, subtree: true, characterData: true });
  const mirar = () => {
    const ahora = performance.now();
    if (ahora - ultimo >= 300 || ahora - t0 > 8000) { ob.disconnect(); res(Math.round(ultimo - t0)); } else setTimeout(mirar, 50);
  };
  setTimeout(mirar, 50);
}));

async function pulsar(p, paso) {
  if (paso.tab) return p.locator('nav.pestanas button', { hasText: paso.tab }).click({ timeout: 3000 });
  if (paso.b) return p.getByRole('button', { name: paso.b, exact: true }).or(p.getByRole('tab', { name: paso.b, exact: true })).first().click({ timeout: 3000 });
  if (paso.d) return p.getByRole('dialog').getByRole('button', { name: paso.d, exact: true }).first().click({ timeout: 3000 });
  if (paso.buscar !== undefined) return p.getByRole('searchbox').fill(paso.buscar, { timeout: 3000 });
  if (paso.t) return p.locator('main button:visible, [role=dialog] button:visible', { hasText: paso.t }).first().click({ timeout: 3000 });
  return p.locator(paso.css).first().click({ timeout: 3000 });
}

const medir = (p, movil) => p.evaluate((movil) => {
  const nombre = (e) => (e.getAttribute('aria-label') || e.textContent || e.className || e.tagName).toString().trim().replace(/\s+/g, ' ').slice(0, 40);
  const visible = (e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0; };
  const cortados = [];
  for (const e of document.querySelectorAll('main *, nav *, [role=dialog] *')) {
    if (!visible(e) || e.closest('svg, .solo-lector')) continue; // lo oculto a propósito para el lector de pantalla no cuenta
    const s = getComputedStyle(e);
    const ocultaX = ['hidden', 'clip'].includes(s.overflowX) || s.textOverflow === 'ellipsis';
    const ocultaY = ['hidden', 'clip'].includes(s.overflowY) && s.webkitLineClamp === 'none';
    const x = ocultaX && e.scrollWidth > e.clientWidth + 1;
    const y = ocultaY && e.scrollHeight > e.clientHeight + 1 && e.textContent.trim();
    if ((x || y) && e.textContent.trim()) cortados.push(`${e.tagName.toLowerCase()}.${e.className} «${nombre(e)}» ${x ? `w ${e.scrollWidth}>${e.clientWidth}` : `h ${e.scrollHeight}>${e.clientHeight}`}`);
  }
  // Lo que se sale por la derecha de la ventana (causa del desbordamiento a lo ancho), sin contar las filas que se desplazan solas.
  const fuera = [];
  for (const e of document.querySelectorAll('body *')) {
    if (!visible(e) || e.closest('svg')) continue;
    const r = e.getBoundingClientRect();
    if (r.right > innerWidth + 1) {
      let a = e.parentElement, scroll = false;
      while (a) { const o = getComputedStyle(a).overflowX; if (o === 'auto' || o === 'scroll' || o === 'hidden' || o === 'clip') { scroll = true; break; } a = a.parentElement; }
      if (!scroll) fuera.push(`${e.tagName.toLowerCase()}.${e.className} «${nombre(e)}» right ${Math.round(r.right)}`);
    }
  }
  const pequenos = movil ? [...document.querySelectorAll('button,a[href],[role=button],[role=tab],input:not([type=hidden]),select,textarea')]
    .filter((e) => visible(e) && !e.disabled && e.getAttribute('aria-hidden') !== 'true')
    .map((e) => {
      // Un ::after posicionado con márgenes negativos (p. ej. inset: -6px) amplía la zona de toque más allá de lo que se ve.
      const r = e.getBoundingClientRect(), a = getComputedStyle(e, '::after');
      const extra = (v) => (a.content !== 'none' && a.position === 'absolute' && parseFloat(v) < 0 ? -parseFloat(v) : 0);
      return { e, r: { width: r.width + extra(a.left) + extra(a.right), height: r.height + extra(a.top) + extra(a.bottom) } };
    })
    .filter(({ r }) => r.width > 1 && r.height > 1 && (r.height < 44 || r.width < 44)) // 1x1: campos de archivo ocultos
    .map(({ e, r }) => `${nombre(e)} ${Math.round(r.width)}x${Math.round(r.height)}`) : [];
  return {
    desborda: document.documentElement.scrollWidth > innerWidth ? `${document.documentElement.scrollWidth}>${innerWidth}` : false,
    fuera: fuera.slice(0, 10),
    cortados: cortados.slice(0, 15),
    pequenos: [...new Set(pequenos)],
    tareasLargas: (window.__largas ?? []).splice(0),
  };
}, movil);

const nav = await chromium.launch({ channel: 'chrome', headless: true });
const informe = {};
for (const [tam, vp] of Object.entries(tamanos)) {
  for (const [nombre, pasos] of Object.entries(RECORRIDOS)) {
    if (filtro && !new RegExp(filtro).test(nombre)) continue;
    const ctx = await nav.newContext({ viewport: vp, deviceScaleFactor: 1, hasTouch: tam === 'movil', isMobile: tam === 'movil' });
    const p = await ctx.newPage();
    const errores = [];
    p.on('pageerror', (e) => errores.push(e.message));
    p.on('console', (m) => { if (m.type() === 'error') errores.push(m.text().slice(0, 200)); });
    await p.addInitScript(() => {
      try { localStorage.setItem('horns.acceso', 'prueba'); } catch {}
      window.__largas = [];
      try { new PerformanceObserver((l) => { for (const e of l.getEntries()) window.__largas.push(Math.round(e.duration)); }).observe({ type: 'longtask', buffered: true }); } catch {}
    });
    await p.goto(url + '?ejemplo=pro');
    await p.waitForSelector('nav.pestanas');
    await quieta(p);
    await p.evaluate(() => { window.__largas = []; });
    const r = { pasos: [] };
    let fallo = false;
    for (const paso of pasos) {
      const t0 = Date.now();
      try { await pulsar(p, paso); } catch (e) { r.fallo = `no se pudo tocar ${JSON.stringify(paso)}`; fallo = true; break; }
      const ms = await quieta(p);
      r.pasos.push({ paso: Object.values(paso)[0], ms: Math.max(ms, Date.now() - t0 - 300) });
    }
    await p.waitForTimeout(200);
    await p.screenshot({ path: `${salida}/${tam}-${nombre}.png` });
    if (!fallo) {
      Object.assign(r, await medir(p, tam === 'movil'));
      await p.addScriptTag({ path: AXE });
      const axe = await p.evaluate(async () => (await window.axe.run(document, { resultTypes: ['violations'] })).violations
        .map((v) => ({ id: v.id, impacto: v.impact, nodos: v.nodes.length, donde: v.nodes.slice(0, 4).map((n) => n.target.join(' ') + (n.any[0]?.message ? ` — ${n.any[0].message.slice(0, 120)}` : '')) })));
      r.axe = axe;
    }
    if (errores.length) r.errores = errores.slice(0, 5);
    informe[`${tam}/${nombre}`] = r;
    await ctx.close();
  }
}
await nav.close();
writeFileSync(`${salida}/informe.json`, JSON.stringify(informe, null, 1));
// Resumen corto para la consola.
for (const [k, r] of Object.entries(informe)) {
  const lento = r.pasos.filter((x) => x.ms > 1000).map((x) => `${x.paso} ${x.ms}ms`);
  console.log(`${k}: ${r.fallo ?? ''} axe ${r.axe?.map((v) => `${v.id}(${v.nodos})`).join(',') || '0'} | desborda ${r.desborda} | cortados ${r.cortados?.length ?? '-'} | pequeños ${r.pequenos?.length ?? '-'} | lento ${lento.join(',') || '-'} | largas ${r.tareasLargas?.join(',') || '-'}${r.errores ? ' | ERRORES ' + r.errores.length : ''}`);
}
