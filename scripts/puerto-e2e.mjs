// Servidor para las pruebas de punta a punta: que nunca se prueben, sin querer, los archivos de otro.
// Si ya hay algo en el puerto (p. ej. el `vite preview` de otra carpeta de trabajo), las pruebas saldrían en verde
// probando su versión y no la nuestra. Por eso: sin dirección, se arranca un preview propio y, si el puerto está
// cogido, se para con un mensaje claro. Con dirección explícita, se usa ese servidor tal cual.
import { createServer } from 'node:net';

export const HOST = '127.0.0.1';
export const PUERTO = 5175;

/** true si nadie escucha en ese puerto y dirección (se comprueba intentando escuchar un momento). */
export function puertoLibre(puerto = PUERTO, host = HOST) {
  return new Promise((resolver) => {
    const s = createServer();
    s.once('error', () => resolver(false));
    s.listen({ port: puerto, host, exclusive: true }, () => s.close(() => resolver(true)));
  });
}

/** Qué servidor usar según los argumentos: { url, propio } — propio = hay que arrancar un preview nuestro. */
export function elegirServidor(urlArgumento) {
  if (urlArgumento) return { url: urlArgumento, propio: false };
  return { url: `http://${HOST}:${PUERTO}/`, propio: true };
}
