# OHANA — Estrategia de integración (rama selectiva × PR #526)

**Fecha:** 2026-12-15 · **Ámbito:** decisión para STITCH (creativo) y SIMBA (técnico).
**Restricción:** no fusionar ramas indiscriminadamente; preservar el trabajo válido de ambas.

## Hechos verificados (git, 2026-12-15)

| Relación | Dato |
|---|---|
| PR #526 | `feat/living-world-v2-jungle-respond-from-525` → `main`, 27 ficheros, +936/−83, 26 commits sobre `main` |
| PR #531 | `feat/selective-home-content-20261214` → `main`, 50 ficheros, +2216/−172, 43 commits sobre `main` |
| Base común de ambas con `main` | `4865eb87` (ambas 0 por detrás de `main`) |
| Punta de PR #526 | `5a33dd9b` — **ancestro directo** de la rama selectiva |
| Selectiva frente a PR #526 | **17 commits por delante, 0 por detrás**: todo el trabajo commiteado de #526 ya está contenido en la selectiva |
| CI de la selectiva | workflows de campaña/aceptación en verde en las corridas de PR; `quality` fallaba por contratos visuales de 10 héroes (corregidos en `1f57ccc9`, matriz visual local PASS) |

## Riesgo oculto: trabajo sin commitear fuera de git

El clon `C:\Users\graci\Documents\Proyecto predeterminado\project-ohana` tiene
cambios **sin commitear** sobre la rama de PR #526 (`sw.js`,
`systems/michi-sanctuary.js`, tests de campaña de Michi y un `.manus-*.tmp`).
Ese trabajo no está en ningún commit y **ninguna estrategia de ramas lo salva
por sí sola**.

## Estrategia recomendada (en orden)

1. **Asegurar primero lo sin commitear.** En ese clon: commit explícito del
   trabajo de Michi/jungla viva en la rama de #526 (o stash nombrado), decisión
   de su autor/SIMBA. Nada de mover refs remotas antes de este paso.
2. **Un solo PR de integración hacia `main`.** Recomendado: usar PR #531
   (ya contiene los 26 commits de #526 + 17 propios), retitularlo con su
   alcance real y fusionarlo cuando `quality` esté verde. Cerrar PR #526
   como *superseded* enlazando a #531: sus commits ya viajan dentro.
   Alternativa equivalente: actualizar la ref de #526 a la punta selectiva
   (solo tras el paso 1) y cerrar #531. Nunca fusionar ambos por separado:
   duplicarían historial y pelearían por `sw.js`/revisiones offline y
   `tools/release-gate.mjs`.
3. **STITCH revisa el alcance creativo** de los 17 commits propios de la
   selectiva (encuentros familiares, expediciones cooperativas, memoria)
   antes del merge; SIMBA revisa gate/CI. Kilo V1 y producción quedan fuera
   hasta merge explícito.
4. **Tras el merge:** verificar en `main` la matriz `quality` completa y
   rehacer el precache offline si el merge resuelve `sw.js` a mano.

## Checklist de verificación §7 — estado y evidencia

| Área | Estado | Evidencia |
|---|---|---|
| Partidas nuevas | ✅ | Fixtures Node e2e sin memorias; actos de navegador desde guardados creados por el propio juego |
| Partidas antiguas | ✅ | Memoria familiar legacy sin `partners` (saludo genérico), unpack v2/v3 en la suite |
| Partidas recuperadas | ✅ | Migración transaccional `ohana.tmp` (tests existentes) + fixture estilo v503 en navegador |
| Campaña y expediciones | ✅ | CI de PR en verde (V600/V501/V494…); suite Node 2094/2094 local |
| 12 héroes · 60 formas | ✅ | Matriz visual local PASS con contratos derivados del roster (antes fijados en 10) |
| Controles físicos | ✅ | Recorrido de navegador con teclas reales U/E/D en los tres motores |
| Controles táctiles | 🟡 CI | Workflow *Mobile Menu E2E* en verde en las corridas de PR; no re-ejecutado en local en esta oleada |
| Chromium/Firefox/WebKit | ✅ recorrido | `family-bonds-return.mjs` PASS ×3 motores; matriz completa = CI |
| Rendimiento/accesibilidad | ✅ gate | Release Gate PASS, auditorías de layout de la matriz visual, beats con movimiento reducido ya existentes |
| Persistencia de recuerdos legítimos | ✅ | Round-trip `family:*` authored sí / falsificado no; `partners` sanitizado |

## Qué no hacer

- No fusionar #526 y #531 por separado ni cherry-pickear a ciegas.
- No mover la ref remota de #526 mientras el clon C tenga trabajo sin commitear.
- No tocar `main`/producción hasta que `quality` esté verde en el PR elegido.
