# Estado de entrega

La entrega de V1.0 se prepara en `ohana-623`, incorporando los fallos visuales y de recorrido señalados por el usuario. La publicación y los resultados efectivos figuran en los registros enlazados. Consultar [criterios y alcance](V1.0.0-CIERRE.md), [estado actual](v1-solo-status.json) y [handoff vigente](HANDOFF-V1-SOLO.md). La lista de abajo se conserva como contrato de mantenimiento por personaje; sus referencias históricas no sustituyen los resultados de V623.

# Entregas por personaje y sala

Plan vigente de la campaña individual: [V1-SOLO-ESTRATEGIA.md](V1-SOLO-ESTRATEGIA.md). Estado verificable: [v1-solo-status.json](v1-solo-status.json). Para reanudar: [HANDOFF-V1-SOLO.md](HANDOFF-V1-SOLO.md). Los cierres de repertorio históricos de abajo no acreditan integración en las salas nuevas. Kilo ha sido reabierto expresamente por el usuario.

Orden de campaña actual: Kilo → Stitcho → Chispín → Michi → Cuerno → Dragón → Dino → Frita → Pizza → Yomi → Quimera.

Cada una de las diez fases se cierra con esta misma lista, sin sustituir una mecánica real por un efecto visual:

- Personaje: cinco formas, identidad y silueta legibles, animaciones de reposo, movimiento, daño y celebración.
- Movimiento: controles claros de carrera/salto y especialidad propia (vuelo, bola, trepa u otra); teclado, mando y botones móviles.
- Combate: roles de corto alcance, distancia, defensa y recuperación ofensiva; habilidades extra distintas, combo y recurso visibles.
- Efectos: geometría acorde al daño, preparación, impacto, recuperación, profundidad y movimiento reducido.
- Presentación: entrada, evoluciones y victoria; isla temática con escena e interacción, previsualización sin alterar el comienzo como bebé.
- Sala: escala de referencia de Claro, rutas principales/alternativas, plataformas distribuidas, mecanismos, secretos, peligros legibles y puntos de control.
- Colección: álbum local persistente, objeto especial y escena de hallazgo (100 objetos por personaje).
- Minijefe: diseño y animación propios, vida y avisos legibles, patrones aprendibles, recuperación, fases y derrota guardada.
- Enemigos: población elegida y repartida, especies comunes reutilizables, movimientos y avisos de ataque; un minijefe propio de la sala.
- Revisión: física/saltos, combate, guardado, rendimiento, escritorio/móvil, compatibilidad compartida y publicación comprobada.

## Recorrido de cierre por sala

1. Jugar desde la primera entrada. La escena debe enseñar adónde ir y dar una razón para avanzar. Cada control nuevo se practica en el terreno antes de exigirlo bajo presión.
2. Dar a la sala un lenguaje visual común. Revisar juntos las formas del héroe, las siluetas de la fauna, el guardián, el fondo, los objetos y los portales. Comprobar la lectura de caminos y peligros con el encuadre de juego.
3. Comprobar cada amenaza en movimiento. El ataque muestra dónde va a llegar, mantiene la dirección cuando se compromete y deja una recuperación visible. Los avisos deben seguir siendo comprensibles con el sonido silenciado y el movimiento reducido.
4. Probar una interacción lateral y su guardado. Un recuerdo puede cambiar el recorrido o contar algo del lugar. Las recompensas opcionales deben respetar las condiciones de progreso de la ruta principal.
5. Completar la ruta principal con controles de juego y revisar el cambio de sala. Revisar también el encuadre móvil, las instrucciones táctiles, la recarga de la partida y los recursos de la caché sin conexión. Registrar el modo, la plataforma y el tramo que se verificaron.

En A1, la caracola, las cañas, el arpa y el hibisco estructuran el crecimiento de Kilo. El Tambor del Claro examina ese aprendizaje con salto, cambio de altura y elección del momento de atacar. Su redoble, carga y abanico tienen señales propias. En la segunda fase alterna nuevas variaciones de suelo, elegidas en función de la altura y la distancia al iniciar el aviso. La Flor Solar cierra el recorrido antes del paso a Stitcho.

Las variantes visuales de los cuatro tramos del Claro se ajustan en `worlds/kilo-living-grove.js`. Cada tramo tiene su punto de entrada, imagen, paleta de respaldo y color ambiental. Los apoyos, enemigos, instrumentos y puntos de retorno siguen definidos por el recorrido de `systems/kilo-encounters-v606.js`.

## Historial de entrega de repertorios

1. **Kilo** — Claro y Bahía del compás; Tambor del Claro (360 PV, 2 fases); 100 flores y Ukelele del hogar. Repertorio V1 cerrado.
2. **Stitcho** — Archipiélago del Caos y cápsula en Bahía del compás; Núcleo Glitch (Error 626, 480 PV, 3 fases); 100 chispas del caos y Corazón Galáctico. Repertorio alienígena, 5 formas, roll, acrobacias, arcos eléctricos desactivables con J y 4 raíles móviles completados.
3. **Chispín** — Islas del Relámpago y Santuario del Trueno; Titán de Trueno (480 PV, 3 fases); 100 bobinas/rayos y Relámpago Dorado. Repertorio 100% Canvas vectorial, 5 formas (incluyendo Trueno Gordo), cadena J, blink K, tormenta L, remate I (Carrera Relámpago) y ultimate P (Tormenta Enlazada) completados.
4. **Michi** — Jardines de la Luna en el Claro personal; Espíritu Astral Felino (480 PV, 3 fases: zarpazo de sombra, lluvia de orbes y eclipse total); 100 sueños de Michi y Luna Soñadora. Repertorio 100% Canvas vectorial, 5 formas, ovillo J, ronroneo K, nueve colas L, remate I (Garra ascendente) y ultimate P (Cacería lunar) completados. CERRADO.
5. **Dragón** — Cordillera de las Brasas en la Caldera volcánica; Guardián del Núcleo Ígneo (480 PV, 3 fases: embestida ígnea, lluvia volcánica y sobrecarga solar); 100 brasas ancestrales y Dragón Celestial. Repertorio 100% Canvas vectorial, 5 formas, llamarada J, coletazo K, aliento de fuego L, remate I (Picado del cometa) y ultimate P (Vuelo volcánico), 4 corrientes térmicas ascendentes y 3 puertas de obsidiana completados. CERRADO.
6. **Dino** — Valle de los Gigantes en la arena del Coloso; Fósil de la familia.
7. **Frita** — Mercado Dorado en la Playa; Banquete Dorado.
8. **Pizza** — Reino del Horno en el Arrecife; Horno Estelar.
9. **Yomi** — Observatorio Astral en la Órbita; Constelación Eterna.
10. **Cuerno** — Bosque del Prisma en la Cumbre; Aurora Viva.
