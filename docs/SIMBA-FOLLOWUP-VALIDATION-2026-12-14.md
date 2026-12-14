# SIMBA follow-up: validación local — 14 de diciembre de 2026

## Alcance y trazabilidad

La PR #526 (`feat(living-world): jungle responds to player (v2 vertical slice)`) continúa siendo una rebanada de mundo vivo para **Jungla Alta**. No debe describirse como campaña completa validada ni como integración de OHANA HOME. Según el estado confirmado por el propietario, #526 sigue abierta y sin fusionar, en `5a33dd9b4b40640a0fd5faecf442f51f0b58bef9`.

Esta reparación está aislada en la rama local `fix/simba-michi-route-and-roster-20261214`, basada en ese mismo SHA de `origin/pr-526`. El trabajo local añade correcciones de control físico de la ruta de Michi y amplía el audit U al roster canónico de 12 héroes. No modifica la rama remota de #526.

## Validación local ejecutada

- `npm test`: **2078 passed, 0 failed, 0 skipped**.
- `node tests/browser/all-hero-u-protection.mjs`: **PASS**, casts U reales de los 12 héroes canónicos, sin estado falso `hurt`.
- `node tests/browser/v513-full-campaign.mjs`, ejecutado desde un save limpio y sin `OHANA_CAMPAIGN_RESUME`: **PASS**. Diez capítulos/sellos, las cinco formas (índices 0–4) para cada héroe, descubrimientos de Act II, rescate/duelos de los diez héroes, cuatro fases reales de Quimera, derrota, cinemáticas y pantalla final. `full-campaign.json` informa `won: true`, `finalDeaths: 0`, `errors: []`.
- Los capítulos no-Kilo registraron tres descubrimientos cada uno (27 en total); Kilo completó sus cuatro instrumentos authored y no usa la expedición genérica de Act II. La hoja de resultados refleja esta distinción, en vez de atribuir falsamente tres descubrimientos genéricos a Kilo.
- El capítulo de Frita completó sus tres descubrimientos en la campaña física y está incluido en la pasada fresca. No se ejecutó una segunda copia de la misma campaña únicamente para invocar wrappers históricos.
- `node tests/browser/v487-eight-physical-seals.mjs` y `node tests/browser/v494-quimera-hud-physical.mjs` son wrappers que importan exactamente `./v513-full-campaign.mjs`. La pasada fresca anterior ejecutó directamente ese mismo módulo sin resume. Además, la suite unitaria incluyó `tests/world1-quimera-hud-isolation.test.js`; las cuatro capturas reales V494 de fases 1–4 se generaron y preservaron.
- `npm run release:check`: **RELEASE GATE PASS** (`ohana-802`; 12 personajes, 5 formas, 10 salas; 442 módulos runtime en precache y 536 recursos existentes).
- `git diff --check`: sin errores de whitespace. Git muestra avisos normales de conversión LF→CRLF al editar los cuatro tests en Windows.

La frase histórica del workflow V487 (“thirty real discoveries”) no coincide exactamente con el modelo actual del test: Kilo usa cuatro instrumentos en lugar de expedición genérica, y los otros nueve héroes aportan tres descubrimientos cada uno. El criterio real actualmente ejecutado comprueba cada capítulo y sus objetivos authored, no un contador artificial de 30 expediciones genéricas.

## Archivos cambiados en la rama

Solo hay cambios de pruebas/regresión y esta nota:

- `tests/browser/michi-campaign-route.mjs`: predicados de descenso físico a la ruta inferior y al eco.
- `tests/browser/v513-full-campaign.mjs`: sincronización de la zona física de Michi, descensos con control real y diagnóstico de ruta.
- `tests/michi-campaign-route.test.js`: regresiones deterministas para esos casos.
- `tests/browser/all-hero-u-protection.mjs`: contraste dinámico con los 12 IDs del roster canónico.
- `docs/SIMBA-FOLLOWUP-VALIDATION-2026-12-14.md`: esta delimitación de alcance y evidencia.

No se cambiaron módulos runtime, assets, `sw.js`, HOME, PIXAR, DREAMWORKS, PANDORA, producción ni archivos del repositorio multiplayer. Por tanto, estos cambios de test/documentación no introducen una app secundaria, copias anidadas ni una integración runtime paralela; la compatibilidad de producto con esos laboratorios no se reclama porque no se modificó producto.

## Evidencia preservada y hashes SHA-256

Copia preservada de la campaña fresca, cuya integridad se comprobó por SHA-256:

`D:\GitHub\ohana-pr526-evidence-20261214\fresh-campaign-20261214-1745\`

| Archivo | SHA-256 |
|---|---|
| `campaign-progress.json` | `343E6B6225FCFD21DC5759CB554D838591D40E01BD667197AAC5704A3659BC32` |
| `campaign-ending.png` | `CF5A540C5F2B13785A892F352FBB43EE37B0A26D5DA43E2B8F04E7B8942B68E5` |
| `full-campaign.json` | `FB118362BA1C6840E4038ACFAC813C07C1AF61C583B99B82951BF6F10D7D9383` |

Las cuatro capturas V494 están en `v494-hud-phases/` bajo esa carpeta y sus hashes se verificaron al copiarlas:

- Fase 1: `0E4E3E196A307DC3940BE5643E63262B4FDE1997187D8DE91207EAFDF33F157A`
- Fase 2: `59C88EA104C1BD33D3B27D51308AB3B93C74877C247AEE3BF92489546AABA7A5`
- Fase 3: `AB53157432986991C9209A17F1856BD73459AFEC1BAB2C4AED3E16AEED2AD578`
- Fase 4: `2787CA2E1C3CC68B96C72A92E581F4A4C87F2C86CC1F3B886C982F6B1FFB6F59`

La pasada reanudada previa permanece aparte en `D:\GitHub\ohana-pr526-evidence-20261214\resume3-completed-1702\` y no se usa como sustituto de la pasada fresca.

## Límites y estado de entrega

Estas son comprobaciones locales automatizadas en Chromium/Node sobre el worktree basado en #526; no son una re-ejecución de GitHub Actions ni una prueba en teléfono físico. El fallo previo de despacho (“session execution target changed before dispatch”) dejó de reproducirse más tarde en el mismo Juncho/workspace y sin cambiar permisos; la causa raíz no quedó demostrada y no se alteraron permisos globales.

La rama de seguimiento se conserva únicamente en local para revisión; no se hará push ni merge en esta entrega. No se ha vuelto a ejecutar CI remoto. El despliegue público no se modificó. La campaña completa aquí validada es independiente del scope de jungla de #526; los dos estados deben permanecer diferenciados en la revisión.
