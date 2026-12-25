// ¿La ventana es de ordenador? El mismo ancho que usa la hoja de estilos para pasar el menú a la izquierda.
import { useSyncExternalStore } from 'react';

export const ANCHO_ORDENADOR = '(min-width: 1000px)';
const media = () => (typeof matchMedia === 'function' ? matchMedia(ANCHO_ORDENADOR) : undefined);
const escuchar = (f: () => void) => { const m = media(); m?.addEventListener('change', f); return () => m?.removeEventListener('change', f); };
export const useOrdenador = (): boolean => useSyncExternalStore(escuchar, () => !!media()?.matches);
