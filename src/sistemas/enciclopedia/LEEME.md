# Enciclopedia de jugadas

Cada jugada de la Biblioteca que trae ficha completa (nombre en inglés, lecturas, contras, fuentes…) vive aquí, en un archivo por grupo:

| Archivo | Qué hay |
|---|---|
| `horns.ts` | La serie Horns (Cuernos) |
| `setsNba.ts` | Jugadas cantadas de la NBA y de cantera |
| `continuidades.ts` | Sistemas y continuidades (Princeton, triángulo, motion…) |
| `europa.ts` | Escuelas europeas, lecturas del bloqueo directo y reglas FIBA/NBA |
| `especiales.ts` | Saques, tiempos muertos, últimos tiros, contra zona y contra presión |
| `defensas.ts` | Defensas |
| `mas.ts` | Más fichas: saque de banda en caja, show duro, continuidad europea de bloqueo directo, pinch post, veer, contraataque de Carolina, caja y uno, weave (tejido de entregas en mano), Hawk, y conceptos de cantera (dame y va, bote hacia ti, bloquear al bloqueador, esquina corta) |
| `videosBiblioteca.ts` | Vídeos de ejemplo de cada jugada (YouTube) |

## Añadir una jugada
1. Copia en su archivo una ficha que se parezca y cambia `id`, nombre, textos y fuentes. Usa tus palabras, nunca copies el texto de un libro o una web, y cita de dónde sale.
2. Mueve a los jugadores con `paso('texto', corte(...), bote(...), bloqueo(...), pase(...))`. Las medidas de la pista están al principio de `formato.ts`.
3. Pasa `npm test`. Comprueba que la ficha está completa y que la animación se puede jugar: todo dentro de la pista, solo pasa y bota quien tiene el balón, y nadie se monta encima de otro. Si algo falla, el aviso dice la ficha y el paso.

Las fichas nuevas salen como «por revisar» hasta que Adam las valida.

## Añadir un vídeo de ejemplo
Añade en `videosBiblioteca.ts`, bajo el `id` de la jugada, `{ "url": "https://www.youtube.com/watch?v=…", "titulo": "qué enseña", "canal": "…" }`. Puedes añadir `"inicio"` y `"fin"` en segundos. Después pasa `node scripts/comprobar-videos.mjs` (necesita internet) para confirmar que el vídeo existe.

Desde la app, cualquier entrenador puede pegar su propio vídeo en cualquier jugada con «+ Añadir vídeo de internet». Ese vídeo se guarda en su móvil y va en la copia de seguridad (solo el enlace y el trozo, nunca el vídeo).
