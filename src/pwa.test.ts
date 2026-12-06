// La app instalada debe funcionar sin red: el service worker guarda todo lo que la app carga, también el trabajador de pdf.js (.mjs).
import { describe, expect, it } from 'vitest';
import config from '../vite.config.ts?raw';

describe('app sin conexión', () => {
  it('el service worker guarda los módulos .mjs (importar plantilla desde PDF sin red)', () => {
    const patron = config.match(/globPatterns:\s*\[([^\]]*)\]/)?.[1] ?? '';
    for (const ext of ['js', 'mjs', 'css', 'html', 'woff2', 'jpg']) expect(patron).toMatch(new RegExp(`[{,]${ext}[,}]`));
  });
});
