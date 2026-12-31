# Identidad propia · alias heredados

Los héroes se llaman **Kilo, Stitcho y Chispín** en UI, ids canónicos
(`kilo`/`stitcho`/`chispin`) y archivos de arte
(`characters/art/kilo.js`, `stitcho.js`, `chispin.js`).

## Lo que queda y por qué

Los nombres heredados (`lilo`, `stitch`, `pikachu`) sobreviven solo
como **claves de compatibilidad de lectura**, nunca como identidad:

- `systems/save.js` (`ID_LEGACY`/`canonId`): partidas guardadas con
  el id viejo se canonizan al leer. Quitarlo rompería saves reales.
- Mapas alias equivalentes en roster, evolución, rig, sprites,
  costume, signature, specials, passives y similares: aceptan el id
  viejo de saves, red (compañeros con cliente antiguo) y contenido
  histórico, y resuelven siempre al héroe propio.
- Docs históricas (`PROGRESS.md`, auditorías, baselines offline):
  son registro, no se reescriben.

## Regla

Nada nuevo se nombra con el alias heredado. Cuando los saves viejos
dejen de importar (una migración mayor de guardado), los mapas alias
se pueden retirar de una vez; `canonId` es el único punto que debe
sobrevivir hasta entonces.
