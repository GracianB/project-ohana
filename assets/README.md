# OHANA · Inventario de recursos

El **motor de presentación principal** se implementa en [`characters/draw.js`](../characters/draw.js) y en [`characters/art/`](../characters/art/), mediante Canvas 2D y rigs por personaje. El mundo se compone en [`worlds/`](../worlds/).

Este directorio también conserva **recursos rasterizados reales**: no deben confundirse con la apariencia actual de todos los héroes o escenarios.

| Carpeta | Naturaleza | Uso/documentación |
| :--- | :--- | :--- |
| `portraits/` | Retratos JPG históricos | **No usarlos como showcase de las diez evoluciones actuales** |
| `sprites/bodies/` | PNG y algunos SVG de distintas etapas | Recursos de sprites y compatibilidad; no equivalen automáticamente al render del rig actual |
| `sprites/forms/` | Capturas o representaciones PNG puntuales | No abarcan el conjunto de 50 formas de V457 |
| `sprites/` | Atlas de Chispín, efectos y otros recursos | Ver referencias reales en el motor; algunos modos los cargan durante la partida |
| `worlds/` | Fondos JPG y elementos raster | Recursos ambientales históricos o del modo pintado, distintos del mundo procedural actual |
| `fonts/` | Fuentes WOFF2 y sus licencias | Tipografía de interfaz y experiencia local |

## Regla para documentación pública

El README principal no debe usar retratos, fondos o PNG antiguos para simular capturas de V457. Para mostrar **los personajes actuales**, usar la [galería Canvas](../gallery.html) o crear una captura **directamente desde el ejecutable de la revisión correspondiente**, indicando commit y origen. El formato de una captura puede ser PNG, pero eso no la convierte en un sprite o en el arte fuente del juego.

La selección visual `vector` / `paint` se gestiona en [`characters/look.js`](../characters/look.js). La presencia de archivos PNG en el repositorio **no contradice** que muchas siluetas, animaciones y escenarios se dibujen proceduralmente. Tampoco sería correcto afirmar «cero bitmaps» o «100 % vectorial» para todos los modos y personajes sin verificarlo.

No borrar recursos raster solo para mejorar la apariencia de la documentación: antes hay que revisar las referencias en runtime, la caché offline y las pruebas de regresión.


## Fondos de las cinemáticas del Corazón

Se generaron dos fondos originales con la herramienta integrada de generación de imágenes. El juego compone encima los actores Canvas y convierte el encuadre para móvil, escritorio y movimiento reducido. Los dos WebP se incluyen en la caché sin conexión.

- [Sala de Espejos](cinema/sala-de-espejos.webp). Prompt: “Use case: illustration-story. Single landscape cinematic environment plate for original indie game Ohana, final ritual in the Hall of Mirrors. Wide 16:9 framing, hand-painted layered 2D adventure game background, precisely composed and readable on phone crop. In foreground a deep dark indigo-blue polished stone floor and broad uncluttered horizontal dueling stage across lower middle; in distance tall broken stone arches and dark antique mirror portals off to sides, mist and restrained blue/violet luminescence, subtle gold edge lighting. Dark empty space around center permits compositing bright colorful game characters at x=34% and x=67%, and subtitle in lower portion. Detailed side architecture, simple middle values, richly textured painterly art with confident silhouettes, atmosphere and depth. Absolutely no characters creatures faces letters symbols writing borders or logo. One continuous illustration.”
- [Bahía del reencuentro](cinema/bahia-del-reencuentro.webp). Prompt: “Use case illustration-story. One single continuous 16:9 painted background plate for the ending of original 2D indie game Ohana. A peaceful pre-dawn homecoming on a small tropical cove, indigo near water in the foreground, a small timber boardwalk and coastal plants, far warm houses with a handful of amber windows, open sky and very softly glowing gold light breaking on the horizon. Camera low and intimate; dark, broad open areas across the center for compositing an ensemble Cast of game characters later; don't put the boardwalk center. Hand-painted stylized adventure game look with confident values, cinematic atmosphere, teal and dusty blue palette, carefully restrained warm lights, bone-white foam, gentle texture. No characters, no faces, no people, no animals, no text, no letters, no graphics, no panels. Background image asset for a family reunion scene.”

## Guardianes de Espejos

Los atlas `*-ohana.webp` redibujan los diez enemigos originales con los contornos y colores de los héroes como referencia visual. Cada tira contiene guardia, ataque y recuperación. El combate y la cinemática de entrada usan el mismo arte.

Los [atlas ilustrados](sprites/guardians/) quedan como arte de exploración anterior.

El [rostro de Quimera](sprites/guardians/quimera-head-ohana.webp) se redibujó con los guardianes de Espejos como referencia. El atlas contiene cuatro expresiones: guardia, preparación, ataque y recuperación. El motor lo combina con el cuerpo articulado y la paleta de cada fase.

## Claro de Kilo · A1

Los [recursos de A1](worlds/kilo-a1/) incluyen cuatro fondos originales para arroyo, corteza, dosel y Tambor, cinco sprites de fauna, cuatro instrumentos y los accesorios del jardín. Los fondos del arroyo y del Tambor se usan también en la entrada y el cierre. Los sprites se apoyan en la geometría del claro y las animaciones toman su señal del estado del juego.
