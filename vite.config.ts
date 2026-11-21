import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

// Horns (antes Cuernos): estilo Marcador con la paleta Parqué de inicio (elegido por Adam el 29/10).
// `npm run build:pages` (modo `pages`) compila para GitHub Pages, que sirve la app en /cuernos/.
export default defineConfig(({ mode }) => ({
  base: mode === 'pages' ? '/cuernos/' : '/',
  plugins: [
    react(),
    VitePWA({
      registerType: 'prompt', // la versión nueva se descarga y se avisa: se aplica cuando el entrenador pulsa «Actualizar»
      injectRegister: false, // lo registra src/main.tsx, que busca versión nueva al volver a la app
      // «mjs»: el trabajador de pdf.js; sin él, importar la plantilla desde un PDF fallaba sin conexión.
      workbox: { clientsClaim: true, globPatterns: ['**/*.{js,mjs,css,html,svg,png,jpg,webp,woff,woff2}'] },
      manifest: {
        name: 'Horns',
        short_name: 'Horns',
        description: 'Sistemas, ejercicios y sesiones para entrenadores de baloncesto.',
        categories: ['sports'],
        lang: 'es',
        theme_color: '#1e2a44',
        background_color: '#1e2a44',
        id: '/',
        display: 'standalone',
        orientation: 'portrait',
        shortcuts: [
          { name: 'Hoy', short_name: 'Hoy', url: './', icons: [{ src: 'icono-192.png', sizes: '192x192', type: 'image/png' }] },
        ],
        icons: [
          { src: 'icono.svg', sizes: 'any', type: 'image/svg+xml', purpose: 'any' },
          { src: 'icono-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
          { src: 'icono-512.png', sizes: '512x512', type: 'image/png', purpose: 'any maskable' },
        ],
      },
    }),
  ],
  test: { include: ['src/**/*.test.ts'] },
}));
