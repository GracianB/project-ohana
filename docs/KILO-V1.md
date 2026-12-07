# Kilo V1 — repertorio cerrado

Versión de juego: **ohana-445**. Referencia de personaje: **kilo-v1.0.0**.
Esta entrega cierra el diseño de Kilo; no declara terminada la V1 de toda la campaña. Cambios futuros de contenido se centrarán en los otros personajes. Se conservan correcciones necesarias de errores y compatibilidad.

## Estrategia

| Control | Función | Decisión |
| --- | --- | --- |
| H / F | Golpe cercano | Acercarse, abrir el combo y responder sin gastar recargas |
| J | Distancia: notas con rebotes | Acertar da pétalos y enlaza el golpe cercano |
| K, desde forma 2 | Defensa y movilidad | Vuelo libre 4,5–6 s, protección inicial de 0,2 s y reflejo de disparos; no cura ni protege todo el vuelo |
| L, desde forma 3 | Daño de área y recuperación | Guardianes durante 4–5 s; curación limitada por impactos reales; los pétalos mejoran alcance y daño |
| I, desde forma 4 | Remate de combo | Acertar H → J → H en cuatro segundos habilita seis segundos para activarlo; consume la oportunidad, concede diez fotogramas de evasión y atraviesa golpeando una vez a cada objetivo |
| P, forma 5 | Ataque de área con ritmo | Requiere 100 de barra ganados haciendo daño; tres señales con ventana de ±8 fotogramas; cada acierto mejora alcance y daño antes de resolver el golpe |
| U, desde bebé | Ayuda ofensiva | Compañero invulnerable que actúa dentro del escenario; recarga propia, independiente de I y P |

Cada lanzamiento de J y cada golpe H cuentan una sola vez en el combo aunque toquen varios enemigos o reboten. Repetir una tecla sin acertar no avanza. Recibir daño, morir o cambiar de sala cancela el progreso. Una habilidad bloqueada no consume recarga ni barra.

## Movimiento

Doble toque lateral en 16 fotogramas (unos 267 ms) para correr mientras se mantiene la dirección, a 1,4 veces la velocidad normal y con tope de 12 unidades/fotograma. Soltar, invertir, bajar o recibir daño detiene la carrera. Funciona con teclas, botones táctiles y cambios de dirección del eje del mando. La carrera no acelera el vuelo ni sustituye al dash.

Mantener salto permite modular la altura y planear. Pulsaciones nuevas permiten saltos adicionales según forma: uno en bebé/Kilo, dos en Ohana/Super y tres en Flor Solar. La repetición automática de una tecla no crea saltos nuevos. K dirige el vuelo en ocho direcciones y queda suspendida al soltar; no atraviesa el suelo ni evita los pozos al terminar.

## Presentación y sala

Cinco formas, pelo creciente, cuatro escenas de evolución con el poder desbloqueado, aro dibujado por detrás y delante del cuerpo, I con preparación/avance/golpe/recuperación y P con tres indicadores. Efectos sin círculos heredados de pantalla completa. Se respeta movimiento reducido.

Claro: jardín y palmeras, casa sobre pilotes, balsas horizontal/vertical, tres repisas frágiles, dos pozos con recuperación, secreto musical, diez enemigos repartidos y Tambor del Claro. Álbum persistente de 100 fragmentos y ukelele con escena de diez segundos al completarlo, disponible para cualquier héroe.

## Verificación de cierre

Pruebas de secuencia, orden incorrecto, repetición multigolpe, expiración, consumo, cambio de sala, daño, desbloqueos, daño del remate, barra/ritmo, vuelo/reflejo, curación por impacto, carrera y saltos. Recorridos reales de navegador con teclado y capturas de escritorio/móvil, cinco formas/cuatro evoluciones y álbum/peligros. La lista final ejecutada figura en PROGRESS.md.

## Cierre de fase 1 · ohana-452

El repertorio de ohana-445 se conserva. La selección mejora Bahía del compás con la escena de Kilo y Stitcho. Tambor del Claro pasa a minijefe de 360 PV y 100×76, con tres ataques anunciados, dos fases, recuperación y guardado de derrota. Se integra la campaña/cooperativo de main V451. El checklist compartido vive en CHARACTER-PHASES.md.

