# V514 · Stitcho, su sala y diagnóstico de movimiento

Entrega en rama `feat/v514-stitcho-room-edge-motion`, basada en `4e4eb247`. El encuentro sigue integrado en la campaña `w1-stitcho`: tres talleres, raíl real de mantenimiento y fauna del astillero. El Núcleo Glitch persistente de tres fases gana un quinto patrón exclusivo de esta sala: telegráfica dos pulsos bajos de costura, requiere saltarlos y deja una ventana habitual para contraatacar; el jefe histórico del hub conserva sus cuatro patrones. No se introduce una escena de demostración fuera del flujo.

## Movimiento y accesibilidad

El reloj del retrato seleccionado en `systems/title.js` usa `requestAnimationFrame` y `createFixedClock` a 30 fps con un solo paso máximo para evitar recuperación brusca tras frames perdidos; se pausa cuando el menú no está visible/activo y se rearma al volver a primer plano. En el Hoku Atlas actual, las tarjetas son miniaturas estáticas intencionadas y el héroe destacado se anima en `#atlas-stage`; la E2E mide ese escenario con hash de píxeles, no las miniaturas. La bienvenida de Stitcho tiene beats cronometrados independientes. Con `prefers-reduced-motion`, la bienvenida reduce deliberadamente el beat a pose neutra y omite efectos frontales, conservando solo respiración de amplitud muy baja. No se encontró en el código una causa demostrable de bloqueo exclusiva de Edge ni se modifica globalmente la preferencia del usuario.

## Caché

`sw.js` avanza de `ohana-803` a `ohana-804` para invalidar la caché estática con un número monótono superior al baseline. No se bajó la versión ni se alteraron hashes/query strings ajenos a esta entrega.

## Verificación

`npm test` — 2.065/2.065; `npm run release:check` — PASS (`ohana-804`, 4,99 MB); `npm run test:browser:selector-motion` — PASS (hash de píxeles del escenario destacado distinto a 450 ms); `npm run test:browser:atlas` — PASS en 1280/390/320 px; `npm run test:browser:stitcho-chapter` — PASS, piloto físico completo con evolución, guardián, sello y transición siguiente.

Las capturas del recorrido se inspeccionaron en Chromium/Playwright. Microsoft Edge no está instalado en el entorno (no se ejecutó prueba Edge); no se afirma validación específica de Edge ni se atribuye una causa exclusiva de Edge.
