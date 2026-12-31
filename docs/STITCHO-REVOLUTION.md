# Stitcho Revolution · ohana-824 · piloto

Reto de Gracián: coger un personaje y revolucionarlo entero —cada píxel,
ataque, forma, evolución, secuencia, participación, mensajes y momentos—.
Piloto: **Stitcho**. Si sale bien, plantilla para ir 1 a 1 con el resto.

## Qué se revolucionó

- **Arte/poses** (`characters/art/stitcho.js`): dos flourishes nuevos en el
  ciclo idle (6 en total): **descanso acurrucado** con respiro lento y «z»
  flotante, y **provocación** con balanceo de cadera, lengua fuera y garra
  llamando. Estado `rest` completo (cara dormida, antenas caídas). Celebración
  con órbita de chispas cian/magenta propia.
- **Movimiento** (`characters/stitcho-revolution.js` · `stitchoPoseBoost`):
  anticipación antes del zarpazo (se encoge y retrocede), extensión al golpe,
  estiramiento según velocidad de salto, follow-through de orejas/antenas al
  correr y caer, aplastamiento al aterrizar, respiro idle/rest. Todo se
  neutraliza con `reduceMotion`.
- **Ataques/kits** (`systems/abilities.js`): **Costura de caos** — alternar
  J plasma / K rollo / L caos cose puntadas visibles (✂); a la tercera, la
  habilidad sale potenciada (plasma +2 ráfagas, rollo +24f y armadura, caos
  +42f de baile) con estallido cian/magenta y grito en pantalla. Repetir la
  misma deshace una puntada; ventana de 6 s. Balance suave, sinergia legible.
- **Formas/evolución**: identidad escrita por forma (epíteto, acento, firma y
  línea de evolución memorable): del «huevo que muerde» a «la galaxia que
  eligió hogar».
- **Participación/mensajes/momentos**: banco de líneas contextuales
  deterministas (selector, idle, descanso, carrera, daño, victoria, colección,
  jefe, campamento y dúos con Kilo/Chispín/Michi) y `stitchoMoment()` que une
  evento + forma + pose + línea. Campamento actualizado con su voz nueva.
- **Interacciones**: la Costura premia jugar con todo el kit; los momentos de
  dúo nombran a sus compañeros; el descanso responde a la inactividad.

## Plantilla para el resto (1 a 1)

1. Módulo puro `characters/<héroe>-revolution.js`: formas, líneas, pose boost,
   sinergia de kit y momentos. Testeable sin DOM.
2. Arte: 2 flourishes nuevos + estado rest + celebración propia, aplicando el
   pose boost en el squash existente. Sin tocar el arte detallado restaurado.
3. Kit: una sinergia que premie alternar habilidades, potencia modesta y
   telegrafiada, sin romper contratos.
4. Campamento/selector/historia: líneas con su voz en los bancos existentes.
5. Tests guardianes del módulo + hoja de contacto Chromium antes/después.
6. Caché siguiente, `npm test` + `release:check` en verde, núcleo <5 MiB.