## Reapertura explícita · campaña V501

El usuario ha reabierto el trabajo de Kilo para la campaña por protagonistas. La referencia V445 anterior se conserva como historial del repertorio. V501 mantiene arte, daño base y umbrales; las formas intermedias conservan la levitación temporal. Flor Solar añade vuelo sostenido con K, otra K desciende y el daño aceptado lo interrumpe. El aura ofensiva/reflejo mantiene su duración máxima de seis segundos. J puede dirigirse durante ese vuelo; su uso normal conserva rebotes y búsqueda. El Claro del Mundo 1 incorpora sus cuatro encuentros, crecimiento por notas, ruta opcional de carillones y respuestas aéreas del Tambor. La sala y el Tambor del Mundo 2 conservan sus reglas previas. Detalles y alcance de validación en V501-AVENTURA-CLARA.md; contratos para las demás salas en CAPITULOS-IDENTIDAD.md. No se declara aceptación humana del balance ni publicación.


## Reapertura V503 por prueba humana · 24/10/2026

El usuario completó Claro de Kilo y señaló enemigos sin amenaza, jefe trivial y
forma final/candados sin desbloquear. Se revisa la dificultad del capítulo; el
contrato histórico del hub permanece. Los cuerpos de los enemigos de las notas
hacen 8 de contacto y 14 durante ataque anunciado; sus PV siguen la etapa
65/100/150/200. Tambor pasa a 150×118 y 540 PV. Requiere cuatro notas y forma final
antes de despertar, blinda avisos/ataques y abre recuperaciones de 54 frames con
180 de daño máximo cada una, compartido por todos los impactos/auras/compañeros.
Así debe ejecutar varios patrones antes de caer. Carga 7/9, proyectiles 20, daño
corporal en ataque 22; el hub conserva sus valores anteriores.

Se elimina el retorno temprano de crecimiento con sello ganado: un save legítimo
que ya completó las notas recupera su mínimo de 420 XP, sin repetir puntuación.
HUD y flores indican nota → forma. Los cromos del álbum se explican como opcionales,
independientes de XP y evolución. La dificultad final requiere otra prueba humana;
no se considera aceptada por sobrevivir un piloto automatizado.


## Reapertura visual y de claridad V506 · 25/10/2026

El usuario pide blanco/halo para Flor Solar, I comprensible y objetivos mejor
presentados. Forma final de Kilo: blanco marfil, hojas menta y halo natural en vez
del abanico amarillo; se conserva su cara, rig, repertorio y paisaje. I cuenta tres
ataques distintos H/J que realmente aciertan en cualquier orden y queda preparado
hasta usarlo, sin cuenta atrás. El mismo lanzamiento no cuenta varias veces.
Guardianes L son brotes/espíritus de hojas con geometría de daño conservada.
Las flores usan pétalos curvos, hojas y un progreso real; la entrada muestra al
actor animado y el paisaje claro. Se requiere nueva aceptación humana.

## Reapertura explícita V643

El usuario vuelve a pedir mejoras de trajes y especiales y señala que el aro de L parece inmóvil. Las cinco formas reciben sastrería y bordados que siguen el torso existente. El aro mantiene sus dos mitades de profundidad y añade joyas asimétricas que hacen visible el giro. Su reloj independiente usa el inicio local o la duración replicada: lanzar J no lo reinicia. Se conservan daño, curación por impactos, tiempos, vuelo, combo y controles.

## Ascensión de Kilo · ohana-805

La ascensión es una capa aditiva del Claro de Kilo. No sustituye el capítulo
existente ni el Tambor del Claro: añade un miniboss intermedio, coleccionables y
reglas de combo para quienes exploren la ruta con Kilo.

### El Cangrejo Tamborilero

