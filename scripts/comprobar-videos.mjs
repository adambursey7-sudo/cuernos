// Comprueba que siguen existiendo los vídeos de ejemplo de la Biblioteca (necesita internet; no va en `npm test`).
// Pregunta al oEmbed de YouTube o Vimeo por cada enlace: 200 = existe y se puede incrustar. Sale con código 1 si alguno falla.
// Uso: node scripts/comprobar-videos.mjs
import { readFileSync } from 'node:fs';
const texto = readFileSync(new URL('../src/sistemas/enciclopedia/videosBiblioteca.ts', import.meta.url), 'utf8');
const urls = [...new Set([...texto.matchAll(/"url": "([^"]+)"/g)].map((m) => m[1]))];
const oembed = (u) => (u.includes('vimeo.com') ? `https://vimeo.com/api/oembed.json?url=${encodeURIComponent(u)}` : `https://www.youtube.com/oembed?format=json&url=${encodeURIComponent(u)}`);
let mal = 0;
for (let i = 0; i < urls.length; i += 8) {
  await Promise.all(urls.slice(i, i + 8).map(async (u) => {
    const r = await fetch(oembed(u)).catch(() => null);
    if (!r?.ok) { mal++; console.log(`NO EXISTE (${r?.status ?? 'sin red'}): ${u}`); }
  }));
}
console.log(`${urls.length} vídeos comprobados, ${mal} con problemas.`);
process.exit(mal ? 1 : 0);
