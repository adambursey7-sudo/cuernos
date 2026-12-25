/** Descarga un texto como archivo. */
export function bajar(texto: string, nombre: string, tipo: string): void {
  const enlace = document.createElement('a');
  enlace.href = URL.createObjectURL(new Blob([texto], { type: tipo }));
  enlace.download = nombre;
  enlace.click();
  // Safari empieza la descarga más tarde: si se suelta enseguida, el archivo sale vacío.
  setTimeout(() => URL.revokeObjectURL(enlace.href), 60_000);
}
