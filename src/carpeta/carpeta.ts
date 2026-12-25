// Carpeta compartida (solo en el ordenador, con Chrome o Edge): el entrenador elige una vez la carpeta de su nube (OneDrive,
// Google Drive o iCloud) donde el móvil guarda la copia. Horns busca ahí la más nueva y deja otra para el móvil.
// No hay servidor: el navegador lee y escribe en esa carpeta y en ninguna más. Nunca se pisa un archivo.
export interface Archivo { name: string; lastModified: number; text(): Promise<string> }
interface Mango { kind: string; name: string; getFile(): Promise<Archivo> }
export interface Carpeta {
  name: string;
  values(): AsyncIterable<Mango>;
  getFileHandle(nombre: string, o: { create: boolean }): Promise<{ createWritable(): Promise<{ write(t: string): Promise<void>; close(): Promise<void> }> }>;
  queryPermission(o: { mode: string }): Promise<string>;
  requestPermission(o: { mode: string }): Promise<string>;
}
type ConSelector = Window & { showDirectoryPicker?: (o: { id: string; mode: string }) => Promise<Carpeta> };

export const hayCarpetas = (): boolean => typeof window !== 'undefined' && typeof (window as ConSelector).showDirectoryPicker === 'function';

const DEL_ORDENADOR = '-ordenador';
/** Copias del móvil: las que se llaman «horns-copia…json» y no las dejó este ordenador (la nube puede añadir « (1)» al nombre). */
export const esDelMovil = (nombre: string) => /^horns-copia.*\.json$/i.test(nombre) && !nombre.includes(DEL_ORDENADOR);

/** Nombre con fecha y hora, para no pisar ninguna copia anterior. */
export function nombreOrdenador(d: Date): string {
  const p = (n: number) => String(n).padStart(2, '0');
  return `horns-copia-${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}-${p(d.getHours())}${p(d.getMinutes())}${p(d.getSeconds())}${DEL_ORDENADOR}.json`;
}

/** La copia más nueva que dejó el móvil. */
export async function masNueva(c: Carpeta): Promise<Archivo | undefined> {
  let mejor: Archivo | undefined;
  for await (const m of c.values()) {
    if (m.kind !== 'file' || !esDelMovil(m.name)) continue;
    const a = await m.getFile();
    if (!mejor || a.lastModified > mejor.lastModified) mejor = a;
  }
  return mejor;
}

export async function dejarCopia(c: Carpeta, texto: string, ahora = new Date()): Promise<string> {
  const nombre = nombreOrdenador(ahora);
  const w = await (await c.getFileHandle(nombre, { create: true })).createWritable();
  await w.write(texto);
  await w.close();
  return nombre;
}

export async function permiso(c: Carpeta, pedir: boolean): Promise<boolean> {
  const o = { mode: 'readwrite' };
  if ((await c.queryPermission(o)) === 'granted') return true;
  return pedir && (await c.requestPermission(o)) === 'granted';
}

export const elegirCarpeta = (): Promise<Carpeta> => (window as ConSelector).showDirectoryPicker!({ id: 'horns', mode: 'readwrite' });

// La carpeta elegida se recuerda en IndexedDB: localStorage no sabe guardar carpetas.
function almacen<T>(modo: IDBTransactionMode, f: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  return new Promise((bien, mal) => {
    const a = indexedDB.open('horns-carpeta', 1);
    a.onupgradeneeded = () => a.result.createObjectStore('c');
    a.onerror = () => mal(a.error);
    a.onsuccess = () => {
      const tx = a.result.transaction('c', modo);
      const r = f(tx.objectStore('c'));
      tx.oncomplete = () => { a.result.close(); bien(r.result); };
      tx.onerror = () => { a.result.close(); mal(tx.error); };
    };
  });
}
export const recordarCarpeta = (c: Carpeta) => almacen('readwrite', (s) => s.put(c, 'carpeta'));
export const olvidarCarpeta = () => almacen('readwrite', (s) => s.delete('carpeta'));
export const leerCarpeta = () => almacen<Carpeta | undefined>('readonly', (s) => s.get('carpeta'));

// Qué copia se trajo por última vez, para avisar solo de las nuevas.
const TRAIDA = 'horns.carpeta.traida';
const sello = (a: Archivo) => `${a.name}|${a.lastModified}`;
export const yaTraida = (a: Archivo) => { try { return localStorage.getItem(TRAIDA) === sello(a); } catch { return false; } };
export const anotarTraida = (a: Archivo) => { try { localStorage.setItem(TRAIDA, sello(a)); } catch { /* sin almacenamiento: volverá a avisar */ } };