En la arena central del segundo acto espera el **Cangrejo Tamborilero**
(`w1-kilo-tamborilero-v803`, 300 PV). Su coraza tiene dos arcos de escudo y solo
cede ante el diapasón L o el Gran Calipso I. Cuando se abre, H y J hacen daño
completo; fuera de esa ventana, el escudo reduce el golpe al 18 %. Alterna cuatro
patrones anunciados: redoble de suelo, pinza, notas dirigidas y doble compás. Al
50 % de vida entra en fase dos, acelera los avisos y combina patrones. Derrotarlo
concede 400 puntos, dos corazones y los secretos persistentes `kilo-miniboss` y
`kilo-miniboss-no-hit` en la sala `w1-kilo`.

Tres élites acompañan la ruta y enseñan sus debilidades: **Rana Coro** (salta y
convoca refuerzos), **Avispa Directora** (marca zonas desde el aire) y **Flor
Metrónomo** (dispara pulsos acompasados). Sus auras permiten reconocerlas antes de
entrar en combate.

### Compás, ataques y remate

- H encadena el **compás**: cada golpe distinto sube el multiplicador hasta ×5 y
  añade +6 % de daño por nivel. La ventana se refresca con aciertos y se pierde al
  recibir daño.
- Los golpes aéreos hacen ×1.28 y dibujan una onda de percusión al aterrizar.
- J lanza la nota de siempre; con combo ≥2 añade un eco que remata al mismo
  objetivo.
- K mantiene el vuelo y suma 45 fotogramas de aire; cada partitura encontrada
  añade otros 30.
- L despliega el diapasón: una onda de radio 280 que rompe escudos.
- I queda listo con evolución ≥3 y combo ≥3. El **Gran Calipso** barre un radio de
  330, resetea el compás y es la respuesta más segura a la coraza del miniboss.

### Conchas, partituras y plataformas

Hay **12 conchas de calipso** (`kilo-conch-*`) repartidas por las plataformas del
Claro y **3 partituras** (`kilo-scroll-*`) que revelan la estrategia del combate.
Las conchas se guardan en `kiloAscensionProgress`; las partituras se leen con E y
quedan contadas en el HUD. El HUD **COMPÁS DE KILO** muestra el multiplicador, si
I está listo, las conchas y las partituras.

La ascensión añade dos plataformas dinámicas: un ascensor de bambú en x≈3650 que
sube y baja, y una repisa frágil en x≈6320 que aguanta 120 fotogramas, cae y
reaparece a los 240. Los arcos de bambú, faroles, pétalos y conchas tienen capas
de profundidad propias para no confundirse con el terreno sólido.

### Estrategia recomendada

1. Limpia la ruta con H y J para mantener el compás antes de entrar en la arena.
2. Guarda L para el escudo; no gastes I hasta que el cangrejo esté abierto.
3. Si el Tamborilero empieza el redoble, salta y castiga desde el aire: la onda de
   aterrizaje suma daño y mantiene el multiplicador.
4. Busca las tres partituras: además de contar para la recompensa, alargan el
   vuelo y facilitan la fase dos.
5. Termina sin recibir daño para desbloquear `kilo-miniboss-no-hit`.

### Verificación

`tests/kilo-ascension.test.js` cubre geometría, idempotencia, combo, escudo, IA,
recompensa y lectura de partituras. `tests/browser/v803-kilo-ascension.mjs`
comprueba el miniboss, el HUD y una concha en un navegador real. La suite completa
(`npm test`) y el gate de release deben seguir en verde.


## Reapertura audiovisual de Kilo · V804 / ohana-805

El Tamborilero recibe una entrada con bandas cinematográficas, una tarjeta de segunda fase y una despedida cómica cuando vuelve la música al vado. I (Gran Calipso) muestra un remate de anillos concéntricos y título en pantalla, distinto según la potencia consumida. La puesta respeta la opción de movimiento reducido.

Las partituras leídas con E abren una tarjeta temporal con título y consejo de combate; el eco de J se representa con notas orbitales. Las cinco formas diferencian la bufanda; las evoluciones altas añaden un prendedor de flor y la forma final un halo propio. El bosque incluye pequeños músicos decorativos y algunas conchas tienen reacciones humorísticas, sin alterar las recompensas ni el daño.

`drawKiloAscensionCinematic` se prueba con la cinemática de despertar y el Gran Calipso; las diez pruebas de `tests/kilo-ascension.test.js` pasan.
