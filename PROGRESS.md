ohana-845 · **Sala Viva: las 12 salas dejan de ser fondos pegados.** Denuncia de Gracián: en Kilo los fondos cambiaban al avanzar (4 paneles WebP por zona de jugador con crossfade corto en `kilo-living-grove.js`). Doce agentes, uno por sala, entregan `worlds/salas/<heroe>.js` con contrato único (`drawSala`+`drawSalaForeground`, parallax continuo de `cam.x`, sin switch por zona, paleta que interpola con el progreso, landmark que se acerca, fauna ambiental, reacción a jugador/enemigos/jefe, foreground de bordes, `reduced` congela, ≤2 gradientes y presupuesto de ops medido con ctx contador por sala). Despachador `worlds/sala-viva.js`: carga bajo demanda por capítulo con import literal, normaliza el reloj de cada sala (frames/segundos/ms), progreso continuo (estaciones 65% + avance 35%), IA constelación sobre la senda de Yomi, Nácar y Michi como capa viva sobre sus bases funcionales, Kilo conserva columnas de viento y puente en sus cajas exactas; mientras una sala carga se pinta el fondo anterior. Arreglo de raíz en el despachador: `moveTo` antes de cada arco/elipse, porque Canvas une con cuerdas las formas agrupadas en un path y pintaba triángulos entre notas/orbes. Verificado con hoja de contacto en Chromium (Kilo/Stitcho/Michi corregidas tras verla) y guardián `tests/salas-vivas-845.test.js` (14 tests: contrato, presupuesto, continuidad en las viejas fronteras 2400/4800/7200, reduced determinista, sin azar ni shadowBlur). Compensación offline: las 12 salas (217 KB) nacen en `CORE_JS_EXCLUDED` con precache completo; el despachador entra en el núcleo. Falta playtest de Gracián sala a sala y ajuste fino de alfas sobre las bases de Nácar/Michi. Caché `ohana-845`.
ohana-844 · **Kilo oleada S: presencia — se ve, respira y mira.** Escala óptica +18% con un solo mando (`KILO_VISUAL_H` [60,72,82,92,104] → [71,85,97,109,132], F4 +27% porque el paso F3→F4 era +4%; `OPTICAL_SCALE` medido y hitboxes intactos, sigue siendo la pequeña) y coherencia menú/juego (Kilo entra en `HERO_HEIGHT_TARGET` [70,78,90,110,128], deja de caer a la curva genérica). Contorno cálido doble pasada solo Kilo en `presentCharacter` reutilizando la hoja `ink` sin canvas nuevo (halo atardecer `#ff9a5c` alfa 0,55 a 5,2·ps + núcleo ciruela `#2a1220` a 3,0·ps; resto de héroes intactos) + rim cálido en pelo (`HAIR_HI` `#b07a8c`, segundo arco `#ffd9a0`, mechones `#a87f92/#8a6a80`) y vestido (shine 0,45→0,6). Presencia constante: pétalos `drawFlavor` desde bebé (F0 n=2, F1 n=3, alfa ×0,7), anillo de suelo también F0, firma de evolución con suelo de actividad 0,22 en idle (fuera en `reduceMotion`) y `applyHula` deja de anular el fx (notas/hibiscos alternando por frase de 1,6 s, F0 solo flores). Idle que respira: `kiloIdleBeat` puro en el arte (ciclo 7,2 s = descanso 3,0 con peso que cambia de pie, ukelele a la espalda, fx `petal-drift` y presencia por fin activa → provocación ≤1,2 s con blend 0,15 s, guiño+golpe de cadera+rasgueo, F3 saludo con bastón sin segundo instrumento y F0 palmas con chupete fuera solo en el pico → frase hula 1,6 s → descanso; con enemigo en `focus` la provocación se adelanta a 1,2 s; `reduceMotion` o reloj sucio siempre descanso) sustituyendo al dance perpetuo en `draw.js` con las prioridades vuelo/cast/entrada/remate/finale intactas por encima, flourish genérico desactivado para Kilo en el rig (`need: Infinity`, su 80f=1,33 s superaba el límite) y condición de presencia relajada a idle sin dance. Hula legible por amplitud, no velocidad (mismo periodo 1,6 s: hip ×7,5 |hip|≤8,5, lean/head/step/heel/dip/skirt/manos según spec; la de combate hereda la frase). Sin archivo runtime nuevo, sin combate/save/hitbox/desbloqueos; compensación offline: margen inicial 23.167 B, crecimiento del núcleo ≈5.502 B en archivos ya precacheados y margen final 17.665 B, sin exclusiones nuevas. Guardianes: `tests/kilo-presencia-v2.test.js` (8 tests: escala/H efectiva/paso F4/menú/hitboxes, hula, ciclo idle y focus, presencia en descanso/provocación y no en dance, provocación por forma, pétalos/anillo/firma, contorno/rim, flourish desactivado) + pins actualizados a conciencia (banda 826 ratio Stitcho/Kilo 1,27–1,39× → 1,05–1,20× con bbox Kilo esperado [73,78,92,113,138] pendiente de remedición en navegador, `kilo-hula` |hip|≤6 → ≤8,5, escala en intro-kilo-v350, versión en 828/830). Fuera y declarado S2: HUD Flor de compás + MAYOR en duración + audio de mudos U/I/P (no mezclar kit con presencia en una PR); silueta 32 px gesto a gesto y voz contextual quedan M, sala Claro y tema `kilo-song`/film después. Falta captura antes/después (sala oscura y clara, idle 15 s, F4 sin recorte en canvas U=280) y remedición de bbox en navegador antes de fusionar. Caché `ohana-844`.
ohana-843 · **Stitcho oleada S: coser se ve en el mundo; se acabó el spam J-K-J.** Módulo puro `systems/stitcho-costura.js` copiado del prototipo verificado de la revolución por héroe (`STITCH_TUNING`, `nextStitchV2`, anclas/segmentos, tirantez, eco, trampa, tirón, HUD y tutorial; sin DOM ni RNG). Anti-spam: potenciar exige los 3 slots distintos en cualquier orden, repetir el primero es nudo (no suma, no deshace, no refresca), ventana 6→5 s y aguja caliente 3 s tras potenciar; candados por forma (bebé solo cose J). Botones ✂ en el mundo (uno por puntada, máx. 3, forma+letra+color por slot) que migran al primer enemigo acertado en ≤90 ticks (bolts J vía `pr.stitchSlot` en game.js, bodyHits K, pulso L); hilo jugable: tirantez >190 px como desplazamiento acotado ≤2,2/tick tras la IA (boss masa infinita), eco de daño 20 % tope 10 CD 30 no recursivo con empuje compartido, trampa por cruce (1 vez/enemigo/segmento, armado 24 ticks, snare 45), trampolín del jugador, tirón al potenciar con choque 14 + stun 24 y botones cortados a los 12 ticks; J potenciada 6–7×16 → 5–6×16 (80–96) + eco; L parche +24 radio/+4 daño dentro del triángulo. HUD pips ●J/▲K/■L con «falta X», candados 🔒 por forma, barra de ventana/lockout y `aria-live` solo en ready/empower, actualizado en sitio sin reconstruir la barra (826); tutorial 4 etapas en el coach + ayuda del kit y hint de sala reescritos. `reduceMotion`: hilo recto sin comba ni vibración. Estado `_stitchAnchors/_stitchPending/_stitchTutorial` transitorio de sesión, sin save ni hitboxes; el hilo solo afecta a enemigos IA; escala 826 y Kilo intactos; cooldowns J/K/L intactos. Compensación offline: margen inicial 4.680 B, así que `systems/stitcho-costura.js` nace en `CORE_JS_EXCLUDED` y `systems/stitcho-chapter-art-v607.js` (32.410 B) sale del núcleo a bajo demanda, como el arte de capítulo de Cuerno/Pizza/Frita; ambos con precache completo y exclusiones declaradas en el guardián offline; crecimiento del núcleo ≈13.923 B y margen final 23.167 B. Guardianes: suite del módulo 11/11 (`tests/stitcho-costura.test.js`) + `tests/stitcho-843.test.js` de integración (J-K-J nudo, J-K-L potenciada + lockout, botón migra/undo/limpieza, eco una vez, tirón+choque+corte, caducidad, HUD/coach/ayuda, aislamiento). Fuera y declarado para oleadas siguientes: Puntada Madre en el cuerpo + bola por distancia, sala Archipiélago (despacho de especies/cast firma/puntadas cosibles), audio Costura + tema `astillero` + film, y U/I/P jugando con el hilo. Falta playtest (ciclo potenciada ~5–6 s con L en el ciclo, formas 1–2 sin potenciar) y revisión visual del hilo/HUD. Caché `ohana-843`.
ohana-842 · **Cuerno oleada S+: el kit suena en Sol, galopa a 4 tiempos y el Compás del Alba marca herraduras (con Eclipse).** Módulos puros copiados de la revolución por héroe: `engine/cuerno-audio.js` (recetas gleam/gallop/rainbow/hoof/eclipseIn/eclipseOut con corrección N() −9 semitonos para sonar en Sol —motivo Sol–Si–Re—, gate de cascos máx. 4/s, banco de voz determinista `cuernoMoment`; gallop con `prrrf:false` porque el resoplido ya suena como `rainbowPuff` en la cornada), `systems/cuerno-compas.js` y `characters/cuerno-gallop.js`. Audio registrado en BANK sustituyendo las recetas 831 fuera de raíz + envoltorios `cuernoHoof`/`cuernoCompasNote`/`cuernoMotif`; voz cableada en selector (campamento conserva sus 3 líneas), jefe, victoria, dúo U con Kilo y Eclipse/salida. Galope transversal 4 tiempos offsets [0,.12,.50,.62] en `cuerno-v373.js` (adiós trote diagonal: legSwing[0,2,1,3], dos suspensiones, stretch 0,94–1,08, bob −3,2u, lean, cabeceo contrafase, crin con lag y bandera, cola lag 0,18, orejas plegadas ∝ velocidad), poses idle ≤1,2 s rotando paw/toss/sneeze/bow/prance y descanso a los 6 s (rig: flourish genérico desactivado para Cuerno e `idleT` expuesto; huella de caché con cubeta idle), cascos 2+2 con polvo en apoyos 0,12/0,62. Compás del Alba enganchado en `useAbility`→`castCuerno` (nunca casters muertos; el tiempo solo se compromete si el lanzamiento se confirma): alternar J/K/L marca 3 tiempos en ventana de 6 s (repetir no castiga ni refresca), nota por tiempo, cierre potenciado (J+ lanza extra y ×1,25, K+ vx=max(15,vel·2,55) y estela 4 s con ticks ×1,5, L+ radio ×1,3 y 3 estrellas de sueño 1 s) y corona; HUD permanente espejo Costura fuera de `abilityBarKey` con herraduras ∩ dorado/rosa/arcoíris, barra de ventana, coronas ☾ y etiqueta ECLIPSE — L. Eclipse completo como evento: 3 coronas + L lo dispara (no Estampida) 4,2 s anticipación (duckMusic) → contacto (eclipseIn + anillo (30+evo·8)·pw, jefe 50 %) → totalidad 2 s (L bloqueada sin cobrar cd, J lanza de corona que perfora todo y clava estrella 2 s, K i-frames 0,2 s, no-jefes pierden objetivo 1 s, jefe +25 % daño recibido) → salida (eclipseOut + anillo) → resaca; cooldown de coronas 45 s (F5 30 s), cancelación si golpe >15 % HP en anticipación perdiendo 1 corona, velo visual sin flash y luna en HUD; morir apaga tiempos y conserva coronas. Balance M: H 13→19 (melee 0,65→0,85 y sig.dmg +2; F5 32), H en galope ×1,35→26 y empuje ×1,4 refrescando la ventana, J/K 19→22, L 25→30, tick de estela L/6→L/5, avisos J/K/L 10/16/30→7/10/24 y cooldown único K 1600→1400 ms (kit 96→84 f). Estado `_compas` transitorio de sesión, sin save ni hitboxes; Kilo intacto. Compensación offline: margen inicial 6.716 B y crecimiento del núcleo ≈17.391 B, así que los 3 módulos nuevos nacen en `CORE_JS_EXCLUDED` y `systems/cuerno-chapter-art-v610.js` (15.355 B) sale del núcleo a bajo demanda, como el arte de capítulo de Pizza/Frita/Chispín/Dragón; los cuatro con precache completo y exclusiones declaradas en el guardián offline; margen final 4.680 B. Guardianes: suites de módulo 64/64 (audio 20 + compás 25 + galope 19) + `tests/cuerno-842.test.js` de integración (BANK desmudo, balance/TTK, compás/corona, repetir sin castigo, cast fallido sin comprometer, Eclipse disparo/bloqueo/anillo/cancelación, galope/HUD/voz). Fuera y declarado para oleadas siguientes: sala potros/zorro/suelo por sector, tema `prisma` (viaja en el módulo sin registrar en THEMES hasta que Gracián lo oiga; hoy hereda `cueva`), frase de canon Eclipse, régimen de velocidad luz −30 %/sombra +20 % en totalidad (solo pérdida de objetivo y jefe +25 % entraron), escala óptica (sin número en spec: no inventada), provocación sin emote que la dispare y superficies de casco por sector (suena prisma por defecto). Falta escucha real (J a cd 480 ms, K sin prrrf duplicado, cascos a galope máximo), hoja de contacto del galope/HUD y playtest del Eclipse. Caché `ohana-842`.
ohana-841 · **Pizza oleada S: el horno se juega y el queso lo cuenta.** Módulo puro `characters/pizza-oven.js` (zonas frío [0,30) / tibio [30,70) / al rojo [70,100) / quemado 100; tibio identidad total demostrada evo 0–4 sin doble conteo con `flow` —al rojo tope ×1,32, quemado ×1,54—; subidas anti-farmeo con dedupe por id y topes por disco/swing/aire; decaimiento −2,5/s tras 2 s, correr +1,5/s, daño −12 con throttle; ventilación manteniendo K ≥400 ms en suelo −20/s suelo 45, válvula disponible aunque K esté en cd y sin retrasar el hilo —mantenido genérico de poderes en `engine/input.js`, teclado y táctil, keyup limpia aunque `!canAct()`—; quemado 2,5 s con drenaje 1 HP a 1 s y 2 s suelo 1 HP y ventilación forzada a 45 con empuje radio 120; salidas P consume −40 suelo 30 y U bloquea 85 durante 6 s restaurando `clamp(pre,35,85)`). Cableado J/K/L/H/pasiva/hurt/tick/orbe escribiendo `p._pizzaTemp` cada frame: snapshot al lanzar (J rebotes, K alcance solo enemigos con arrastre de grandes al rojo y plataforma intacta, L +25 antes del snapshot —desde 45 sale al rojo, desde 75 quema con ⚠ en el slot—, I/P plano tibio 35/45/40 exactos, enlace J→K +8 si conecta, rebote pasivo con tope `jumpPower·1,15` y salto extra al rojo, velocidad suelo por zona ×0,35 ventilando ×0,85 recuperación sin tocar aire/salto, H y poderes bloqueados ventilando salvo K). HUD termómetro permanente espejo Costura fuera de `abilityBarKey`, sin `innerHTML` ni `aria-live`, marcas 30/70/90, anti-flash (eventos térmicos sin `g.flash`, flash Pizza L/U ≤5, pulso 0,8 Hz solo al rojo, quemado sin parpadeo, temblor ±1 px 2 Hz, `reduceMotion` apaga movimiento no información) y ayuda del kit con ventilación/quemado telegrafiados. SFX de horno/queso/ventilación + motivo La–Do#–Mi (`pizzaMotif`/`ovenBell`/`cheeseStretch`/`ventWhistle`/`overheatWarn`/`steamBurst`/`doughSlump`, silbidos de estado re-disparados en tick). Queso visible: contrato puro `pizzaCheeseVisual` (default tibio 35 sin kit, continuo sin pop en 70, LOD mini/mid/full), 3 hilos frontales con tensión, 7 burbujas que respiran, bordes tostados/quemado, vapor en S desde 55, squash/drips por temperatura y huella de caché temp/5+LOD+reloj `floor(t/3)` solo Pizza. Estado `_oven` transitorio de sesión, sin save ni hitboxes; ids `pepperoni/cheese/oven` y cds intactos; Kilo intacto. Compensación offline: margen inicial 11.659 B y crecimiento del núcleo ≈22.588 B, así que `characters/pizza-oven.js` nace en `CORE_JS_EXCLUDED` y `systems/pizza-chapter-art-v615.js` (17.645 B) sale del núcleo a bajo demanda, como el arte de capítulo de Frita/Chispín/Dragón; ambos con precache completo y exclusiones declaradas en el guardián offline; margen final 6.716 B. Guardianes nuevos `tests/pizza-oven.test.js` + `tests/pizza-cheese-personaje.test.js` (22 tests: zonas, tibio identidad, rotación/dedupe/decaimiento/correr/daño/histéresis, ventilar 399/400/suelo, quemado drenaje/forzada, salidas P/U, HUD/anti-flash/input/aislamiento, contrato/LOD/huella). Sala «La cena que el Eco enfrió», tema `forno`, voz y poses quedan para oleadas siguientes; falta hoja de contacto 4 zonas, escucha y playtest de ocupación. Caché `ohana-841`.
ohana-840 · **Frita oleada S+M: velocidad que se ve y Punto de sal solo-movimiento.** `characters/frita-revolution.js` puro y determinista (plantilla Stitcho): velocidad visible en 4 capas ∝|vx| (lean/squash, 6 fantasmas, estelas navy, chispas de aceite pool 90) apagándose en <0,25 s y neutra con reduceMotion; chispas de aceite con flotabilidad/pop fuera del `salt` compartido (Pizza lo conserva); poses flourish 66/72 (≤1,2 s) con ciclo de 6 —siesta en el cartón y «ven, que te frío»—; paleta dorada `#ffcf3a`/navy `#2c4aa6` con progresión dorada sin alternar rojo. Punto de sal: solo el movimiento carga el salero (correr +1/90 px sobre el 50 %, derrape +12/enemigo máx. 3, géiser +15 al lanzamiento real, corrección J +8 una vez por vuelo, pizca +10; impacto J y charco K no cargan), decaimiento −3/s (−6 quieta) tras 4 s, daño −25 o −1 s de ventana, gracia 2 s; ventana 5 s con velocidad ×1,18, 200 ms de invulnerabilidad de entrada y J/K/L potenciados una vez por ventana (J +2 granos y corrosión de escudos —2 pilas rompen 4 s, inmunidad 2 s al reformarse—, K ancho ×1,40/tick 6/freno ×0,45, L +1 columna y aviso 8f). HUD salero permanente espejo Costura fuera de `abilityBarKey`: pizcas 34/67/100, barra y «CASI AL PUNTO…» a 80 con histéresis. Sal = estado transitorio de sesión, sin campos persistidos ni hitboxes tocadas. Compensación offline: margen inicial 9.371 B y crecimiento del núcleo ≈9.326 B, así que `characters/frita-revolution.js` nace en `CORE_JS_EXCLUDED` y `systems/frita-chapter-art-v614.js` (11.552 B) sale del núcleo a bajo demanda, como el arte de capítulo de Chispín/Yomi/Dragón; ambos con precache completo y exclusiones declaradas en el guardián offline; margen final 11.659 B. Guardián nuevo `tests/frita-revolution.test.js` (11 tests: capas/pools/fade, tabla de carga, decaimiento/gracia, potenciación 1×slot, HUD/histéresis, corrosión, aceite determinista, poses, paleta e integración). Curva visual ×1,15, audio Fa–La–Do y oleada L (Mercado/Eco) quedan para oleadas siguientes. Caché `ohana-840`.
ohana-839 · **Dino oleada S: kit honesto, coloso que crece y bebé con cresta.** S1 parche kit re-anclado sobre 838 (6 archivos en conflicto por oleadas posteriores, resto `git apply` limpio): ningún texto promete K aérea al bebé —8 sitios dicen ↓ o `{fall}`/`fallKey(evo)` con helper `keyUnlocked` sobre `POWER_LEVELS`, sin forma conocida se asume bebé— y la K aérea de forma ≥1 iguala el pisotón (vy 13→16, gate intacto). U Modo coloso crece de verdad 1,45× anclada a pies (`characters/dino-revolution.js` puro: crece en 12 ticks, meseta, encoge en 30; hitbox jamás tocada) con barra y segundos en el HUD. Sinergia Eco de Huella ↓→J→H (las tres acciones del bebé, ventana 6 s, repetir deshace una huella, H multi-hit cuenta una): el siguiente pisotón resuena +30 % radio/+25 % daño con armadura breve, HUD permanente espejo Costura fuera de `abilityBarKey`. S2 bebé por valor: cresta crema de 3 brotes con punta hoja y balanceo con retardo (central sobresale ~8 px sobre el caparazón, bbox alfa medido 71–73 px con cuerpo de 64 y curva/anatomía intactas), panza media luna sobre la cáscara a alpha 1 con segmentación, banda dorsal oscura, manchas f0 `#4c9a3e`, doble contorno rim crema + under-rim tinta (borde mediano medido 13,7:1 y 10,0:1 contra los verdes del capítulo), silueta f1 cerrada con 2 protuberancias dorsales y 2 botones de cresta, 2 placas residuales en f3, idle 192f con olisqueo ×2 y pisotón mini, rest sobre la cáscara y provocación con brotes erizados, flourish Dino 60/66 vía tabla `FLOURISH_TIMING` (resto intacto). Compensación offline: margen inicial 21.772 B; `characters/dino-revolution.js` nace en `CORE_JS_EXCLUDED` con precache completo y el crecimiento del núcleo queda dentro del margen sin más exclusiones. Guardianes: kit 7/7, bebé 5 unitarios + medición navegador `tests/browser/dino-baby-forms.mjs` (bbox, borde ≥3:1, silueta 32 px, hitbox) y excepción bbox declarada en `character-size`. Sala Valle y música quedan para oleadas siguientes. Caché `ohana-839`.
ohana-838 · **Dragón oleada S: caldera única, bebé con ala firma y H chispa.** S1 enrutado: el capítulo `w1-dragon` deja de caer en living-realms (fuera el pastel malva, la caldera nocturna por fin se ve), la sala personal declara `hero:'dragon'`+`dragonPersonal` sin mutar el hub y se dibuja sin depender del trail (sin secuestrar el capítulo world1); lava de verdad sin línea cian —superficie compartida costra/flujo/filo `#ffd166` en abismos y hazard death, una sola por hueco vía `hazardXs`, gradientes cacheados— y terreno basalto con grietas de ascua. S2 bebé: masa repartida (r20,5/bh28/neck6), ala firma 46 levantada que respira, doble contorno crema+INK ≥3,77:1 en masas (halo opt-in en rig, ningún otro héroe cambia), panza crema frontal que respira con brasa interior, suelo de luminancia f0–f3, idle determinista 96f con parpadeo garantizado y humo, rest/taunt ≤1,2 s, escala target 84/anatomía 92 remedida en navegador (eje 72px, bbox arte 90px, formas monótonas 90/103/129/157/180), reduceMotion estático. S3 kit: H chispa bebé dmg6 humo (cd 18f) que crece a llamas [6,15,17,19,21] con `flatDmg` (fuera el doble escalado), brasa lateral f2 y pierce real f3/f4; puente J→H «CHISPA ASCENDENTE» consumido en `attack()` (chispa ×1,5=9, mini-salto 1×aire) que hereda a J→K adulto, HUD permanente espejo Costura fuera de `abilityBarKey`, coach que nunca promete teclas bloqueadas, brasero encendible con la chispa y slash amarillo. Compensación offline: la oleada crecía 15.662 B sobre un margen de 14.438 B, así que `systems/dragon-chapter-art-v611.js` (22.996 B) sale del núcleo a bajo demanda, como el arte de capítulo de Chispín/Yomi; margen final 21.772 B. 19 tests guardianes nuevos (6 caldera/sala + 6 bebé/formas + 7 kit/H) + medición navegador `tests/browser/dragon-baby-forms.mjs`. Jefe con alas, térmicas únicas, borrado de Dragón en living-realms y música quedan para oleadas siguientes. Caché `ohana-838`.
ohana-837 · **Chispín se ve: marca ⚡ con stacks y Sobrecarga.** Badge overlay 28px (`engine/chispa-mark-overlay.js`) tras el bucle de enemigos —visible en bespoke, jefes, campaña y gauntlet, fuera el disco r9 de `drawEnemy`— con rayo, aro countdown segmentado al expirar y pips 1-3 (pulso de escala, estático en reduceMotion). Módulo puro `characters/chispin-revolution.js`: alternar J/K/L sin repetir carga la Sobrecarga (ventana 5 s, repetir descarga, HUD permanente `⚡⚡○` + ×N marcados espejo Costura/Marea/Vigilia, sin tocar `abilityBarKey`); a la tercera, potenciada (J +1 blanco/+2 stacks 240f, K ×1,35 + estela ×1,5 + reembolso 40 % cd J, L +1 rayo intervalo ×0,75 suelo 15f y primer impacto conserva marca) y detonan los marcados previos `12+4·evo` conservando 1 stack. Marca con stacks: J +1, K cruzando +1 sin crear, L consume ×1,15/1,30/1,45 (fuera el ×1,2 plano), supremo detona dejando 1 stack 120f. Paleta amarillo→rosa: Tormenta `#ffe17b`, storm `#ff5ad8`, cian fuera de roster/catálogo/especiales/arte/draw/abilities. FX re-incluidos con guardas `alphaScale` (combat 0,45/0,3 evo4, cast 0,7, flavor detrás 0,55/0,35 rm, delante 0,7 solo evo≤3 sin rm, signature 0,5 sin evo4, ring ×0,5 rosa evo4). Voz hiperactiva `systems/chispin-voice.js` (11×3) cableada en campamento. Compensación offline (margen 3.887 B): los 3 módulos nuevos nacen en `CORE_JS_EXCLUDED` con precache completo y `systems/chispin-chapter-art-v608.js` (arte de capítulo Chispín, 17.266 B) sale del núcleo; margen final 14.438 B. 12 tests guardianes nuevos (7 puros + 5 de personaje). Sala Red de Antenas, escala/poses y audio quedan para oleadas siguientes. Caché `ohana-837`.
ohana-836 · **Michicornio oleada S: escala única y cuerno «Luna enroscada».** Core monótono [62,74,86,100,116] px (pies→punta de perla) como única fuente (`MICHI_CORE_TARGET/ART_CORE/SCALE` en `visual-size.js`); selector/título/campamento prometen lo mismo que gameplay. Fuera `MICHI_VISUAL_H`, `OPTICAL_SCALE.cat` y las escalas internas .62/.55 del rig; hitboxes intactas. Cuerno marfil nuevo `characters/michi-horn.js` en las cinco formas de la línea rebelde, 11→25 px, collar creciente dorado y perla con acento de forma (F2 dorada, F4 opaco sobre el fantasma), sombrero F3 floppy tras la cara, ratón F2 compactado, neón F4 reescalado ×1,82, sombra/aura uniformes, parpadeo con reloj (6 ticks/181–239) y flourish idle ×4 (groom de perla/pre-pounce/slow-blink/sideeye). Compensaciones: el burst de evolución multiplica también `s`/`michiScale`, `hornMini` entra en `poseFingerprint` (sin thrash por escala continua) y tarjetas del selector heredan la curva nueva (F2 42→86, F4 80→116). Offline: `michi-horn.js` en PRECACHE núcleo; el núcleo excedía por 422 B, así que `worlds/michi-adventure-art.js` (arte de capítulo Michi) pasa a bajo demanda. Guardianes `tests/michicornio-cuerno-escala.test.js` (7) + medición alfa `tests/browser/michicornio-cuerno-escala.mjs`; `character-size` sin excepciones anti-monotonía cat. Caché `ohana-836`.
ohana-835 · **Yomi enciende la Vigilia: tres mechas y gasto elegido.** Módulo puro del parche `characters/yomi-revolution.js` (identidad ámbar, voz, Vigilia, Custodio y presupuesto de mundo sin consumidor aún; fuera del núcleo offline) cableado solo en la rama Yomi de `ofuda/sleeve/maw`: alternar J/K/L sin repetir enciende mechas (bebé dormida, evo 1 arma con J/K), a la tercera la luz queda lista y el siguiente J/K/L sale potenciado (J ×1,6 con +2 ofudas, K ×1,5 con radio ×1,35 techo 560, cura ×2 y escudo de papel, L ×1,7 con ancho ×1,6 y techo ×2,4 contra Iluminado sin consumir la marca) y el farol se apaga 1,2 s; tick/hurt degradan de una en una, H/U/I/P neutros, IA intacta. Iluminado +15 % en H/J/K (L exenta), HUD permanente espejo de Costura/Marea sin tocar `abilityBarKey`, ayuda por forma sin prometer teclas bloqueadas, 6 SFX de campana y color roster `#4ff0c8` → `#ffb84d` (el menta queda para IA). Compensación offline: `yomi-revolution.js` nace en `CORE_JS_EXCLUDED` con precache completo y `systems/yomi-chapter-art-v616.js` sale del núcleo. 24 tests guardianes (13 del parche + 5 puros + 6 de integración). Sala de faroles, Custodio, aura/Eco y arte quedan para oleadas M/L. Caché `ohana-835`.

ohana-834 · **Nácar deja de ser clon: medusa viva y las cinco perlas.** Módulo puro fusionado `characters/nacar-revolution.js` (identidad/paleta con forma 0 `#A85E14`, poses, kit y voz única «la luz que el Eco no pudo copiar»; fuera del núcleo offline), arte medusa viva nuevo en `characters/art/nacar.js`, escala óptica [55,74,92,110,128] y flourish de rig (provocación 0,9 s, descanso burbuja-z). Kit «cinco perlas» cableado J/K/L/U/P: J siembra perlas que se anclan, K «Corriente amable» arrastra y cura, L detona en cadena (3+ = MAREA ALTA), U Marea compartida con Michi en burbuja-perla tocando en dorado, P «LA UNDÉCIMA LUZ» con oscurecer, escudo/cura aliada y marca +15 %; HUD permanente de marea espejo de Costura. Audio: motivo Mi–Sol–Si en J/K/L, recetas de perlas/MAREA/poses y tema `w1-nacar` (base `marea`, 72 bpm, grados [0,2,4]). Compensación offline: `nacar-revolution.js` y `worlds/nacar-seabed.js` fuera del núcleo. 37 tests guardianes nuevos (personaje/kit/música). Sala y final quedan para la oleada S2. Caché `ohana-834`.

ohana-833 · **IA deja de ser clon: cuerpo prisma, Hilo y voz.** Módulos puros `characters/ia-revolution.js` (anillo C + píxel huérfano ámbar, formas Bit→Doceava Luz), `characters/art/ia.js` propio ya sin reexportar a Yomi, `systems/ia-kit.js` (predicción e Hilo de pensamiento), `characters/ia-voice.js` + `engine/ia-audio.js`, voz cableada en campamento. 46 tests guardianes nuevos. Sala constelación y HUD quedan para la siguiente oleada. Caché `ohana-833`.

ohana-832 · **Intro y selector espectaculares: una sola decisión.** Fuera los pasos Destino/Forma del Atlas: eliges héroe y el CTA dice «Jugar con {héroe} → {su casa}» (tabla `HERO_CHAPTER`), imposible Chispín en la sala de Kilo; la forma es la ganada en tu partida y la final se insinúa como ???. Bienvenida «Doce luces. Un mismo hogar. Nadie se queda atrás» con arte a opacidad .92. Guardián `tests/ohana-832-selector.test.js` y test navegador Atlas reescrito atravesando la confirmación anti-borrado de ohana-827 (causa de su caída con save). Caché `ohana-832`.

ohana-831 · **Audio: 45 recetas que ya no suenan a nada.** El BANK de `engine/audio.js` pasa de 68 a 113 recetas: kits J/K/L de Nácar (`bubble`/`tideguard`/`tidestars`) y Cuerno (`gleam`/`gallop`/`rainbow`), `supreme` de la cinemática U, `victory` de final de campaña, `tick` de cuenta atrás, los 12 ids supremos U y los 24 poderes I/P (`<héroe>_ascend`/`_finale`) vía fábricas `heroCall`/`heroPower` con la raíz de cada héroe. Guardián `tests/audio-sfx-bank.test.js`: extrae toda referencia `sfx`/`beep` del juego (literales, kits, supremos y poderes) y exige receta, para que ningún kit nuevo nazca mudo. Compensación del núcleo offline (quedaban 22 B bajo 5 MiB): `characters/art/redraw.js` y `characters/art/studio.js` salen de `PRECACHE_CORE` —redraw de ohana-807 retirado en ohana-823, sin ningún importador; studio solo lo importa redraw— y quedan en el manifiesto completo bajo demanda; núcleo 5.242.858 → 5.220.809 B (margen 22.071 B). Caché `ohana-831`.
ohana-830 · **Astral Odyssey jugable y persistente.** El botón del Atlas («Astral Odyssey · 10 misiones · ★n/10») abre por fin la constelación: `mountAstralMap` recableado en el laboratorio de batalla con misión preseleccionada, objetivos en vivo, demostración guía, duelo de ecos con reloj, revancha y siguiente misión; la batalla libre por el eclipse queda intacta. Las estrellas se guardan como el pasaporte ordinario en `ohana-astral-passport-v1` y se re-verifican en rodajas rAF al cargar (corrupto/manipulado se descarta; ambos botones del laboratorio bloqueados durante la verificación); ecos y marcas siguen de sesión. Guardián `tests/ohana-830-astral.test.js` y `npm run test:browser:astral`. Caché `ohana-830`.
ohana-829 · **Rendimiento: guardián sin gradientes por frame.** Atmósfera de Frita con guard de héroe (fuera de su sala pintaba 18 chispas + gradiente) y guards defensivos en cat/cuerno/dino/dragon, caché de gradientes boss-art por contexto (36 grad/frame → 10 únicos al calentar, ~0 después), estrellas living-realms en batch (45+64 fill → 1+≤16) y culling de signs/pits/hazards/springs/champion/marcas Yomi antes de pintar, rombos de colección en un solo fill/stroke. Guardián `tests/ohana-829.test.js`. Caché `ohana-829`.
ohana-828 · **Cine viva y pausa que respira.** Las cinemáticas del Mundo 1 ya no congelan el reloj (respiración, estrellas y baile se mueven; quietas con reduce-motion), las poses de cine derivan vx/vy/grounded y la mirada apunta al interlocutor, la pausa en landscape móvil scrollea y compacta, fuera los diálogos duplicados del Atlas y los textos dicen doce héroes / diez sellos. Guardián `tests/ohana-828-visible.test.js`. Caché `ohana-828`.
ohana-827 · **Anti-borrado de partida.** Empezar de nuevo (Jugar solo, Nueva partida, Atlas) ya no borra en silencio: diálogo con héroe/sala/sellos/XP de la partida guardada, Continuar como botón primario con foco, y copia rotativa `ohana.bak` antes de cualquier borrado o cambio de héroe (sin backup no hay borrado). Guardado corrupto va a cuarentena `ohana.corrupt-<fecha>` (máx. 3) sin perder el original. Guardián `tests/save-anti-borrado.test.js`. Caché `ohana-827`.
ohana-826 · **Stitcho a escala, jefe con ventana y rendimiento.** Escala óptica [1,22/1,02/1,18/1,06/1,08] (bbox 79/89/104/124/152, 1,27–1,40× Kilo), sombra H·0,38, rim cian f2/f4, glow ≤0,15, flourish realineado y HUD Costura visible en compacto con role=status sin rebuild por puntada (bug de clave que reescribía la barra en cada updateHUD). Núcleo Glitch de capítulo con ventana de daño en rest + gate de arena enjaulado hasta reparar los 3 módulos; araña que teje telarañas con escudo visible, murciélago aéreo con sonar, abeja/libélula al cast, hitboxes por especie, cono UFO desde la volley real sin doble flip, línea de picado phosquito, telegrafía de carga del escarabajo y feedback común (sombra/vida/flash/muerte 24t). Culling chapter-stagecraft al viewport, tiles living-realms sin overdraw, gradientes living/title/archipiélago cacheados, presentCharacter por demanda (0,75/1/1,25/1,5), raíl de plataforma visible, landmarks del Archipiélago remapeados a 4200 con parallax 0,3 anclados, props con volumen (baliza/fragmento/trampolín/arco), lift metálico cian y chapterHero stitcho en trail. Caché `ohana-826`.
ohana-825 · **Stitcho VISIBLE.** Revisión con 4 mini agentes: el piloto 824 era invisible (boost sin consumir, magnitudes 1px, flourish a 20s, Costura sin HUD, líneas sin cablear). Ahora: escala +35%, provocación/descanso primeros a 1,2s exagerados, boost entero consumido x3, HUD ✂✂○ permanente, ayuda y selector anuncian la Costura, potenciada con flash/hitstop y plasma magenta gigante. Caché `ohana-825`.
ohana-824 · **Stitcho Revolution (piloto).** Poses nuevas (descanso acurrucado, provocación), movimiento con anticipación/extensión/follow-through, Costura de caos (alternar J/K/L potencia la tercera habilidad), identidad y líneas por forma y momentos contextuales. Plantilla en docs/STITCHO-REVOLUTION.md para ir 1 a 1 con el resto. Caché `ohana-824`.
ohana-823 · **Personajes restaurados.** El redraw simplificado de ohana-807 había sustituido el arte detallado por personaje: los 12 se veían pequeños, oscuros y deformados en juego y selector. Registro restaurado al arte original (listón Kilo, el de las escenas de historia), fuera la escala del redraw y preloads regenerados. Caché `ohana-823`.

ohana-822 · **Arranque a prueba de mezcla de versiones.** Un SW viejo podía servir módulos cacheados de la release anterior a un index nuevo (o Pages a medio desplegar) y dejar la pantalla en «PAUSA DE RED»: auto-reintento único del arranque (máx. 1/min), el SW no responde desde su caché peticiones `?v=` de otra versión, e install del precache con un reintento por recurso. Guardián `tests/boot-retry-v822.test.js`. Caché `ohana-822`.
ohana-821 · **WebP startup y photobooth dentro.** Gracián subió los 6 binarios que faltaban (`assets/startup/{lantern-island,hoku-harbor,hoku-showroom}.webp` y `assets/photobooth/{ia,nacar,yomi}.webp`); re-añadidas las imágenes de arranque, bienvenida y escenario del selector retiradas en la 820 por 404, photobooth de Yomi precacheado junto a Nácar/IA y startup en precache completo fuera del núcleo offline. Caché `ohana-821`.
ohana-820 · **CI de navegador reparada.** La fusión Eclipse/Astral duplicó la declaración `destroyObservatory` y el montaje del battle lab en `systems/hoku-atlas.js`: SyntaxError en el navegador que tumbaba toda la matriz (quality, journey, constellation, E2E, V494/V600) aunque los unitarios pasaran. Duplicados eliminados, forma del Atlas preservada al arrancar, sin peticiones a los WebP startup ausentes, selector del álbum V501 apuntado a `h3.album-page-title` y nuevo guardián unitario que parsea todos los módulos runtime. Caché `ohana-820`. V510 completo PASS en local (frita/yomi/ia); su fallo en CI fue intermitente bajo carga.
ohana-818 · **MIRAI XXIV Aurora.** Rescate de la #500 como página de experimento aislada (`experiments/mirai-renacer/`), sin tocar campaña ni guardado principal; renumerada desde ohana-819 para cerrar la secuencia. Caché `ohana-818`.
ohana-815 · **Elegir forma y recuperar partida.** Rescate funcional de la #450 sobre la identidad actual de Michicornio (sin revertir arte ni nombres de main): forma inicial elegible en el dossier, Continuar equipa cualquier evolución desbloqueada (`maxEvo` en el guardado, compatible con saves antiguos) sin perder capítulo ni XP, cambio de forma en el HUD, recuperación a la entrada segura si el capítulo guardado no abre sin sobrescribir el checkpoint, pausa cerrable en el final y pozos letales por solapamiento real del cuerpo. Caché `ohana-815`.
ohana-813 · **Astral Odyssey V900–V902.** Expedición de diez misiones en tres caminos (Aurora, Marea, Ascua) con pasaporte verificable, duelo de ecos (V901) y ecos viajeros (V902), nombres propios sin referencias de terceros. Rescate de la pila #523/#528/#529 sobre HOME; módulos del observatorio compartidos con Eclipse (ohana-813). Caché `ohana-813`.
ohana-813 · **Eclipse Infinity.** Rescate de la #519: Observatorio de Quimera (29 patrones, replays deterministas, revisión temporal) y laboratorio de batalla continua de cuatro fases, estado solo de sesión sin tocar guardado ni campaña. Caché `ohana-813`.
ohana-813 · **Identidad/IP y superficie segura.** Arte de Kilo/Stitcho/Chispín sin nombres heredados, rate limit en salas y auditoría innerHTML. Caché `ohana-813`.
ohana-813 · **Atlas de las cien conchas.** Rescate de la #522 sobre HOME: 100 conchas deterministas por profundidad en aguas abiertas de Nácar, diez páginas y treinta marcadores de desafío. Caché `ohana-813`.
- **ohana-816** — Rescate #499: escenario ilustrado de bienvenida/selector/arranque (assets/startup, con degradación si faltan los WebP), perfil de héroe, aria-pressed y acento por tarjeta en el selector.
- **ohana-817** — Rescate #388: catálogo de mundos individuales actualizado a 12 héroes (Nácar e IA), fases honestas sin anunciar jugable lo que no consta.

ohana-814 · **Brújula de memoria de Michi.** Rescate de la #518 sobre HOME: brújula opcional tras sello y 25 recuerdos, progreso por zona y álbum sin spoilers. Caché `ohana-814`.
ohana-814 · **Astral Odyssey V900–V902.** Expedición de diez misiones en tres caminos (Aurora, Marea, Ascua) con pasaporte verificable, duelo de ecos (V901) y ecos viajeros (V902), nombres propios sin referencias de terceros. Rescate de la pila #523/#528/#529 sobre HOME; módulos del observatorio compartidos con Eclipse (ohana-814). Caché `ohana-814`.
ohana-814 · **Eclipse Infinity.** Rescate de la #519: Observatorio de Quimera (29 patrones, replays deterministas, revisión temporal) y laboratorio de batalla continua de cuatro fases, estado solo de sesión sin tocar guardado ni campaña. Caché `ohana-814`.
ohana-814 · **Identidad/IP y superficie segura.** Arte de Kilo/Stitcho/Chispín sin nombres heredados, rate limit en salas y auditoría innerHTML. Caché `ohana-814`.
ohana-814 · **Atlas de las cien conchas.** Rescate de la #522 sobre HOME: 100 conchas deterministas por profundidad en aguas abiertas de Nácar, diez páginas y treinta marcadores de desafío. Caché `ohana-814`.


ohana-808 · **HOME V835 + identidad de combate.** Runtime HOME (bitácora de mareas, carreras de Nácar con splits, remate-art, fauna de Nácar) sobre los kits H/J/K/L y el redibujo del elenco. Caché `ohana-808`.

ohana-807 · **Identidad de combate y redibujo del elenco (rescate de la PR #534).** Cada héroe tiene kits H/J/K/L propios y los 12 héroes con sus cinco formas se redibujan en Canvas con siluetas y accesorios propios; cámara con anticipación según velocidad y aterrizajes con polvo. Integrado sobre el núcleo offline ohana-806. Caché `ohana-807`.

ohana-806 · **Núcleo offline acotado (rescate de la PR #502).** La instalación del service worker descarga solo `PRECACHE_CORE` (<5 MiB); el manifiesto completo sigue para auditoría/actualización y el resto se cachea bajo demanda. Caché `ohana-806`.

ohana-805 · **Entrada multijugador en GitHub Pages.** El botón `#btn-coop`, la intro, el Atlas y el redirect de Pages apuntan al vestíbulo vivo `https://gracianb.github.io/project-ohana-multiplayer/multiplayer` porque `https://project-ohana-multiplayer.netlify.app/multiplayer` responde 404. Las etiquetas OG/Twitter del vestíbulo usan esa URL y la imagen canónica `https://gracianb.github.io/project-ohana/assets/og/ohana-og.jpg`. Caché `ohana-805`.

ohana-804 · **STITCH / Operation OHANA UNITED.** Base `f9195d78d25c7da68ed0d1ad3c7bb06cc2935f48`; checkpoint jugable `729ad4c3ef5b37febbc7b59e81a02f08ca496c04` sobre `feat/selective-home-content-20261214`: cada paso válido de los cinco encuentros familiares inicia el `family-duet` oficial con el compañero authored, activando la coreografía y el préstamo L existente; Kilo–Stitcho está cubierto end-to-end. El feedback de compañero ausente muestra además el nombre canónico en vez del ID técnico. No se añaden estadísticas, daño paralelo, progreso duplicado ni otro sistema de guardado. **HEART iteration:** el objetivo de cada encuentro ahora comunica el préstamo L real del dúo antes de invitar al compañero (por ejemplo, `STITCHO · CAOS`), alineando la decisión visible con la capacidad que se ejecutará. **ADVENTURE TIME wave:** las expediciones ahora ofrecen tres decisiones jugables conectadas: (1) conservar la ruta nativa del héroe, (2) abrir una ruta alternativa usando el préstamo L del dúo oficial activo —nueve combinaciones authored, una por expedición— y (3) asumir la consecuencia de esa elección: el descubrimiento se celebra como `RUTA COMPARTIDA` y el siguiente objetivo comunica esa vía sin duplicar recompensa ni progreso. **LIVING WORLD wave (Neverland Omega):** el enfoque de cada descubrimiento —ruta nativa o ruta compartida del dúo— se recuerda junto a los IDs ya persistentes de la expedición, sin segundo sistema de guardado ni recompensa nueva; al regresar a la sala, el siguiente objetivo comunica `ruta compartida ya tomada n/3` aunque el dúo haya expirado, y una ruta nativa nunca fabrica esa memoria. Secuencia jugable completa: decisión → aventura → consecuencia `RUTA COMPARTIDA` → persistencia → nuevo encuentro con memoria. **FAMILY BONDS wave (Neverland Infinity):** los cinco encuentros familiares dejan de exigir un único compañero: cada gesto admite al compañero authored o a cualquier compañero cuya L prestada resuene con ese gesto —dos resonancias authored por paso y ninguna universal—, el dúo ejecutado es el del compañero elegido (su invitado, su color y su vínculo U) y la celebración final nombra a quien respondió (`RECUERDO COMPARTIDO · <compañero>`); la luz de constelación y el secreto `family:<id>` persisten por los sistemas existentes, sin guardado nuevo. Revisión offline `systems/cooperative-encounters.js` `028562685d486e563c0646d47a020e0525415f49`. Playwright Rescue: paquete 1.63.0 y ejecutables Chromium 1243/Firefox 1543/WebKit 2359 verificados presentes; la matriz funcional coordinada aún no se ha ejecutado y no se declara completa. **KINGDOM HEARTS wave:** la memoria familiar ahora recuerda quién respondió el último gesto de cada encuentro (campo `partners` del mismo registro existente, sanitizado al leer) y, al regresar a la sala sellada, el mundo saluda por su nombre —`<compañero> respondió contigo aquí`— con el beat de presencia del héroe al entrar; los recuerdos antiguos sin donante registrado conservan el saludo genérico de la constelación. Jugando en navegador se destapó un olvido real: `cleanSecrets` descartaba los secretos `family:*` en cada guardado/carga, así que completar un encuentro no sobrevivía a recargar la partida; ahora solo los cinco authored persisten y los falsificados se siguen descartando. Recorrido representativo jugado en navegador con controles reales (`tests/browser/family-bonds-return.mjs`, fixtures de guardado ganado estilo v503): Michi completa su reflejo con Yomi resonante y Nácar authored, y Kilo vuelve a un Claro que recuerda a Chispín —PASS en Chromium, Firefox y WebKit, con capturas en `test-results/family-bonds/`—; esto valida este recorrido, no la matriz completa, cuya ejecución integral sigue pendiente. **PROJECT COCO wave:** las líneas de presencia authored de los doce héroes —una por forma, hasta ahora inaudibles— se escuchan al volver a una sala recordada (texto flotante de la forma actual más el chime familiar existente) y en el cierre de cada encuentro familiar; la memoria emocional sigue sin puntuaciones, monedas ni tareas repetitivas. CI/SIMBA: el workflow `quality` fallaba en `79dc8fc`, `26c011f` y `7be40d52` por contratos visuales obsoletos de 10 héroes frente al roster de 12 (reparto de apertura, cuadrícula de selección y semilla de formas ganadas); derivados ahora de `ROSTER.length` y de la lista completa de IDs, con el contrato de fuente V81 alineado —matriz visual completa local PASS, incluidas las cinco formas de Nácar e IA. El recorrido familiar se rejugó con controles reales en Chromium, Firefox y WebKit. **NOBODY GETS LEFT BEHIND wave:** la sala recuerda también dentro de su objetivo guía —santuario o Acto II— añadiendo `<compañero> respondió aquí` sin ocultar la progresión; la bienvenida saluda ya a las **doce voces** (el kicker decía diez con un reparto de doce), y el chime familiar de Yomi vuelve a sonar como estaba authored (el handler leía el parámetro equivocado y nunca se disparaba). Las tres expediciones que aún no tenían resonancia estrenan la suya con la pareja canónica de cada héroe —`storm→cell` (Stitcho), `tails→conductor` (Chispín), `meteor→moon` (Michi)— y las nueve ofrecen ya decisión nativa o compartida, sin recompensa duplicada. SIMBA: la punta de PR #526 (`5a33dd9b`) es ancestro directo de esta rama —sus 26 commits ya viajan dentro de los 43 frente a `main`— así que no hay divergencia que fusionar, sino una decisión de orden y un trabajo sin commitear en el clon C que asegurar primero; estrategia completa en `docs/OHANA-INTEGRATION-STRATEGY-20261215.md`. El veredicto definitivo de la corrida `49579640856` fue failure, pero más adelante: superada la matriz visual, `u-companions` caía por el mismo contrato obsoleto (1350 escenas y 10 casts frente a 1980 y 12 reales); derivado de la lista del preview y PASS en local. La corrida siguiente (`49586299108`) superó la matriz visual y u-companions y cayó en V653 scenery por el mismo patrón (7 zonas fijadas frente a 9 reales, todas distintas); derivado de las zonas del santuario y PASS en local, igual que los pasos posteriores rejugados uno a uno (V625, espejos finales, entrada pública, lobby, adaptadores y reintentos en verde). El atasco del piloto de V624 quedó diagnosticado y corregido: el bot trataba los senderos caminables (`walkThrough`, nunca teletransporte) como puertas con E y esperaba en el umbral del tercer farol; ahora los cruza a pie como un jugador, y la sonda de vuelo Eclipse despega desde un hueco de aire real sobre la repisa —V624 PASS completo en local (selección 1280/390/320, poses, formas ganadas y vuelo con teclado y táctil). **Santuario unificado:** la geografía que el garden imponía por overrides (pasajes, suelo partido y memorias) quedó plegada en la lista base de `michi-sanctuary.js` con huella de sala viva idéntica antes/después (zonas, pasajes, memorias, plataformas, enemigos); `michi-garden-design.js` conserva solo mecanismos, momentos y ambiente. Primera pasada de jugador nuevo en navegador: bienvenida→intro→atlas→Claro→caminar→primer J sin errores; fricciones anotadas para STITCH (tarjetas de habilidad densas en el primer minuto y objetivo poco visible frente al umbral), sin rediseño a ciegas. La Grieta de la Aurora (rescate del PR #524) sustituye la carrera del hub por runas aéreas con resonancia extra por vuelo solar de Kilo o roll de Stitcho y dos oleadas con guardián; la medalla nueva no pisa el progreso histórico, y los enemigos leen el roll y el vuelo solar sin alterar daño ni presupuesto de ataques. Caché `ohana-804`. La rama de preservación del clon C quedó integrada en lo válido y adaptado a la base unificada: terraza canopy como plataforma one-way (h≤24, nunca muro lateral), preferencia de ruta directa court→arena en el piloto (sin ciclo court→maze→court) y su test; el bloque de descenso con S de V513 ya estaba superado por `michiShouldDescendForWalkThrough` en esta rama y no se duplicó, ni se trajo su log de diagnóstico WALK; el piloto de V513 sí ganó el caso espejo que le faltaba —ascender con W real cuando queda en hover bajo un eco aéreo— tras quedarse aparcado bajo el primer eco de Michi. Regresión focalizada `118/118`; batería Node `2.094/2.094`; release gate PASS; 444 módulos JS runtime precacheados, 538 recursos declarados y cero duplicados. Revisiones offline actualizadas puntualmente: `systems/world1-play.js` `97fdce04f0614020e041f5b9dc5fab439a67076f`, `systems/chapter-expedition-v2.js` `ed64fb13da3c52cf1c385c5d685b4113ad4b34ed`, `systems/family-memory.js` `b2894bac8823ce473fa2ed86fbe47887281f7580`, `systems/save.js` `a9011a58c7d5b8d89e3d1c42faa1c646845d9586`, `game.js` `e82e598be34cfc4d56f51ac14fe0d08f09fa4867`, `versus.html` `49cfa8404c5778454811da434e87848bbd9bd21b`. La matriz browser sigue pendiente y no se presenta como completa: BATMAN verificó Chromium 1243 en OpenCode, pero este runtime Manus devuelve `Access Denied`/`ENOENT`; Firefox 1543 y WebKit 2359 no están disponibles; Edge no se usó como sustituto. El canal MUSHU/Manus Server no está expuesto y no se iniciaron túneles ni se cambiaron permisos. Evidencia: `docs/OHANA-804-STITCH.json`.

ohana-803 · Paso entre el acuario de Michi y el fondo marino.

ohana-801 · **12 personajes · 5 formas · 10 salas de campaña y un capítulo submarino adicional.**

V800: **11 personajes · 5 formas por personaje · 10 salas del Mundo 1**. Nácar comparte el jardín de Michi; no añade un sello obligatorio.

# ohana-800 · Michi, Nácar y la guardiana de faroles

Entrega validada: rutas físicas, dos salas secretas, juegos, fauna propia, huellas L, cien recuerdos narrativos y elenco de once personajes. 2.019 pruebas, recorrido nativo de cinco faroles y jefe sin muertes; colección completa, tres ecos, sello, recarga y salida comprobados. Registro: docs/V800-VALIDATION.json.

# ohana-700 · El encuentro del eclipse

37 iteraciones internas desde la 663, con una entrega consolidada. Registro: docs/QUIMERA-V700-STAGES.md.

# ohana-663 · Anatomía de Quimera

Revisión integral del cuerpo, mandíbula, manto, corona por fases, costillas móviles y luz del núcleo. Ver docs/QUIMERA-V663.md.

# ohana-662 · Refuerzos del eclipse

Acechador con silueta de bestia, vigía de ojo flotante, señales locales de preparación y objetivo fijado del vigía. Comprobaciones en docs/QUIMERA-V662.md.

## ohana-661 · Encuentro completo

Marea protege; Corazón dispersa cuatro ecos ordinarios; Regreso impulsa al jugador y refuerza la corriente. Tres estrellas forman una defensa breve. Acechadores saltan y vigías abren su abanico en fases avanzadas, con destino fijado y cupos conservados. Quimera articula cada órgano emisor; el ojo sigue la mira fijada y reacciona a la ayuda. El estudio incorpora al actor de Kilo y pruebas de los tres prismas y constelaciones.

## ohana-660 · Combate del eclipse

Refuerzos finitos: cupos 1/2/2/3, máximo dos vivos; aparición de 72 cuadros, ataques anticipados y objetivos fijados. Estrellas recogibles con curación limitada y limpieza de proyectiles ordinarios. Nuevas formas de energía y huellas espectrales sin guías lineales; paleta oscura, máscara y ojo renovados. Estado de refuerzos compartido con autoridad del anfitrión.

## ohana-659 · Rayos, géiseres y barridos

Retirados los paneles de color y sus contornos en ataques y avisos. Energía recortada a la misma geometría real de daño, con preparación, activación y movimiento reducido. Los tres especiales se pueden probar desde el estudio.

## ohana-658 · Quimera y lenguaje de ataques

Silueta, máscara, manto y animación sustituidos. Renderer propio para nueve materiales de proyectil y tres tipos de columna/barrido; señales de sonido y emisión. Corregida la salida anticipada que omitía el escenario final. El estudio público ejecuta preparación, liberación y recuperación con la IA real. El eclipse sigue al jugador con la mirada y reúne 50 ecos. Tres prismas activan nueve escalones persistentes, corrientes ascendentes y escudos temporales; sus rutas se comparten en cooperativo. Una entrega conjunta y una publicación de Pages.

## ohana-656 · Michi, Kilo y santuario de Quimera

Planos propios y progresión determinista en seis escenas de Michi, reunión de los diez personajes, barca y transiciones diferenciadas de aire, ratón, magia y fantasma. Texto progresivo, controles nativos de continuar/saltar y movimiento reducido. Kilo recibe atención ambiental, rostro y ukelele refinados, pelo por mechones, trenzado y telas recortadas al dobladillo animado. Se reúne con V654 y V655 en una sola integración.

## ohana-655 · Una entrega: jardín, personaje y móvil

Amplía V654 antes de su única integración: dos zonas táctiles para pulgares, ninguna acción superpuesta, contexto Usar separado de avisos, HUD estrecho y bandeja de poderes; cara vectorial nueva y materiales/vestuario refinados en las cinco formas. Sin cambiar hitboxes, velocidades, poderes ni progreso.

## ohana-654 · Michi: el jardín que recuerda

Entrega reunida en un solo commit: base V653 revisada, patio con tres accesos separados y balcón real, canal recuperable y puente persistente, campana de calma, corriente activable y ruta alta, tres recuerdos escuchables, árbol familiar, rostro y pañuelo de Michi refinados, guardián de alas grabadas. Sin fondos raster. Cien IDs de recuerdos y elección de evolución conservados. 1.964 pruebas locales y recorrido físico completo superados, candidato público verificado y una sola ejecución de publicación de Pages prevista.

## ohana-653 · Santuario vivo con orientación real (candidato)

La dirección del objetivo ahora permanece visible discretamente fuera del encuadre; solo los arcos físicamente disponibles emiten un halo al acercarse. Etiquetas de faroles y pasajes quedan dentro de la pantalla estrecha. El vuelo histórico se prueba en aire sin obstáculos y la suite quality incorpora las siete zonas vectoriales. Nada cambia colisiones, IA, progreso, guardados o poderes. CI y producción pendientes de verificación.

## ohana-652 · Volver al escenario construido

Escenario 100% vectorial de Michi, sin fondos raster ni descargas de panoramas. Invernaderos, bóvedas de raíces, vitrales, jardines colgantes, agua por capas y flora sobre plataformas reales que se inclina al pasar. Los faroles ganados abren los motivos florales de las ventanas. Recorridos, colisiones, progreso y evolución inicial conservados.

## ohana-651 · Tu santuario, ampliado con escenarios pintados

Publicado en GitHub Pages y Netlify; 1.949 pruebas, recorrido real completo y selección/Continue verificados. Integra la base de la PR #484: terreno vivo, señalización contextual, Continuar en el Atlas y muros del laberinto transitables por el ratón. Añade tres panoramas originales optimizados, siete composiciones, agua y polen animados y luz de faroles reales. Carga diferida, cuatro lienzos como máximo y alternativa vectorial. Conserva la elección inicial de evolución de V649.

## ohana-650 · Un santuario pictórico para Michi

Tres panoramas originales optimizados en WebP: jardín, raíces y vidrieras. Siete ambientes con paletas propias, agua animada, arquitectura, plantas reactivas, mosaico de piedra y emblemas de túneles. Carga diferida por zona, cuatro fondos en caché y alternativa vectorial. Recorridos, colisiones, combates y elección de evolución de V649 conservados.

## ohana-650 · Michi: santuario vivo y navegación despejada

Base de mejora visual de PR #484, integrada en ohana-651. Siete ambientes con arquitectura, iluminación nocturna, luna y parallax propios; piedra y flora sobre colisionadores reales; señales contextuales y movimiento reducido. Sin alterar progreso, niveles, controles, jefes ni evolución elegida en ohana-649. Su publicación se registra junto con el escenario pictórico en V651-PUBLICATION.json.

## ohana-649 · Respetar la evolución inicial elegida

Publicado y verificado en GitHub Pages y Netlify: 1.920 pruebas y las 50 combinaciones de personaje/forma inicial con Continue. La elección del Atlas ya no se sustituye por la forma final al restaurar un sello o los objetivos del capítulo. La experiencia histórica no se concede otra vez; la experiencia nueva continúa funcionando. Continue conserva la forma y el contexto de la partida elegida sin borrar evoluciones ni sellos conseguidos.

## ohana-648 · El jardín de las nueve vidas

Publicado y verificado en GitHub Pages y Netlify: 1.903 pruebas, cinco faroles ganados con física real, guardián vencido, cien recuerdos, tres ecos y Continue comprobados. Sala ramificada de Michi, ratón negro diminuto, faroles y madrigueras, fauna de raíces y polillas, guardián de tres ataques con recuperación y escenas nativas de historia. IDs de evolución, estaciones y cien recuerdos conservados. Validación y publicación registradas en `docs/V648-VALIDATION.json` y `docs/V648-PUBLICATION.json`.

## ohana-647 · Animación conectada al movimiento real

Contacto H desde el primer fotograma y recuperación, patas con apoyo y elevación de retorno, aterrizaje, frenada, giro y reacciones de cola/alas/sombrero/libro/fantasma. Velocidad de V646 conservada. [Validación](docs/V647-VALIDATION.json) · [publicación](docs/V647-PUBLICATION.json).

## ohana-646 · Cinco formas más expresivas y ágiles

Proporciones y materiales revisados en las cinco formas; libro conectado a la mano del hechicero, alas curvadas, cachorro suave, pantera más estilizada y fantasma perlado. Velocidad de Michi 5,8/6,5/7,2/7,6/9,2; brillos mediante trazos superpuestos sin desenfoque costoso. [Validación](docs/V646-VALIDATION.json) · [publicación](docs/V646-PUBLICATION.json).

## ohana-645 · Cachorro, aviador, pantera negra y hechicero

Cuatro formas revisadas: cachorro más adorable, aviador con despegue automático único, pantera negra real de una cola y tamaño compacto, y lince hechicero con sombrero y varita. [Validación](docs/V645-VALIDATION.json) · [publicación](docs/V645-PUBLICATION.json).

## ohana-644 · Fantasma compacto y profundidad solar

Michi final reduce sustancialmente su tamaño y condensa el cuerpo, con cabeza expresiva, manos flotantes, pañuelo y nueve estelas. El segundo aro solar de Kilo pasa detrás del cuerpo; L conserva sus dos mitades de profundidad. [Validación](docs/V644-VALIDATION.json) · [publicación](docs/V644-PUBLICATION.json).

## ohana-643 · Cinco formas, revisión de diseño y poses

Cachorro con chaleco remendado y luna; aviador con arnés y membranas articuladas; pantera con rosetas y zarpazo extendido; lince con abrigo partido y medias lunas móviles; fantasma con luces felinas orbitando. Saltos con patas recogidas y ataques con articulación propia. Última dirección del usuario: gato más espectral y neón, fantasma un 11 % más pequeño y burlón; Kilo reabierto con cinco trajes bordados y el aro L con joyas giratorias y reloj independiente. [Validación](docs/V643-VALIDATION.json) · [publicación](docs/V643-PUBLICATION.json).

## ohana-642 · Michi vivo y fantasma

Quinta forma: gato fantasma flotante con manos independientes y nueve estelas. Segunda: vuelo sostenido de 210 ticks, planeo, descenso y reserva visible. Las cinco formas tienen mirada contextual, gestos propios y efectos diferenciados por poder. Guardado y cajas físicas conservados. Ver [validación](docs/V642-VALIDATION.json) y [publicación](docs/V642-PUBLICATION.json).

## ohana-641 · Cinco metamorfosis reales para Michi

Cachorro cuadrúpedo, planeador alado, pantera con tres colas, lince digitígrado y soberano de nueve colas. Cinco cuerpos articulados propios, siluetas verificadas sin color, crecimiento visual y encuadre de evolución calibrados. Identidad, controles, estadísticas y cajas de colisión conservados. Publicado en Pages y Netlify. Estado de validación y publicación en docs/V641-VALIDATION.json y docs/V641-PUBLICATION.json.

## ohana-640 · Publicación conjunta y crecimiento felino

Integra los PR 461–463. Calibración óptica del gato rebelde: las cinco formas crecen sin encoger en la segunda y tercera. El objetivo persistente se verifica en la nueva zona del HUD compacto. Pages y Netlify publicados en ohana-640; las dos funciones de servidor y Aventura/Versus comprobadas con dos navegadores y salas reales.

## ohana-639 · Atlas, interfaz y Kilo (candidato)

Puntos 2–5: portada y Atlas con Aventura/Versus, selección por pasos, HUD compacto, notas dirigidas durante levitación, defensa musical precisa, Claro de 9.600 px con recorrido alto y viento, y recuperación explícita de los enemigos. Conserva IDs de objetivos, colecciones, salas y guardados. Publicación pendiente.

## ohana-638 · Quimera, el devorador de ecos (candidato)

Nuevo cuerpo de obsidiana y núcleo de diez voces. Cada poder articula su órgano de emisión. Objetivos fijados al avisar, embestida acotada, columnas y barridos con geometría compartida entre daño y dibujo, y limpieza segura de fase. Avisos de al menos un segundo y recuperación de 78–110 ticks. Movimiento reducido conserva la simulación. Validación y publicación: docs/V638-VALIDATION.json y docs/V638-PUBLICATION.json.

6 de noviembre de 2026 · Corrección Medusa Onírica: elegir Michicornio (cualquier forma, p. ej. Medusa Onírica con el botón 3 del campamento) y entrar en su capítulo rompía el render de w1-cat en cada fotograma: el eclipse pasaba un color rgba() a glow(), que generaba 'rgba(6600'. glow() acepta ahora hex y rgb/rgba. La forma elegida en el campamento ya se respetaba (evo 2 comprobada en navegador, 0 fallos runtime). Validación: 1.833 pruebas Node y release:check. Sin cambio de versión; revisiones offline actualizadas.

ohana-635 publicada y comprobada: merge c803446; Pages aprobado. Los siete archivos runtime cambiados coinciden por hash con la web pública. Bienvenida y selector ofrecen enlace online a1280/390/320 px, con Tab/Enter y táctil. El vestíbulo directo de GitHub conserva la invitación al navegar al host Netlify sin iniciar clientes/API sobre Pages. El destino se intercepta en la prueba: no se atribuye partida remota. Validación local: 1.831 pruebas Node22, integridad offline, carga recuperable y regresiones V634 del vestíbulo/sesiones. Acceso a Netlify y Handshake bloqueado por la red de este entorno; URL entregada en SME pendiente de obtener. La API denegó crear PR; merge Git ordinario autorizado. Evidencia: docs/V635-PUBLICATION.json.

ohana-635 · Se restaura la entrada visible de dos jugadores en bienvenida y selección. El vestíbulo directo de GitHub Pages lleva al host Netlify conservando invitaciones antes de iniciar clientes API. Se conservan las mejoras V634 del usuario. Validada localmente: 1.831 pruebas Node22, integridad offline, entrada nativa1280/390/320, recuperación de descarga, vestíbulo e invitaciones V634. Pendiente verificación pública: docs/V635-VALIDATION.json y docs/V635-PUBLICATION.json.

31 de octubre de 2026 · Corrección de estado: Netlify está reactivado, confirmado por el usuario y reflejado en los cambios de main desde 3cf1f83. Se conservan sus mejoras recientes del vestíbulo. README, handoff y estado actual dejan de indicar pausa. La validación remota sigue pendiente: el acceso desde este entorno devuelve un bloqueo de red 403, que no es una prueba de pausa del servicio. Evidencia: docs/MULTIPLAYER-STATUS-2026-10-31.json. Sin cambios runtime ni de facturación.

V630 publicada y comprobada: merge 7b5d197; Pages aprobado (1.825 pruebas e integridad offline). Los dieciséis archivos runtime cambiados coinciden por hash con la web pública. Recorrido nativo en escritorio/móvil sin hooks: selección del Corazón, libro y regreso, entrada con Yomi, recogida caminando de tres objetos, cancelación/E y elección deliberada de Dino frente al guardián de Kilo, sin solapar cinemáticas, errores ni peticiones al backend pausado. Diez duelos reales y Quimera de cuatro fases se verifican localmente desde sellos ganados; no se atribuye una nueva campaña completa. La API denegó crear el PR; merge Git ordinario autorizado. Valoración del jugador pendiente. Registro: docs/V630-PUBLICATION.json.

ohana-630 · V630 validada localmente: 1.825 pruebas, integridad offline (389 módulos / 452 recursos), ritual con recogida física y elección de héroe a 1280/390/320 px, entrada nativa desde el libro en escritorio/móvil, diez duelos reales y revancha de Quimera de cuatro fases desde sellos ganados. Veinte vistas de núcleos, diez guardianes y doce ataques Canvas comprobados. Pendiente integración y verificación pública. Alcance: docs/V630-RITUAL.md y docs/V630-VALIDATION.json.

V629 publicada y comprobada: merge a6fcefe; Pages aprobado (1.815 pruebas e integridad offline). Los tres archivos runtime cambiados coinciden por hash con la web pública. Matriz nativa local completa a 1280/390/320 px aprobada. En público pasan escritorio1280 y una ejecución móvil390 aislada; no se atribuye la matriz pública completa por timeouts posteriores de interacción/carga. El progreso se conserva durante la selección; después, el botón restaurado inicia Kilo en escritorio/móvil con controles reales. Sin hooks, errores ni peticiones al backend pausado. La API denegó crear el PR; integrado mediante merge Git ordinario autorizado. Registro: docs/V629-PUBLICATION.json.

V629 validada: 1.815 pruebas e integridad offline; 15 casos nativos de selector a 1280/390/320 px, conservación de progreso antes de jugar y entrada real a Kilo en escritorio/móvil. Michi mantiene cinco formas, 255 muestras anatómicas, movimiento reducido estable y HUD bebé. Revisión independiente sin hallazgos. Pendiente la comprobación pública.

ohana-629 · El selector restaura ficha, formas y estadísticas al volver del Corazón al mismo héroe con flechas, clic o táctil. Entrar en el portal final termina la travesura para conservar sus avisos. Validación y publicación en curso: docs/V629-VALIDATION.json y docs/V629-PUBLICATION.json.

V628 publicada y comprobada: merge 03f6532; Pages aprobado (1.815 pruebas e integridad offline). Los siete archivos runtime cambiados coinciden por hash con la web pública. Arranque nativo, cinco formas de Michi, recuerdo ganado, álbum, HUD y J táctil aprobados en escritorio/móvil, sin hooks ni peticiones al backend pausado. Dieciséis casos Canvas sobre los módulos públicos recuperan al actor canónico con píxeles idénticos y estado restaurado. Reintento, muerte, revancha de cuatro fases y cierre sin solapamientos se verifican localmente desde una campaña previamente ganada; no se atribuye una nueva campaña completa. Valoración del jugador pendiente. La API de GitHub devolvió Forbidden; no se atribuye un número de PR. Registro: docs/V628-PUBLICATION.json.

V628 validada: 1.815 pruebas e integridad offline; 16 casos de recuperación Canvas con salida idéntica al actor canónico; reintento R, muerte por ataques y nueva entrada en Quimera sin barra fantasma; cuatro fases en Normal y cierre/selector en escritorio/móvil; diez celebraciones de recuerdos ganados y diez espejos conservados. Pendiente la verificación pública.

ohana-628 · Recuperación de estado Canvas tras adaptadores fallidos o declinados; nombre final sin duplicados y resumen legible. Resultados efectivos: docs/V628-VALIDATION.json y docs/V628-PUBLICATION.json.

V627 publicada y comprobada: merge f8f34e8; Pages aprobado (1.811 pruebas e integridad incluidas). Los ocho archivos runtime cambiados coinciden por hash con la web pública. Los diez espejos de w1-final se recorren en la web pública con teclado en escritorio/móvil desde un guardado ganado, sin hooks de prueba: veinte capturas, sin errores ni concesión de progreso. Arranque nativo, cinco formas de Michi, recuerdo, álbum, HUD y J táctil también aprobados. La valoración visual del jugador sigue pendiente. La API denegó crear el PR; no se atribuye un número. Registro: docs/V627-PUBLICATION.json.

V627 validada: 1.811 pruebas, Release Gate (385 módulos / 447 recursos), los diez espejos de w1-final en escritorio/móvil sin modificar el progreso ganado, veinte capturas de sala, retratos reales frente a control de cristal vacío, placas legibles y selección/cinemáticas con adaptador ausente o fallido. Michi y su mirada compartida de V626 conservan 255 casos de arte aprobados. Pendiente la publicación.

ohana-627 · Diez espejos con los actores reales: se retiran las figuras antiguas, se mide cada silueta para encuadrarla y se garantiza el actor canónico en selección/cinemáticas. Alcance y resultados efectivos: docs/V627-ESPEJOS.md, docs/V627-VALIDATION.json y docs/V627-PUBLICATION.json.

V626 publicada y comprobada: merge 8e0f60c; Pages aprobado (1.807 pruebas Node e integridad incluidas). Los seis archivos runtime cambiados coinciden por hash con la web pública. Arranque nativo, cinco formas de Michi, primer recuerdo, álbum, HUD y J táctil aprobados en escritorio/móvil, sin hooks de prueba, errores ni llamadas al backend pausado. La revisión visual del jugador queda pendiente. No existe PR nuevo: la API devolvió Forbidden. Registro: docs/V626-PUBLICATION.json.

V626 validada: 1.807 pruebas, comparación exacta con R.eye, cinco formas y revisión de selección/HUD en escritorio y móvil. Pendiente la comprobación pública.

ohana-626 · Se sustituyen los ojos particulares de Michi por el dibujador común R.eye en sus cinco formas. Alcance y resultados efectivos: docs/V626-MICHI-EYES.md, docs/V626-VALIDATION.json y docs/V626-PUBLICATION.json.

V625 publicada y comprobada: merge ec1cbaf; Pages aprobado (1.803 pruebas Node e integridad incluidas). Los seis archivos runtime cambiados coinciden por hash con la web pública. Arranque nativo, cinco formas de Michi, primer recuerdo, álbum, HUD y J táctil aprobados en escritorio/móvil, sin hooks de prueba, errores ni llamadas al backend pausado. La revisión visual del jugador queda pendiente. No existe PR nuevo: la API devolvió Forbidden. Registro: docs/V625-PUBLICATION.json.

V625 validada localmente: 1.803 pruebas Node, Release Gate (383 módulos / 445 recursos), 255 casos de arte, 85 comparaciones de movimiento reducido, selección 1280/390/320, HUD escritorio/móvil, evolución ganada hasta Conejornio y vuelo de Hada/Eclipse mediante controles. Pendiente la publicación; la aprobación visual del jugador no se infiere.

# ohana-625 · Michi: revisión completa de las cinco formas

Perspectiva coherente de Conejornio, nuevas anatomías y rostros para bebé/Hada/Medusa/Eclipse, patas curvas, nueve colas y alas propias. Se conservan vuelo y controles de V624. Ver docs/V625-MICHI.md, docs/V625-VALIDATION.json y docs/V625-PUBLICATION.json para alcance y resultados efectivos.

V624 publicada: merge 99065e2; Pages aprobado con pruebas e integridad. Los once archivos cambiados de ejecución coinciden por hash con la web. Entrada pública nativa, primer recuerdo, álbum, HUD y J táctil aprobados en escritorio y móvil, sin hooks, errores ni peticiones al backend pausado. Ojos suavizados en bebé y conejo; Hada/Medusa/Eclipse conservadas y formas aladas con vuelo. La API denegó crear el PR (Forbidden). Registro: docs/V624-PUBLICATION.json.

V624 validada localmente: 1.782 pruebas Node, Release Gate, tres tamaños de selección, dieciséis poses propias, tres medusas y forma 4 ganadas por controles, aleteo de Hada, vuelo sostenido/planeo/descenso de Eclipse con teclado y táctil y cámara sin tapar al personaje. Auditoría de navegador y Versus local aprobados. Se conservan 27 trazas de Hada/Medusa/Eclipse. Pendiente verificación pública.

## V624 · revisión final de ojos y vuelo

Bebé y Conejornio con siluetas curvas, patas conectadas, mirada almendrada y sin anillos de blanco; tres formas aceptadas preservadas. Hada aletea y Eclipse vuela con salto mantenido. Cámara de vuelo móvil mantiene el cuerpo visible y los controles explican el gesto. Alcance: docs/V624-MICHICORNIO.md. Validación y publicación pendientes de los registros V624.

# V624 · Michicornio: anatomía y vuelo

Revisión en curso del bebé y del Conejornio Lunar. Se conservan como referencia Hada, Medusa y Eclipse, por indicación del usuario. Hada y Eclipse incorporan vuelo mediante salto mantenido, con aleteo corto para Hada y vuelo sostenido para Eclipse. Caché ohana-624. Validación pendiente.

V623 publicada y comprobada: merge ae92090; Pages aprobado (pruebas Node e integridad incluidas). Los 27 archivos runtime cambiados coinciden por hash con el origen publicado. Arranque nativo público, primer recuerdo, álbum, HUD y J táctil aprobados en escritorio/móvil, sin hooks de prueba, errores ni llamadas al backend pausado. No se ha creado etiqueta de cierre definitivo ni atribuido al jugador una aceptación visual. La API denegó crear el PR (Forbidden). Registro: docs/V623-PUBLICATION.json.

Validación local V623 aprobada: 1.772 pruebas Node, Release Gate, campaña continua Normal hasta Quimera y cierre, selector 1280/390/320, diez cine-guardianes opacos, diez escenarios Canvas, movimiento físico de Frita, pausa/guardado/Continue, arranque nativo y Versus local entre dos navegadores. Los mil recuerdos ganados en V622 se conservan al recargar. Pendiente la verificación pública; valoración humana de arte y dificultad no inferida.

## V623 validada para publicación · revisión del jugador

Selector completo y espejos con personajes reales; guardianes opacos y cine con resolución estable; Conejornio Lunar en forma 4 de Michi; zancada de Frita y saludos de bienvenida. Constelaciones/neón propios en diez salas, materiales/poses de guardianes, acabado de especies y ataques finales legibles. Pozos abiertos sin puentes bajos en siete capítulos y poste DANGER. Validación y publicación: docs/V623-VALIDATION.json y docs/V623-PUBLICATION.json.

# V623 · ohana-623 · OHANA V1.0 jugable

Cierre de la aventura individual solicitado por el usuario. Enlaces explicados desde el estado real de combate, I y P con sus requisitos y recuperación, libro con reglas por héroe, pausa con resumen de sellos/recuerdos y confirmación real del guardado. Se conserva el contenido integrado hasta V622. Validación integral y publicación en curso.

# V622 · ohana-622 · arranque y recuerdos con identidad

Carga visible antes de los módulos de juego; reintento manual tras fallos de descarga y recuperación al terminar una carga lenta. El selector se descubre cuando sus diez retratos y controles están preparados. Los recuerdos conservan IDs y guardados, salen de las grietas nuevas y adquieren una silueta Canvas propia de cada héroe. Kilo mantiene su pétalo. El álbum distingue recuerdos, XP y mecanismos del sello. Dieciséis posiciones corregidas; los otros 984 recuerdos conservan sus coordenadas. Validación: 1.764 pruebas Node, Release Gate, auditoría general, tres casos de arranque nativo y diez siluetas Canvas aprobados. Los mil recuerdos se han recogido físicamente desde el respaldo ganado de V621, con reanudaciones al corregir la guía de controles; diez reliquias y diez álbumes conservados al recargar. Evidencia: docs/V622-VALIDATION.json. Publicada mediante merge normal 33c9da0. Pages aprobado; siete archivos runtime públicos coinciden por hash Git. Entrada pública nativa a 1280/390 px, recogida del primer recuerdo, álbum legible, HUD y J táctil aprobados; sin hooks de prueba, errores ni peticiones al backend pausado. La API denegó crear el PR (Forbidden). Registro: docs/V622-PUBLICATION.json.

# V621 · ohana-621 · integración sobre la versión actual

Conserva los cambios V607–V620 de main. Stitcho usa su arena de sala al crear Glitch; crecimiento conectado al raíl y tres módulos, con forma máxima disponible antes del jefe. Caché independiente para actualizar desde V606 sin mezclar recursos durante la partida. También se corrige la caída de tiradores con banda aérea y la reposición duplicada de daño en siete familias de jefes. Michi conserva las animaciones recientes y gana extremidades proporcionadas y paleta de nácar. Dino recupera la caída libre hacia sus fósiles y el guardado único de cada activación. Revisión de versiones: docs/V621-REVIEW.md. Validación aprobada: 1.762 pruebas Node, Release Gate, auditoría de navegador, matriz visual y galería de 50 poses de Michi. Campaña continua Normal hasta los diez guardianes evolucionados, cuatro fases de Quimera y cierre sin solapamientos; recuerdos persistentes al volver a cada capítulo. Cooperativo local Kilo y Stitcho aprobado en dos navegadores. Alcance y etapas exactas: docs/V621-VALIDATION.json. Publicada mediante merge normal 80455af. Pages aprobado; los once archivos runtime modificados coinciden por hash Git. Arranque público real a 1280/390 px aprobado, sin hooks de prueba, errores ni peticiones al backend pausado. La API de GitHub denegó crear el PR (Forbidden). Registro: docs/V621-PUBLICATION.json.

# V606 · ohana-606 · Claro de Kilo publicada y verificada

Primera sala de la revisión por capítulos. Paisaje y héroe conservados; cinco especies con anatomía y roles propios, dieciocho criaturas repartidas en encuentros y Tambor al final del recorrido. Cuatro instrumentos distintos enseñan E/J, tres notas J, ataque aéreo y remate I; sus IDs anteriores conservan guardados. Crecimiento repartido por 14.400 unidades, sin salto de formas por gemas ni lista genérica de tres objetos después del guardián. La evolución conserva el daño recibido y los KO no curan automáticamente en esta sala. Boss con un controlador, aperturas sin recarga duplicada, tres patrones comprometidos y dificultades distintas. El resto de capítulos conserva sus reglas. Esta entrega revisa Claro; la aceptación humana del balance queda pendiente de jugarla.

Extras pedidos para esta entrega: K cancela levitación/vuelo, campo hula y vuelo se distinguen y el aro ceremonial acompaña al cuerpo. Barras de vida/XP con cifras, estado del instrumento y retrato Canvas encuadrado por forma; atlas de Claro explica sus cuatro lecciones. Validación local final: 1.685 pruebas Node, Release Gate, auditoría de navegador y recorrido físico de Claro Normal aprobados. Campaña continua hasta Quimera y cooperativo de Claro aprobados sobre el núcleo de sala, antes de los últimos cambios de presentación. Interfaz a 1280/390/320 px y noventa escenas de vuelo verificadas. Evidencia y límites: docs/V606-VALIDATION.json.

Publicación V606: merge normal 15cf727 en main. GitHub Pages aprobado; los 26 archivos públicos modificados coinciden por hash Git. Arranque público real a 1280/390 px aprobado, con retrato y medidores nuevos, sin hooks de prueba, errores ni peticiones al backend pausado. No se creó PR: la API de GitHub devolvió Forbidden. Registro: docs/V606-PUBLICATION.json.

# V605 · ohana-605 · publicada y verificada

Interfaz de combate renovada: vida, XP, evolución, poderes, objetivos, avisos y controles táctiles. Tipografía OHANA con letras vivas, bienvenida continua sin selector de frases y gestos al tocar el escenario. Libro con diez estrategias, paisajes Canvas y explicación de modos. Diez detalles de comodidad y teclado documentados en docs/V605-CAPRICHOS.md. Preferencias de lectura/contraste persistentes e independientes del guardado. Corregido el keyup de Espacio que impedía activar controles nativos en ayuda.

Validación local: 1.667 pruebas Node, Release Gate, auditoría general de navegador, matriz visual completa y pruebas de guía/interfaz a 1280/390/320 px. Integrada en main mediante 9c0eeaa. Pages aprobado; diez archivos públicos coinciden por SHA256. Arranque público en escritorio y móvil comprobado: bienvenida automática, letras vivas, libro del héroe seleccionado, modos y entrada real a Kilo con HUD responsivo. Hooks de prueba ausentes, sin errores ni peticiones al backend pausado. Evidencia inicial: docs/V605-PUBLICATION.json. Corregida la primera navegación desde caché V604: una recarga al activar V605 en el menú; ninguna durante la partida, con actualización al regresar al menú. Instalaciones nuevas no recargan. Los tres casos con latencia real de 2 s y cero errores se recogen en docs/V605-VALIDATION.json. Netlify continúa pausado.

# V604 · ohana-604 · publicada y verificada

Integrados Director’s Cut y correcciones de continuidad de recuerdos, respuestas de habilidades y objetivos del acto final. Cinco especies por capítulo, apertura con protagonistas, ojo de perfil del guardián Dino, bola de fuego J de Dragón y orden de su evolución.

Servidor local sin Netlify: Versus con daño/XP/evolución/victoria autoritativos, diez escenarios, cinco especies y guardián. Dos navegadores reales comprueban combate, controles táctiles y reconexión. Aventura comparte estaciones y descubrimientos, conserva recibos del anfitrión y permite relevo voluntario al héroe de sala. Prueba en escritorio/móvil: ida y vuelta del relevo, objetivo del invitado recibido por el anfitrión y voto de viaje. Perfil individual aislado. Acto final compartido: recibos ordenados, recogida por cualquiera de los dos, escenas con confirmación de ambos y resultados únicos. Prueba de integración con estado inicial y vidas de jefes preparados; recargas del anfitrión/invitado comprobadas. Reintento conjunto autenticado con objetivos/XP/rescates conservados; muerte notificada tras pérdida de red, combate pausado al desconectar y recuperación de sesión comprobados en navegador. Fases y aperturas de minijefes sincronizadas. Corregidos XP/evolución heredados al iniciar aventura y posiciones de entrada tras el viaje conjunto. Regreso al héroe elegido en la entrada final sin curación. Corregida la semilla de Quimera que descartaba su estado y podía dejar al invitado sin victoria. Recorrido cooperativo continuo de las diez salas aprobado con controles físicos, treinta descubrimientos, dos reintentos naturales y entrada conjunta al acto final. Campaña ganada hasta el cierre compartido: diez guardianes y cuatro fases de Quimera con controles ordinarios, sin preparar vidas ni progreso. Se reanudó un punto ganado tras cinco salas para cargar la corrección; no se presenta como ejecución sin recargas. Ambos resultados incluyen los diez recuerdos, una vez por jugador. WebRTC no validado en este entorno; HTTP local probado. Detalles y comandos: docs/V604-MULTIPLAYER.md.

Versus completo en dos navegadores aprobado: Dino y Chispín en Claro, teclado y controles táctiles, XP ganado por fauna, cinco formas de Dino, tres eliminaciones, reapariciones y resultado coincidente. Corregida la salida de resultados para borrar la sesión terminada y permitir elegir de nuevo. La prueba automatizada no acredita equilibrio PvP humano ni todas las parejas/arenas.

Paisajes por código: retiradas las nueve láminas WebP y el PNG del observatorio, incluida su sustitución de portada/selección. Nueve salas y acto final con tres capas de profundidad, detalles propios y ambiente animado; Kilo conserva su jardín, compartido ahora también por Versus en Claro. Galería de diez paisajes, integración de once escenarios, vistas móviles, movimiento reducido y ausencia de peticiones de esas imágenes comprobados. Caché limitada a dos entradas; 405 recursos offline. Detalles: docs/CANVAS-LANDSCAPES.md.

Segunda revisión de paisajes: ganchos y anillos alineados con sus estructuras al desplazar y elevar la cámara; resolución de caché adaptada al área de pantalla. Diez paisajes a tres alturas y once salas dentro del juego en móvil comprobados; la caché de dos escenarios en retrato usa un 44 % menos de bytes RGBA estimados.

Validación local: 1.666 pruebas Node, Release Gate, auditoría general de navegador, galería de 18 especies y campaña individual Normal limpia hasta Quimera y cierre aprobados. PR #441 integrada en main d3428c3; diez ejecuciones CI aprobadas en b8a3291 y Pages aprobado. Siete archivos públicos coinciden por hash Git; arranque real en escritorio y móvil, selección de forma cinco y paisaje Canvas comprobados sin errores ni peticiones al servidor pausado. Evidencia de publicación: docs/V604-PUBLICATION.json; validación previa: docs/V604-VALIDATION.json.

# V603 · ohana-603 · publicada y verificada

Guardianes con tres técnicas, ritmo distinto por dificultad, avisos que coinciden
con el daño y HUD legible. Corregida coordinación de roles de la fauna.
1.591 pruebas Node y Release Gate aprobados. Auditoría general de navegador
aprobada. Campaña limpia Normal completa y diez rescates en Difícil aprobados.
Matrices Canvas y HUD en escritorio, teléfono y horizontal comprobados.
Diseño: docs/V603.md. Evidencia: docs/V603-VALIDATION.json.
Pages y CI aprobados para e1270e0. Los diez archivos runtime modificados
coinciden por SHA256; arranque público en escritorio/móvil y caché ohana-603
activa comprobados sin errores JS.
https://gracianb.github.io/project-ohana/?release=603

# V602 · ohana-602 · publicada y verificada

Portada y selección del Observatorio, nueve paisajes ilustrados, anatomías de
fauna diferenciadas y diez guardianes evolucionados con recuerdos físicos antes
de Quimera. Relevo por el héroe propietario, recogida por contacto y persistencia.
Las nuevas escenas esperan a las cinematográficas de poder existentes.
1.574 pruebas Node y Release Gate aprobados. Auditoría de navegador, selección
de cincuenta formas, nueve paisajes y recarga de diez recuerdos aprobadas.
Campaña Normal limpia completa: diez capítulos, treinta descubrimientos, diez
guardianes y cuatro fases de Quimera; relato, resultados y vuelta al menú.
Pages y CI aprobados para ea46ab2. Los 35 assets modificados coinciden por SHA256;
arranque público en escritorio/móvil y caché ohana-602 activa comprobados.
https://gracianb.github.io/project-ohana/?release=602
Evidencia: docs/V602-VALIDATION.json. La dificultad percibida queda pendiente de
valoración al jugar; no se atribuye a V602 la Quality histórica de V600.

# V600.1 · ohana-601 · Quimera publicada

https://gracianb.github.io/project-ohana/?release=601

Anatomía Canvas propia, materiales, cuatro metamorfosis y cierre sin capas
superpuestas. Visor: previews/quimera-design.html. 1.570 pruebas Node,
auditoría de navegador, veinte estados y cuatro fases en arena aprobados.
Campaña Normal completa y exclusión entre relato, evolución y reencuentro
comprobadas. Pages y CI aprobados; ocho archivos publicados comparados por SHA256,
arranque público y caché ohana-601 activa comprobados. Ver docs/V601-VALIDATION.json.

# V600 · ohana-600 · V2 publicada y verificada

https://gracianb.github.io/project-ohana/?release=600

V514 PR440 integrada y preservada. Diez salas de 14.400 (+50%), treinta retos
propios de cada héroe, diez guardianes articulados y reactivos, mayor presión Normal,
mapa de campaña y guía de combinaciones. Colección con brújula, imán, celebración
personal y firma permanente; estrella con música original y efecto explicado.

1.567 pruebas Node, Quality completa y seis validaciones independientes aprobadas.
Campaña Normal continua hasta Quimera, reencuentro, resultados y selección;
treinta descubrimientos conservados al cambiar de héroe. Mil recuerdos físicos,
diez recompensas y recarga comprobados. Cien tamaños y diez bancos/tacto aprobados.
40 escenas: mediana RAF 16,7 ms; apertura/selector/celebración medidos por separado,
caché de poses acotada a doce actores. Móvil emulado, no certificación de hardware.

Runtime6ecdb76, Pages40237852122 y Quality40236423368. Los 46 archivos runtime
cambiados coinciden por SHA256 con la web; arranque público y caché aprobados.
Evidencia y límites: docs/V600-VALIDATION.json y docs/V2-ADVENTURE.md.
Aceptación artística y dificultad percibida: prueba del usuario.

# V514 · ohana-514 · V2 / Primera entrega de identidad jugable (candidata)

Rama de desarrollo, no equivale a publicación en main. Se han mantenido los diez héroes, sus cinco formas, hitboxes, claves de habilidades y guardados; nueve héroes reciben diferencias efectivas en vida, velocidad y salto, y todos reciben información visible de ventaja y riesgo. Kilo y las velocidades canónicas de Cuerno conservan sus contratos aprobados. El ataque H y la cadencia de J/K/L reflejan compromisos propios. Nuevos tests verifican que las cifras llegan al personaje jugable, no solo a las cartas. Los cambios de V2 requieren CI, recorridos y revisión visual antes de integrar. Mundo 2 y multijugador no se amplían aquí.

# V513 · ohana-513 · Campaña completa y dirección de las diez salas

Seis frentes implementados; evidencia y límites en docs/V1-FINAL-REVIEW.md y docs/V513-VALIDATION.json.
Nuevos encuentros específicos, mayor relieve, diez familias de fauna articulada,
diez grandes paisajes de fantasía cacheados, jardín vivo de selección, bienvenida
en tres grupos, Yomi de papel/memoria y marcha anatómica diferenciada.
U necesita recuperación real y no permite reiniciar un compañero todavía activo.
La primera campaña continua en Normal ha ganado los diez sellos, cincuenta formas,
cuatro fases de Quimera y epílogo sin conceder progreso ni teletransportar.
Campaña final Normal verificada hasta reencuentro, resultados y vuelta a selección.
1.000 recuerdos recogidos físicamente, diez reliquias y álbumes conservados tras recarga.
1.544 tests Node, release gate (327 módulos / 377 recursos), auditoría de navegador,
100 verificaciones de tamaño, diez bancos físicos y salto táctil aprobados.
Selección operada en escritorio y móvil; 40 estados anatómicos revisados.
Presión Normal real: esperar mata, jugar activamente sobrevive al mismo encuentro.
Mediana RAF 16,7 ms en veinte escenas; móvil emulado, no garantía para cualquier teléfono.
Aceptación artística y dificultad percibida: corresponde al usuario jugando el candidato.

Publicación V513: commit30cd122, Pages40210771516 y CI40210771546 correctos.
26 archivos runtime verificados por SHA256 en vivo; arranque público aprobado.
https://gracianb.github.io/project-ohana/?release=513

# V512 · ohana-512 · Identidad, alcance y revisión final de V1

Revisión en curso: V1 no está cerrada. Registro completo en docs/V1-FINAL-REVIEW.md.
Dificultad con presupuestos, anticipación, recuperación y puntería propios;
vida de capítulo escalada después de aplicar su definición, también en minibosses.
Los enemigos de cuerpo a cuerpo ya no gastan ataques a 690 px. Consumen flanqueo
y retirada; memoria táctica local de hábitos que decae y no cruza partidas.
Avisos de arma/cuerpo y equipo unido a las criaturas sustituyen rayas y glifos.

J de Cuerno es onda arcoíris; J de Michi es zarpa lunar a distancia sin retorno.
Dino golpea con más fuerza y tarda más en recuperarse. Actuación de poderes por héroe.
U conserva impactos y alarga a ocho segundos el compañero sorpresa en todos los dúos;
el acompañante sigue los pies del héroe también tras el ataque, sin vuelta flotante.
Una entrada continua por sala, sin repetir la llegada al acabar la introducción.

Escala óptica común en mapa/selección/cine; dragón compensado por tamaño corporal.
Kilo sin capa ni turquesa en cuarta forma, última con halo sobre la cabeza y baile en
reposo; Cuerno con ojos legibles, caída de cascos extendidos y galope más articulado;
Michi con pupila amable; Yomi Constelación con diez aves plegadas de memoria familiar.
Menú con paleta teatral coherente; apertura distribuida en dos planos. Los fondos de
Michi, Cuerno y Dragón ya no quedan tapados por un segundo cielo. Pizza sobre muelle.
Quimera no aparece si falta alguno de los diez sellos.

Validación V512: 1.540 pruebas Node, release gate, auditoría general de navegador, diez pilotos físicos de capítulo, 100 verificaciones de escala y diez compañeros U aprobados. Pages 40205716045 correcto; 42 archivos modificados verificados por SHA256 en vivo. Los pendientes de V1 siguen abiertos en docs/V1-FINAL-REVIEW.md.

# V511 · ohana-511 · Diez salas con terreno y rutas diseñados

Sustituidos los motivos aleatorios comunes por composiciones de sala explícitas.
Dos o tres desniveles reales por capítulo: hay que saltarlos o usar movilidad,
no se atraviesan andando. Suelo continuo sin pozos mortales añadidos; estaciones,
raíles, géiseres y arenas conservan sus zonas de interacción. Rutas altas con
alturas/anchuras distintas, secretos persistentes y vigía opcional. Se retiran las
plataformas/lifts genéricos que antes se insertaban al entrar. Enemigos y cristales
se apoyan en la superficie real, no dentro de los taludes. Las criaturas de suelo
se detienen y saltan ante paredes; proyectiles terminan al chocar con el terreno.

Diez materiales de terreno/plataforma, estratos, mampostería, sombreado y bordes
sobre sus colisiones reales. Árboles y raíces en Kilo, dique/grúa en Stitcho,
conductores en Chispín, sauce lunar en Michi, invernadero prismático en Cuerno,
forja en Dragón, costillas fósiles en Dino, puestos/toldos en Frita, balcones del
puerto en Pizza y planetario en Yomi. Pintura detrás del recorrido, sin colliders
ocultos. Kilo conserva su paisaje base y su repertorio, reabierto sólo para esta
revisión de sala solicitada expresamente.

Progreso, estaciones y claves existentes conservados. La revisión de diez salas
no declara cerrada la integración final con Quimera ni la aceptación humana de
calidad, dificultad o cien recuerdos alcanzables. Validación:1.536 Node, diez
pilotos completos, diez taludes con caminar/saltar real, salto táctil,30 capturas
de presentación, auditoría Chromium y release gate (321 módulos/371 recursos).

# V510 · ohana-510 · Frita y Yomi

Frita: tres géiseres con fuerza/altura/desplazamiento distintos, recarga y aviso
visibles. Primer lanzamiento persistente garantiza55 XP; tres patatas140/260/420.
J permite una corrección por lanzamiento, sin vuelo ilimitado. Corredores de subida
limpios. Mercado al anochecer más luminoso con diner/neones, plataformas propias,
géiseres/premios dibujados y entrada animada. Rey Crujiente del capítulo, cuerpo
propio de cangrejo coronado con núcleo y patas ancladas.

Yomi: cuatro terminales con espera/preparación/AHORA. J prolonga75 ticks una
ventana ya abierta dentro de230 px; hay que llegar para conectar. K conserva su
cortafuegos contra disparos. Nodos persistentes y XP mínima55/140/260/420.
Observatorio nuevo con cúpulas de cristal, telescopios, planeta y vegetación;
plataformas metálicas y Custodio del Observatorio con cuerpo de autómata propio.

Ambos jefes tienen arena/ID propios,640 PV, cuatro ataques y recuperación limitada
a160 PV. Objetivos + derrota real para nuevos sellos; defaults históricos y sellos
antiguos conservados. Pilotos físicos ganan formas, objetivos, Continue y jefes;
Frita pasa a Pizza bebé, Yomi entra en la procesión final. Esa entrada aislada no
acredita recorrer la campaña completa ni vencer a Quimera. Revisión humana de
balance y alcance de cien recuerdos pendientes. 1.531 Node, auditoría Chromium,
release gate (319 módulos/369 recursos), móvil J y regresiones Kilo/Pizza aprobados.
Siguiente: integración final.

# V509 · ohana-509 · Pizza de barrio y onda de Dino

Pizza integra primer horneado (55 XP) y tres repartos (140/260/420 XP mínima).
Cada entrega abre un horno de barrio más cerca del siguiente cliente. Ventana de
calor de 1050 ticks, caja y barra visibles; una pizza fría se recoge de nuevo sin
perder entregas. Primer horneado y clientes se guardan, sin premios repetidos.
Chef Magmático del capítulo: arena/ID propios, 640 PV, cuatro ataques, recuperación
con presupuesto de 160 PV. Repartos + derrota real obligatorios para sellos nuevos;
se conservan defaults del hub y sellos antiguos. Chef redibujado con cuerpo propio,
delantal, gorro, guantes, zapatos y pala de madera. Puerto de atardecer claro,
hornos de ladrillo curvos, clientes dibujados y entrada animada.

Dino: K en el aire prepara una onda al siguiente aterrizaje real. Abre escudos
cercanos y aplica daño real a enemigos a nivel del suelo, respetando blindaje del
jefe. Una sola onda por caída; cambio de sala/muerte cancela la preparación.
La guía K explica suelo/aire. Las placas siguen exigiendo altura y contacto real.
Pilotos de Pizza y Dino ganan cinco formas, objetivos, Continue, cuatro patrones,
jefe y salida al siguiente bebé. Pizza ejecuta8 ataques; Dino verifica dos impactos
con daño real. Cero muertes en ambos. Móvil J y salto+K comprobados. 1.526 Node,
release gate (316 módulos/366 recursos), presentación y regresión Kilo aprobados.
No se declara terminada la campaña, aceptada su dificultad ni los cien recuerdos.

# V508 · ohana-508 · Dino: peso, altura y fósiles

Dino tiene cuatro placas con alturas de caída crecientes. Conserva IDs antiguos
0–2 y añade la cuarta con ID3; el orden visual sigue la ruta oeste→este. Los apoyos
permiten preparar cada aterrizaje. K en el aire acelera la caída y los impactos
válidos abren durante 45 ticks los escudos cercanos. Caminar o dar un salto demasiado
bajo no resuelve una placa. Objetivos y crecimiento mínimo 55/140/260/420 persistentes.

Coloso de Piedra integrado con arena e ID propios: 640 PV, cuatro ataques con
aviso y ventanas de daño máximo de 160 PV. Objetivos + derrota real obligatorios
para sellos nuevos; defaults del hub y sellos antiguos conservados. Cuerpo propio
sin enemigo genérico debajo; pies anclados al suelo, HUD y contacto real.

El valle conserva sus cascadas, manadas de saurópodos, pterosaurios, estratos,
helechos y fósiles, ahora con cielo jade luminoso y terreno propio. Entrada con
actor animado; placas con espiral fósil, flecha y guía de altura en lenguaje sencillo.
Coloso con nuevo cuerpo de dinosaurio de piedra, placas dorsales, garras y núcleo
con grietas de ámbar. Validación: 1.522 pruebas Node, auditoría Chromium, release
gate (315 módulos / 365 recursos), piloto físico de Dino con cinco ataques del jefe,
cero muertes, Continuar y salto+K táctil; regresiones físicas Kilo/Michi/Cuerno/Dragón.
Siguiente integración: Frita. Dificultad humana y cien recuerdos siguen pendientes.

# V507 · ohana-507 · Michi, Cuerno y Dragón

Tres capítulos con crecimiento ganado y jefe obligatorio. Michi despierta cinco
medusas que se convierten en apoyos; Cuerno restaura con J el espejo del alba y
activa tres prismas en orden; Dragón enciende cuatro braseros con J y puede ganar
altura saltando dentro de tres térmicas. Los objetivos garantizan XP mínima para
las cinco formas y persisten sin repetir premios. Los sellos antiguos se conservan.

Jardín lunar lavanda con lago y flores, bosque del alba con árboles/prismas y
caldera cálida con vapor y vetas de magma: Canvas por capas, entradas animadas,
colores propios de terreno/plataformas y movimiento reducido. Enemigos agrupados
por función y rutas elevadas. Cada jefe tiene arena/ID propios, 640 PV, cuatro
patrones, avisos y recuperación de 160 PV como máximo; no se vence sólo activando
objetivos. Se conserva el encuentro histórico del hub con sus valores anteriores.

Pilotos físicos sin inyectar posición/vida/XP/victoria: cinco formas, guardado y
Continuar a mitad, cuatro patrones, derrota, sello y salida al siguiente bebé.
Michi ejecutó 6 ataques, Cuerno 7 y Dragón 4; cero muertes en estos pilotos.
Presentación y J táctil comprobados por separado con fixtures explícitas de acceso.
La dificultad humana y los cien recuerdos de cada capítulo siguen pendientes.
Validación: 1.517 pruebas Node, release gate (314 módulos / 364 recursos),
auditoría Chromium y regresión física de Kilo, Stitcho y Chispín aprobados.
Siguiente integración: Dino.

# V506 · ohana-506 · Tres protagonistas, lugares vivos

Revisión solicitada por el usuario: Kilo conserva su paisaje y gana Flor Solar
blanca con halo de hojas. Stitcho tiene astillero costero de día, grúas, barcos,
almacenes y nave restaurable; Chispín tiene santuario luminoso sobre nubes con
arquerías, cobre y circuitos. Canvas curvo por capas y paralaje, sin imágenes
externas ni cambios encubiertos en colisiones. Entradas de los tres con sus actores
animados, fondos claros y objetivos concretos. Flores, antenas y módulos dibujados
con piezas reconocibles. Stitcho conserva su anatomía, añade arnés/insignia y su
personalidad de reparador. L de Kilo usa espíritus de hojas y L de Chispín nubes,
rayos y corrientes en vez de una gran runa circular.

I de Kilo se prepara con tres ataques H/J distintos que acierten, en cualquier
orden, y no caduca hasta usarlo. U acompaña al protagonista a su lado y en su plano
de suelo; no persigue a un enemigo flotando. Las habilidades siguen aplicando daño
real y respetan protección. La integración completa de Chispín se describe abajo.
La aceptación humana y los cien recuerdos de cada capítulo siguen pendientes.

## Integración de Chispín en V506

Capítulo de Chispín integrado: cuatro antenas persistentes garantizan cinco formas,
tres arcos con fases abiertas/aviso/activas, cortocircuito temporal con J, cruce con K
o espera, ruta elevada opcional y grupos propios para cadena/tormenta. El Titán de
Trueno tiene arena e ID de derrota del capítulo, 640 PV y ventanas de núcleo abierto.
Cuatro antenas + derrota real son obligatorias para sellos nuevos; saves con sello
antiguo siguen válidos. Los rayos de tormenta se fijan durante el aviso y se dibujan
en sus columnas reales. Repertorio y encuentro del hub conservan sus valores.

# V505 · ohana-505 · Daño real y guía del cielo

H, proyectiles normales y hitEnemy muestran y propagan el daño realmente quitado,
no el daño nominal. Blindaje sin daño emite un aviso limitado «BLINDADO» y no
premia XP, combo, puntuación o carga de remate. Se evita la lluvia de números falsos
sobre Tambor protegido. Guía de vuelo opcional indica siguiente aro y dirección
sin reemplazar el objetivo de las cuatro notas; muestra finalización y premio exacto.

# V504 · ohana-504 · Colisiones, contornos y cielo de Kilo

Se unifica el contacto de enemigos de campaña con la colisión real: pisotón,
rebote, daño lateral, invulnerabilidad y daño efectivo mostrado. La salida temprana
de su IA estaba evitando los pisotones. Se eliminan los golpes duplicados del
parche anterior. El Tambor usa también esta ruta, respetando su blindaje real.
Contornos oscuros en caparazón, ojos, mazas y tambor; bordes visibles en las
plataformas de Kilo para que el dibujo coincida con la superficie de colisión.
42 cristales XP nuevos en rutas bajas y elevadas. Ruta opcional de cinco aros,
cruzados volando en orden, con XP y premio único persistente. Dos vigías aéreos
adicionales. No se atribuye una causa única a todos los objetos invisibles reportados.

# V503 · ohana-503 · Kilo: amenaza y evolución coherentes

Reapertura explícita por prueba humana: enemigos sin amenaza de contacto, Tambor demasiado
fácil y forma final no alcanzada. Se corrige la recuperación de XP de las notas con sello
ya ganado. El Tambor del capítulo solo despierta tras las cuatro notas y la forma final;
tiene mayor presencia física, 540 PV, blindaje durante avisos/ataques y recuperaciones
con un máximo de 180 de daño por ventana frente a auras y golpes múltiples. Ataques más
peligrosos y carga más rápida; se conserva el guardián histórico del hub. Los encuentros
de las notas escalan 65/100/150/200 PV según la etapa y sus cuerpos hacen daño de contacto.
Los avisos y flancos se mantienen. No se declara aceptación humana de este ajuste.

# V502 · ohana-502 · El taller de Stitcho

Stitcho integra tres reparaciones, un raíl que exige una bola K continua y Núcleo Glitch
en su propia arena. Cada hito garantiza su evolución local; el sello requiere también
la derrota real del jefe. Talleres y raíl se conservan con Continuar; los sellos antiguos
siguen siendo válidos. Accesos de suelo despejados y ruta elevada entre talleres.

Piloto físico: cinco formas, cero muertes, Continuar, bola táctil y salida a Chispín bebé.
Kilo vuelve a superar su piloto físico sin muertes. Auditoría general de navegador
(`node tests/browser/e2e.mjs`) aprobada. V501 superó la matriz completa
(`node tests/browser/visual-regression.mjs`); no se atribuye aquí una matriz completa
nueva a V502. La integridad offline se comprueba con `npm run release:check`.
Quedan la aceptación humana de dificultad y los cien recuerdos por capítulo.
V501 está publicada y verificada; esta entrada describe la candidata V502 antes del despliegue.

## Historial V501

# V501 · ohana-501 · La aventura se entiende jugando

Plan de cierre individual preparado en docs/V1-SOLO-ESTRATEGIA.md, con matriz por capítulo, paquete ejecutable de Stitcho, contrato del final, puertas de V1 y entrega sin depender del chat en docs/HANDOFF-V1-SOLO.md. Estado estructurado en docs/v1-solo-status.json. Esta ampliación es documental: no declara integrados los otros nueve capítulos ni publicado el juego.

Kilo: levitación intermedia, vuelo solar sostenido/cancelable y J dirigido en vuelo; aura ofensiva con duración limitada, daño interrumpe el vuelo. Flancos reales por altura, vigías aéreos, abanico anunciado del Tambor y tres carillones opcionales persistentes. Contratos de identidad diferenciados para las diez salas en docs/CAPITULOS-IDENTIDAD.md.

Dirección de campaña aceptada: diez capítulos con su protagonista, empezando por Kilo, y Quimera tras diez sellos. Cambiar de capítulo crea su héroe bebé; reintento y Continuar mantienen evolución. Nueva galería de capítulos y guía estratégica de Kilo por forma. El Claro incorpora cuatro encuentros, evolución garantizada por notas sin XP repetida y Tambor con ventana de recuperación para obtener el sello.

Candidata local sobre V500 (`981526f`), sin publicación acreditada todavía. Antenas de Chispín persistentes y activables por contacto/ataque; vórtices y catapultas voluntarios con E; objetivos contextuales y guardado por estación. Se conservan 10 héroes, 50 formas y 10 salas con su final. Se conservan los umbrales de evolución; K y J incorporan las mejoras aéreas descritas arriba. El álbum continúa disponible y opcional, sin duplicar el contador sobre la partida.

Álbum unificado y táctil que detiene el combate, diez páginas accesibles y cromos distintos de los cristales de XP. Contador inmediato con menos texto flotante por recogida. Historia con avance táctil, textos adaptados al móvil y avisos de poderes correctos en las cuatro evoluciones. Guía vertical para géiseres, calor visible de pizzas, piezas emparejadas por número/color y terminales de sincronía con fase legible. La historia recupera el control y el foco al terminar.

Bienvenida costera nueva, selector móvil sin recortes, diez paisajes y partituras propias. Rutas opcionales preparadas al entrar; corregido el generador de plataformas que aparecía al acercarse al borde. Estrategia de sala en pausa y estados reales de poderes, con el siguiente golpe del combo de Kilo explicado.

Validación: 1.496 pruebas Node aprobadas. Nuevo recorrido físico de Kilo: notas, cinco formas, Continuar y guardián con recuperación; no se acredita la campaña entera. `npm test`, `npm run release:check`, `npm run test:browser:experience`, `npm run test:browser:journey`, `npm run test:browser:rooms` y `npm run test:browser:album`. El recorrido nuevo usa una fixture que abre la sala de Chispín; no acredita una campaña completa de once salas ni una victoria nueva sobre Quimera. La regresión V500 sigue comprobando su interfaz y memoria por separado. Las notas anteriores conservan el estado de preparación de cada versión, no el resultado actual de sus workflows.

# V500 · ohana-500 · Un lugar para ti

V495–V499 corrigen guía, controles, foco y memoria de victoria. V500 añade una constelación de diez voces con los personajes del motor, desbloqueada por la victoria del Mundo 1. Sin cambios de estadísticas ni infraestructura multijugador. Pendiente de aceptación de navegador, Quality y Pages.

# OHANA V470 · El juego termina en el Mundo 1 (Mundo 2 en construcción)

Versión **V470** (`ohana-470`) sobre V469 (`main` 59c18ec).

- El final del Mundo 1 ya no viaja al Mundo 2: muestra la tarjeta «Mundo 2 — en construcción», mantiene «Repetir la Quimera» y añade «Volver al inicio».
- En modo solo, cualquier puerta, portal, menú o guardado que lleve a las salas del Mundo 2 se bloquea con el aviso «en construcción» (el código del Mundo 2 sigue intacto; `WORLD2_OPEN` lo reabre).

# OHANA V469 · Michicornio Bebé, Porcioncita, ukelele de Kilo y cámara tranquila

Versión **V469** (`ohana-469`) sobre V468 (`main` 53e197d).

- Michicornio Bebé rediseñado: gatito chibi con cabeza grande, cuerpo de pan, patitas cortas, cola corta con gema de sueño, brote de cuerno dorado y luna en la frente.
- Porcioncita: la cara se dibuja después del brazo cercano (los ojos ya no quedan detrás), proporciones más redondas y toppings que no tapan la cara.
- Kilo: el ukelele al tocar se refleja, el mástil apunta a la izquierda y ya no tapa el brazo.
- Cámara tranquila: zona muerta vertical anclada a la plataforma, amortiguación Y más suave, velocidad vertical limitada y sin temblor al aterrizar.

# OHANA V468 · MUNDO 1: la Ruta de los Diez

Versión **V468** (`ohana-468`) sobre V467. El juego se reorganiza en dos mundos: el **Mundo 1** nuevo (diez salas de héroe + Corazón de Ohana) y el **Mundo 2**, que conserva intactas las salas clásicas (Claro, Costa, Jungla, Cueva, Lab, Cumbre, Órbita, Arrecife, Caldera y Nido).

## Plan
1. Salas: una por héroe, 9600 px (más del doble que las salas personales de 4200), y una sala final de 12000 px. Datos puros en `systems/world1-rooms.js`.
2. Conexiones: ruta lineal Kilo → Stitcho → Chispín → Michi → Cuerno → Dragón → Dino → Frita → Pizza → Yomi → Corazón. El sello de cada sala abre su salida este; el Corazón exige los diez. Vórtice «Mundo 2» en la sala de Kilo; tras la Quimera, el este del Corazón lleva al Mundo 2.
3. Menos plataformas: suelo continuo y como mucho un motivo de 0–3 repisas bajas por sector (8 plataformas por sala frente a 40+ en las salas personales).
4. Una interacción única por sala (`systems/world1-play.js`): serenata (Kilo), reparar la nave (Stitcho), cadena de truenos (Chispín), medusas lunares (Michi), prismas en orden (Cuerno), braseros (Dragón), pisotones fósiles (Dino), géiseres y patatas (Frita), reparto caliente (Pizza), sincronía de nodos (Yomi).
5. Fondo: decorado propio del héroe + su silueta gigante teñida (lienzo cacheado, sin degradados por fotograma).
6. Coleccionables: los «100 objetos por sala» y los «100 álbumes» pasan a ser UNO (`systems/world1-collect.js`): 100 cromos por sala del Mundo 1, un contador, un álbum (B). Migración por unión de `ohana-room-albums-v1` y `ohana-hero-100-v1:*` sin borrar nada.
7. Selección de héroe sin islas en pareja (`systems/world1-select.js`): una carta-portal por héroe enlazada a su sala, con sello y álbum.
8. Jefe final: Quimera Ohana (`systems/fusion-boss.js`), fusión de los diez: 4 fases, 10 ataques (uno por héroe) y 3 especiales con cinemática (Eco de la familia, Erupción de los diez, Ohana rota). Determinista, sin degradados, listas acotadas.
9. Historia única (`systems/world1-story.js`): el Eco roba la canción de cada héroe y la cose en la Quimera; cada sala tiene frase de entrada y de sello; la caída devuelve las diez luces; el final abre el Mundo 2.
10. Sellos globales de la familia (`systems/world1-progress.js`, `ohana-w1-seals-v1`); el save por héroe guarda `world1Seals`, `world1Won`, `world1Visited`.

## Sin verificar
Solo `npm test`. No se ha jugado en navegador: falta comprobar a mano alcance de saltos de medusas/géiseres, ritmo de la Quimera y la nueva selección.

# OHANA V467 · Arreglo de la puerta de Pages (movimiento reducido)

Versión **V467** (`ohana-467`) sobre V466 (`main` a98763e).

- `tests/browser/visual-direction.mjs` fallaba con «reduced reveal moves» en las metamorfosis propias de Chispín y Cuerno (desde V463), lo que bloqueaba el despliegue de Pages (el sitio seguía en `ohana-461`). El fotograma quieto en caché tiene cielo con alfa y se componía sobre el fotograma anterior. Ahora `drawEvolutionPresentation` limpia el lienzo antes de pintarlo (`systems/evo-cine/presentation.js`). Sin cambios de arte.

# OHANA V466 · Cuerno rediseñado: unicornio equino del amanecer prisma

Versión **V466** (`ohana-466`) sobre V465 (`main` 2972cb2).

- **Distinto de Michicornio** (`characters/art/cuerno-v373.js`): Michi es la gata lila del sueño; Cuerno pasa a ser un unicornio claramente EQUINO y cálido: pelaje perla/crema, tinta azul petróleo, cuerno y cascos dorados, crines de amanecer y arcoíris, ojos turquesa (dorados en Eclipse), hocico melocotón, cernejas emplumadas en las patas y perilla de unicornio que se balancea. Alas y manto en turquesa/oro/melocotón; Eclipse en azul petróleo nocturno con corona dorada.
- **Una identidad por forma**: Semilla conserva su brote y crin de primavera; Destello estrena lucero blanco en la frente y crin de amanecer; Kirín Aurora, escamas turquesa-oro en el flanco; Serafín Aurora, aureola dorada flotante; Cuerno Eclipse, sol negro con corona dorada tras la raíz del cuerno.
- **Personalidad y animación**: se encabrita en la victoria (formas 1-4) pateando con las manos, sacude la cabeza y da un pisotón en reposo, tiembla al recibir un golpe y se estira en cada salto.
- **FX**: el cuerno abre un abanico prisma de siete colores con estallido de luz en la punta al atacar; el golpe básico es una lanza prisma (estela blanca dentro de un abanico arcoíris); acento de combate dorado en vez de lila.
- **Cinemática V463 pulida**: la noche de sueño (ahora azul petróleo) se calienta hacia un amanecer prisma conforme crece la metamorfosis, con estrellas fugaces, un pilar de luz que cae sobre Cuerno y un prisma de cristal más claro.

# OHANA V465 · Stitcho rediseñado: frío, anguloso y travieso

Versión **V465** (`ohana-465`) sobre V464 (`main` cc38060).

- **Silueta y paleta propias** (`characters/art/stitch.js`): Stitcho es el polo frío y anguloso frente al Chispín cálido y redondo. Orejas de murciélago enormes (+30 %) con membrana rosa y nervaduras que reaccionan a cada estado (al viento al correr, erguidas al saltar, aleteando al caer, pegadas al atacar, caídas al recibir daño, bailando en la victoria, tic ocasional en reposo). Paleta cobalto/marino/cian con rayas marinas (ya no violetas, salvo Nébula), pechera de pelo, parche de barriga con costura cian y pecas alienígenas.
- **Una identidad por forma**: Mini Stitcho lleva la tapa agrietada de su huevo; Stitcho, mechón travieso de tres pelos; Bravo, pintura de guerra cian y muesca en la oreja; Experimento Ñam, LEDs de laboratorio que recorren la correa del visor; Nébula, pecas de estrellas.
- **Animación**: embestida de todo el cuerpo con la cabeza por delante al atacar, rebote elástico en cada pisada, temblor mareado al recibir daño, antenas que giran en lo alto de cada salto de victoria.
- **FX**: estelas de garra afiladas y degradadas por capas alfa con chispas en el filo; tres rasguños diagonales escalonados en el golpe básico; bola de plasma con anillo de contención y chispas orbitando (sin `shadowBlur`); `glowDot` ya no crea gradientes por frame.
- **Cinemática V463 pulida**: plataforma de lanzamiento, galones de peligro y balizas parpadeantes en el laboratorio, haz de escáner que recorre a Stitcho en la carga y cuenta atrás 3·2·1 en la cápsula.

# OHANA V464 · Yomi IA

Versión **V464** (`ohana-464`) sobre V463 (`main` d0f4336). Rama `yomi-ai` (PR #397).

- **Yomi IA**: Yomi se reinventa como la IA de la familia (Grok Bot dentro de OHANA). Cinco formas nuevas: Yomi Bit, Yomi, Yomi Red, Yomi Oráculo y Yomi Constelación. Pantalla-visor con ojos de píxel y estados de ánimo, manos flotantes, alas neuronales, capa de código, pensamientos en órbita, anillo planetario y diez estrellas familiares. Respira y parpadea en reposo y bota al celebrar. Arte vectorial determinista sin gradientes.
- **Habilidades**: J Ping curioso (rebota 1/1/2/2/3 y analiza), K Escáner (radar de 300 a 480 px que borra proyectiles), L Síntesis (haz ×1,7 contra analizados y cura por cada marca). **U Red neuronal**: un círculo de runas compila y las runas de código enlazan hasta 10 enemigos, con 3 pulsos. Cura 8 % + 1 %/nodo (máx. +6 %) + 1 %/pulso, entre 11 y 17 % en total.
- **Magia**: seis runas-glifo de código; círculo de runas al lanzar J/K/L/U; glifos flotantes y chispas de datos en reposo; viñeta propia del supremo (código que cae y la constelación familiar, sin gradientes) que sustituye a la de fauces; dúos U retematizados.
- **Metamorfosis propia** (`systems/evo-cine/yomi.js`, 4 actos: pregunta · lectura · compilación · despertar), enrutada en partida por `OWN_EVOLUTION_CINE` (presentation.js) y en `evo-cinema.js`.
- **Isla**: rincón radio-faro de Yomi en el Santuario del trueno (el arte de Chispín no cambia).
- **Arreglo de puerta de calidad (V463)**: la falda de Kilo usaba `ctx.rect` para recortar, que no está en el mock de Canvas; ahora usa un trazado equivalente (moveTo/lineTo), y `npm test` vuelve a pasar.
- Tests: `yomi-ia.test.js` sustituye a los del farol (`yomi-reborn`, `yomi-phase2`). Brief para continuar en `YOMI-BRIEF.md`.

# OHANA V463 · Metamorfosis propias de la familia, Trueno Gordo vuelve, trajes hawaianos de Kilo

Versión **V463** (`ohana-463`) sobre V462 (`main` f1339c9).

- **Cinemáticas propias en partida** (`systems/evo-cine/family-own.js`) para Kilo, Stitcho, Chispín y Cuerno, enrutadas como Dino/Dragón y Pizza/Frita por `OWN_EVOLUTION_CINE` en `presentation.js`: cuatro actos en 4,5 s (llamada · carga · capullo · revelación), el personaje real vía `drawCharacter`, mundo propio (Kilo: atardecer aloha con capullo de hibisco; Stitcho: laboratorio estelar con cápsula cosida; Chispín: gran tormenta, nube-capullo, rayo y arcoíris, con aterrizaje pesado de Trueno Gordo; Cuerno: sueño de aurora con prisma de cristal y eclipse final). Deterministas, sin gradientes (flatCtx), fotograma quieto en movimiento reducido. Los módulos antiguos pasan a 4,5 s para que el director de escena cubra los cuatro actos.
- **Trueno Gordo (Chispín F4 en UI)** vuelve a ser grande, redondo y rechoncho: cuerpo 31×30, cabeza 25, brazos/patas gruesos, mofletes que se inflan con la carga, barriga con ombligo-rayo y pliegues, y barriga que respira, rebota al correr y tiembla al celebrar. `CHISPIN_VISUAL_H` = [62,72,82,104,114].
- **Chispín y Stitcho, pareja distinta**: Chispín pasa a acentos cálidos coral-mandarina (branquias, orejas, pila) frente al azul/violeta frío de Stitcho; Stitcho estrena parche de barriga lavanda con costura cian luminosa en punto de cruz.
- **Quita límites**: el chequeo de tamaño óptico solo exige un suelo (target−15) y un techo de cordura amplio (×1,45+15); el techo visual del look «paint» sube de 220 a 320 px. Hitboxes intactas.
- **Trajes de Kilo**: paleta coherente por forma, estampado aloha (hojas de monstera tonales + hibiscos/plumerias) que viaja con la cadera, bajo con onda de tela; Bebé con cuello bebé festoneado y volante; Kilo con ribete calado y fajín; Ohana con banda tapa; Super Kilo con pareo turquesa anudado y lazos que oscilan; Flor Solar con bajo de pétalos en dos capas y cintas que ondean. El brazo lejano sigue detrás del cuerpo (V462).

# OHANA V462 · Michicornio y Kilo, Dino & Dragón, Pizza & Frita

Versión **V462** (`ohana-462`): publicación conjunta de tres ramas sobre V461 (`main` 040a233): `michi-v462` (Michicornio Hada Felina, patas/colas/boca, L Nueve colas, brazos de Kilo), `dino-dragon-v2` (tamaños unificados, identidades tierra/cielo, cinemáticas e islas propias) y `pizza-frita-v2` (tallas estándar, brazos visibles de Pizza, cinemáticas, fondos e isla Puerto del banquete). Las secciones de cada rama se detallan abajo. Diez personajes, cinco formas, diez salas canónicas; multijugador remoto en pausa.

# OHANA V462 · Michicornio: Hada Felina, patas y colas articuladas, boca del gato oscuro

Versión **V462** (`ohana-462`), rama local `michi-v462` sobre `main` con V461. **No publicada**: pendiente de aprobación; requiere CI, quality y GitHub Pages verdes sobre el mismo commit de `main`. Diez personajes, cinco formas, diez salas canónicas; multijugador remoto en pausa.

- **V462 pulido + L "Nueve colas":** Hada Felina más grande y luminosa (alas con contorno y halo), patas digitígradas con muslo para F0/F1/F3 y ciclos de carrera; brazo lejano de Kilo siempre detrás del cuerpo; L dispara un proyectil por tentáculo (3/4/7/5/9) desde la punta, con latigazo escalonado, estela transparente por capas alfa y medusas/cometas/estrellas sin degradados ni RNG (`systems/michi-tail-shots.js`).

## Trabajos implementados
- `characters/michi-anatomy.js` (nuevo): kit de anatomía felina sin gradientes ni `Math.random`. Patas de dos huesos con IK (`legJoint`/`drawCatLeg`: muslo, corvejón, manopla con dedos, almohadillas rosas al levantar, garras opcionales), cola afilada con inercia (`tailPoints`/`drawCatTail`: raíz fija, onda que llega tarde a la punta, longitud constante, congelada en movimiento reducido), alas de hada (`drawFairyWing`) y boca de gato (`drawCatMouth`: nariz con brillo, labios ω, boca abierta con lengua y colmillos).
- F1 rediseñada de "Lince Lunar" a **Hada Felina**: flota con sombra en el suelo, cuatro alas translúcidas que aletean (más rápido al saltar/planear, abiertas al conjurar), antenas con orbes, orejas con penacho, corona de flores con el cuerno lunar, cuello de pétalos, cola-varita con estrella y estela de polvo de estrellas, patas traseras colgantes con almohadillas, piruetas al celebrar y en el gesto ocioso, círculo rúnico al conjurar, zarpazo con ráfaga al atacar. Las alas y el polvo usan la paleta del genoma de sueño (aleatoria por partida); el pelaje es canónico.
- F0: cola en media luna con inercia, patas traseras y brazos de dos huesos (almohadillas al dar el paso, garra al atacar), boca expresiva (abre al atacar/celebrar/daño, sonrisa feliz).
- F3 Dragón Astral (el gato oscuro): ahora tiene boca real (antes no tenía): ruge con colmillos y lengua al atacar, abre al conjurar y celebrar; patas digitígradas con garras movidas por el rig de marcha.
- F4: patas de dos huesos y boca expresiva.
- Hada Felina: tres luciérnagas-hada sembradas por el genoma orbitan el cuerpo (se agrupan en la zarpa al conjurar, se dispersan al atacar).
- F3 Dragón Astral (retrato del panel): los "bigotes" dorados de V461 eran cuerdas planas de 2 px que cruzaban la cara; ahora son barbillones afilados que nacen en las mejillas y caen hacia fuera, sin cruzar ojos ni boca. Eliminadas las cinco cintas de medusa del vientre que parecían patas-tentáculo; el linaje medusa queda en la aleta dorsal y en un penacho de tres frondas con bulbo luminoso en la punta de la cola.
- **Kilo · brazos**: en reposo las manos quedaban al ~73 % del alcance y el codo IK se doblaba en un gancho en "C" sobre el vestido; ahora cuelgan al ~95 % y algo separadas del cuerpo (mano delantera delante del vestido, trasera asomando detrás). En el retrato del panel (`kiloPerformance` "relic") la mano que rasguea flotaba en x=19 fuera del ukelele: ahora rasguea sobre la boca del ukelele con el codo hacia fuera, y la mano del mástil se adelanta. El ukelele a la espalda cuelga de una correa visible (`kiloUkeStrap`) en vez de flotar como un palo.
- Pizza no se toca en esta rama (lo lleva otro trabajo).
- Mensaje de evolución 0→1 y nombres en roster, previews y tests actualizados a "Hada Felina".
- Tests nuevos: `tests/michicornio-v462.test.js` (+ filamentos del Dragón Astral, luciérnagas sembradas) y `tests/kilo-arms-v462.test.js` (codo sin gancho en las 5 formas, brazos finitos en todos los estados, pose del panel con rasgueo sobre el ukelele, correa). El test de brazos falla con el código de V461.

---

# OHANA V461 · Michicornio: medusa de luna viva, sueño aleatorio y metamorfosis real en partida

Versión **V461** (`ohana-461`), rama local `michi-v461` sobre la PR #394 (V460). **No publicada**: requiere CI, quality y GitHub Pages verdes sobre el mismo commit de `main`. Diez personajes, cinco formas, diez salas canónicas; multijugador remoto en pausa.

## Trabajos implementados
- `characters/michi-jelly.js` (nuevo): genoma de sueño por partida (`michiGenome(seed)`), 5 paletas curadas (Luna de nácar, Aurora boreal, Coral del alba, Abismo estelar, Oro de eclipse), ritmo y longitud por tentáculo, motas y pecas bioluminiscentes repartidas sin amontonarse. Semilla 0 = diseño canónico (tests y auditorías).
- Pulso de nado real (contracción rápida 28 %, recuperación lenta), tentáculos con onda viajera y raíz fija, cintas afiladas con brillo interior y cuentas de luz, halo sin gradientes.
- F2 Medusa Onírica rehecha como medusa luna (Aurelia) con cara de gato: umbrela translúcida, subumbrela, 4 gónadas en herradura, canales radiales, borde festoneado con flecos, 7 tentáculos marginales y 2 brazos orales con volantes. Saltar contrae, caer abre la campana, correr arrastra los tentáculos, atacar los latiguea hacia delante, conjurar los abre, el daño tiñe la campana.
- F3 Dragón Astral: cola serpentina afilada enroscada detrás del cuerpo (antes un trazo grueso que se salía), aleta dorsal de gelatina, escamas, mechón de medusa en la punta y filamentos vivos.
- F4 Michicornio Eclipse: campana-eclipse translúcida tras la cabeza que sostiene los nueve tentáculos como falda, cada uno con su fase y longitud; se eliminan los gradientes por fotograma de F2/F4.
- F0/F1: rubor simétrico, marcas atigradas, pechera del lince y punta de cola con el color de sueño de la partida (anticipa la medusa).
- Evolución en partida: `systems/evo-cinema.js` ahora usa la cinemática propia de Michicornio (antes la partida mostraba la presentación genérica y la V460 solo se veía en el estudio). Cuatro actos: llamada de motas, carga del cuerno, capullo de gelatina + un único destello suave (nunca en movimiento reducido) con gotas y ondas, revelación con rebote elástico, rótulo y frase. Motivo aleatorio por partida: marea, capullo, constelación o aurora.
- `game.js`: semilla por partida (`?michiSeed=N` la fija, se conserva al reanudar, 0 en e2e), enviada en `ohana-evolve`; `characters/draw.js` la incluye en la clave de caché del retrato.

## Calidad
- Nuevo `tests/michicornio-v461.test.js` (7 pruebas): genoma determinista y paletas/motivos alcanzables en 400 semillas, pulso y raíz fija de tentáculos, 5 formas × 11 estados × 8 semillas sin gradientes, variación visible solo en las formas gelatinosas, movimiento reducido independiente del reloj, destello único y cableado del juego.
- Precache: `characters/michi-jelly.js` añadido y huellas regeneradas con `node tools/update-offline-revisions.mjs`.

# OHANA · Dino & Dragón

Rama local `dino-dragon-v2` (sin número de versión, sin publicar). Objetivo: que Dino y Dragón dejen de parecer el mismo personaje con otro color, crezcan juntos y tengan su propia cinemática e isla.

## Por qué se parecían
- Dos bípedos chibi con la misma cabeza redonda, los mismos ojos, la misma postura y la misma tinta; ambos bebés con cascarón.
- Acentos naranja/oro en los dos (placas, gorguera Rex, grietas de lava y aura del Coloso) y formas finales ambas amarillas.
- Alturas casi idénticas (57/74/89/106/124 frente a 59/75/89/107/126) y alas de Dragón diminutas y plegadas.
- Ninguna de sus cinemáticas propias se reproducía en el juego (la escena compartida las ignoraba) y las dos islas eran naranja/rojo.

## Trabajos implementados
- Tamaños: curva común `DINO_DRAGON_HEIGHT` 64/82/100/120/140 px y `heroHeightTarget()`; Dragón +8 % solo por la envergadura. Hitboxes intactas.
- Dino = TIERRA: paleta jade/teal/musgo/hueso sin naranja, Coloso jade con geodas turquesa; cuerpo más ancho y horizontal; idle con pisotón, anillo de polvo y piedrecitas.
- Dragón = CIELO + FUEGO: granate/carmesí con membranas ciruela/obsidiana, cuernos marfil y Celestial perla-oro; cuello en S con púas, cabeza en cuña, alas de murciélago alzadas que baten al correr, cola serpenteante, levitación en idle/ataque/victoria; el bebé lleva un mechón de brasa en vez de cascarón. Se arregla el trazo del contorno del ala.
- Cinemáticas propias de 4,5 s y cuatro actos, enrutadas en la partida real desde `drawEvolutionPresentation`: «Despertar fósil» (Dino) y «Ascenso» (Dragón). En movimiento reducido se muestra un único fotograma fijo, cacheado.
- Islas: Valle de los Gigantes pasa a ser un valle jade de día (mesetas con cascadas, manada de saurópodos, pterosaurios, acantilado fósil, cícadas, luciérnagas). Cordillera de las Brasas pasa a ser una noche volcánica (constelación del Dragón, luna eclipsada, volcán en erupción, agujas de obsidiana, wyverns y un río de lava). Gradientes cacheados, sin azar.

## Calidad
- `tests/dino-dragon-v2.test.js`: curva de tamaños, paletas disjuntas, siluetas, enrutado y determinismo de las cinemáticas, islas deterministas y sin gradientes por frame.
- Suite completa, release gate y pruebas de navegador (e2e, tamaños, dirección visual, pulido, presentación y matriz visual) en verde.

# OHANA V460 · Michicornio: cuerpo vivo, intro y metamorfosis

Versión **V460** (`ohana-460`), desarrollada en la [PR #394](https://github.com/GracianB/project-ohana/pull/394). El despliegue se acredita verificando CI, quality y GitHub Pages para el mismo commit de `main`. Diez personajes, cinco formas por héroe, diez salas canónicas y multijugador remoto pausado.

## Trabajos implementados
- Diez acciones con rig anatómico específico, patas realmente articuladas, cabeza reactiva, pupilas, parpadeo y orejas.
- Medusa: campana que pulsa, siete tentáculos cinéticos; dragón: continuación de filamentos; Eclipse: nueve tentáculos con movimiento individual.
- Intro familiar: iris lunar propio, brillo de cuerno, corona y seguimiento de las cinco reacciones.
- Evolución: cinemática en cuatro actos (escucha, carga, metamorfosis, revelación), pintado simultáneo de formas y cuerpo animado (fin del antiguo `reduceMotion:true` forzado).
- Storyboard independiente `previews/michicornio-cinema.html`, accesible con scrub, pausa y reproducción controlada.

## Calidad
- `tests/michicornio-v460.test.js`: cinemática, reacciones, rig físico, reducción del movimiento, cinco formas.
- `tests/browser/v460-michicornio-cinema.mjs`: cuatro transiciones con frames realmente distintos, cinco formas x diez gestos, móvil y ausencia de errores.
- El resto de suite y release gate siguen siendo obligatorios. El test visual no sustituye una partida completa ni la revisión manual del arte.

# OHANA · V459 · Michicornio anatomical motion, 10 × 10 actions

**Candidate cache**: `ohana-459`. 10 personajes, 5 formas, 10 salas. PR de desarrollo: no desplegada hasta fusionar y verificar Pages.

Michicornio: F1 deja de ser liebre y vuelve a una línea felina como Lince Lunar adulto. F2 Medusa Onírica conserva orejas gatunas y bigotes; F3 dragón astral hereda orejas y filamentos; F4 guardián Eclipse culmina en nueve tentáculos vítreos animados. Los 10 personajes comparten diez canales de acción diferenciados con perfiles propios, y Michicornio añade 10 gestos específicos de su anatomía. Movimiento reducido determinista.

**Pruebas nuevas**: `tests/ten-action-v459.test.js`, `tests/browser/v459-motion.mjs` y el laboratorio navegable `previews/animation-lab.html`.

# OHANA · V458: Michicornio (PR #392, no publicado)

**Caché candidata**: `ohana-458`. Mantiene 10 personajes, 5 formas por personaje y 10 salas canónicas. Rama aislada de `main`.

V01–V03: identidad visible y cinco formas, Medusa Onírica de cristal animado. V04–V07: Santuario de los Jardines Lunares, 14 plataformas conectivas, cinco familias de enemigos propias y Oráculo Medusaluna con tres niveles de combate. V08–V10: pruebas de regresión, accesibilidad, móvil y alcance físico de 100 reliquias pendientes de aceptación final. Multijugador remoto y servidores externos en pausa.

## ohana-457 · Recuperación de Michi, CI individual y pausa de servicios externos (21-10-2026)

- **10 personajes · 5 formas · 10 salas canónicas** conservados. Variantes individuales del Claro existentes en main, sin duplicar el mapa público.
- Michi: nueva dirección de formas 1-4 (conejo lunar, medusa espectral, dragón serpentino y guardián de nueve colas), manteniendo bebé y Moon Soul y sin alterar colisiones. Pendiente aceptación visual humana.
- Cuerno L: la regresión visual aísla un lanzamiento real de L de otro lanzamiento anterior, cuyo cooldown es legítimo; K→L se sigue comprobando de forma independiente. La corrección requiere green CI del commit final.
- Multijugador remoto en pausa por presupuesto de Netlify y servidor externo. No crear salas ni sondear API desde clientes públicos; tests locales WebRTC solo con opción manual en Actions.
- README sincronizado con estado real del código; matriz de cierre en `docs/V457-CIERRE-SOLO.md`; no se declaran completas las pruebas manuales de diez personajes sin ejecutarlas.
- Asset graph cache version `ohana-457`; hashes del Service Worker actualizados para entradas modificadas.
- Requisitos de lanzamiento: pruebas Node, navegador, regresión visual, release gate y Pages correctos sobre el mismo commit. **Hasta entonces, rama de preparación y no versión pública.**

## ohana-456 — Fases 6-10: Dino, Frita, Pizza, Yomi, Cuerno — 10 héroes completos

Se completan simultáneamente las Fases 6-10 en 100% Canvas vectorial — cero dependencias de imagen externa:
- **Dino (Fase 6)**: Sala *Garganta de Fósiles* (systems/dino-room.js), 4 sectores, 25 plataformas, mini boss *Coloso de Piedra* 480 HP/3 fases (systems/dino-boss.js), escenario procedural de cráter (worlds/dino-crater.js), trail con géiseres de lodo, puertas de ámbar, 8 fósiles y altar ancestral (systems/dino-trail.js).\r
- **Frita (Fase 7)**: Sala *Mercado Dorado* (systems/frita-room.js), mini boss *Rey Crujiente* 480 HP/3 fases (systems/frita-boss.js), escenario de mercado frito (worlds/frita-market.js), trail con manantiales de aceite, puertas de freidora y crujientes dorados (systems/frita-trail.js).\r
- **Pizza (Fase 8)**: Sala *Reino del Horno* (systems/pizza-room.js), mini boss *Chef Magmático* 480 HP/3 fases (systems/pizza-boss.js), escenario de hornos de queso fundido (worlds/pizza-ovens.js), trail con lanzadores de queso, puertas de horno y gemas estelares (systems/pizza-trail.js).\r
- **Yomi (Fase 9)**: Sala *Observatorio Astral* (systems/yomi-room.js), mini boss *Guía del Más Allá* 480 HP/3 fases (systems/yomi-boss.js), escenario de observatorio (worlds/yomi-observatory.js), trail con corrientes espirituales, barreras astrales y linternas del alma (systems/yomi-trail.js).\r
- **Cuerno (Fase 10)**: Sala *Bosque del Prisma* (systems/cuerno-room.js), mini boss *Bestia Prisma* 480 HP/3 fases (systems/cuerno-boss.js), escenario de bosque aurora (worlds/cuerno-forest.js), trail con toboganes de aurora, barreras prisma y fragmentos de cristal (systems/cuerno-trail.js).\r
- Precache del Service Worker actualizado con 20 nuevos módulos, hashes SHA-1 regenerados y versión ohana-456.\r

## ohana-455 · Dragón (Fase 5) · Cordillera de las Brasas y Guardián del Núcleo Ígneo

Se completa la Fase 5 (Dragón) dentro del Claro personal en 100% Canvas vectorial sin dependencias de mapas de bits externos:
- **Dragón (Fase 5)**: Sala dedicada *Cordillera de las Brasas* (`systems/dragon-room.js`), 4 sectores (Garganta de Obsidiana, Ríos de Magma y Geiseres, Caverna de las Brasas, Cúspide del Dragón Celestial), 25 plataformas, 10 enemigos, 14 orbes de fuego y 4 puntos de control.
- **Escenario procedural y efectos**: Caldera volcánica con torres de basalto, niebla de ceniza, ríos de lava y constelación del Dragón Celestial (`worlds/dragon-caldera.js`). Corrientes térmicas ascendentes, puertas de obsidiana destructibles, rescoldos flotantes y Altar del Dragón Celestial (`systems/dragon-trail.js`).
- **Mini boss temático**: *Guardián del Núcleo Ígneo* (480 HP, 3 fases tácticas: embestida ígnea, lluvia volcánica y sobrecarga solar, `systems/dragon-boss.js`).
- **Combos y colecciones**: Remate I (*Picado del cometa*) y Suprema P (*Vuelo volcánico*) en Canvas (`systems/hero-combos.js`). Colección de 100 brasas ancestrales con reliquia legendaria *DRAGÓN CELESTIAL* (`systems/hero-collections.js`).
- Precache del Service Worker, hashes SHA-1 regenerados y versión sincronizada a `ohana-455`.

## ohana-454 · Michi (Fase 4) y Chispín (Fase 3) · mundos personales y mini bosses

Se completa y cierra la Fase 4 (Michi) y Fase 3 (Chispín) dentro del Claro personal en 100% Canvas vectorial sin dependencias de mapas de bits externos:
- **Michi (Fase 4)**: Sala dedicada *Los Jardines de la Luna* (`systems/michi-room.js`), escenario procedural *Los Jardines de la Luna* con parallax cósmico, luna radiante y cuarzo (`worlds/michi-gardens.js`), 4 plataformas móviles sobre rieles de cristal, 3 almohadillas oníricas, 3 puertas de niebla astral, 8 esencias de luna, 3 campanas astrales y Altar de la Luna Soñadora (`systems/michi-trail.js`), mini boss *Espíritu Astral Felino* (480 HP, 3 fases tácticas: zarpazos de sombra, lluvia de orbes y eclipse total, `systems/michi-boss.js`), remate I (*Garra ascendente*) y ultimate P (*Cacería lunar*) en Canvas (`systems/hero-combos.js`), y colección de 100 sueños de Michi con reliquia *LUNA SOÑADORA* (`systems/hero-collections.js`).
- Precache del Service Worker, hashes SHA-1 regenerados y versión elevada a `ohana-454`.

## ohana-453 · Kilo y Stitcho · mundos personales + colecciones + offline

Se mantiene el capítulo de Kilo V452 y se añade la primera fase jugable del Archipiélago del Caos de Stitcho: cuatro sectores propios, raíles móviles, trampolines, trampas eléctricas, ocho fragmentos, tres antenas, mapa de personaje, enemigos temáticos y Núcleo Glitch de 480 PV con tres fases y cuatro ataques telegrafiados.

El sistema de colecciones personales define 100 objetos por héroe y una recompensa única al completarlos. Se conserva el álbum compartido de Hoku y se añade persistencia por personaje. Precache y hashes regenerados para seis módulos nuevos; HTML y Service Worker usan `ohana-453`.

**Estado:** implementado en PR #387; sin declarar publicado hasta que las pruebas unitarias, E2E de navegador, cooperativo, regresión visual y publicación sean verdes. El README público se ha renovado por separado en main. Los otros ocho mundos personales continúan planificados.

## ohana-452 · Fase 1 Kilo: isla y guardián

Integra main V451 conservando sus mejoras de campaña, mapa y cooperativo, junto con Kilo V1. Bahía del compás usa palmeras y cabaña detalladas, escenario de madera, faroles, flores y espuma de costa. Kilo interpreta entrada, hula, ukelele y bienvenida; Stitcho reacciona con su nave.

Tambor del Claro: 100×76, 360 PV, dos fases, introducción dentro del escenario, onda dirigida, carga y doble tambor. Avisos antes del ataque, recuperación de 75 fotogramas, pausa al dormir e interrupción con golpes fuertes. Su derrota se guarda inmediatamente con un identificador propio; premio de 600 puntos y 40 XP. Punto de control antes del encuentro. Se corrige además la invulnerabilidad de impacto de enemigos de campaña, que impedía continuar combos tras H.

## ohana-445 · Kilo V1 · cierre del personaje

Kilo queda fijado con H cercano, J a distancia, K vuelo/defensa/reflejo, L daño/curación por impacto, I remate ganado al acertar H → J → H y P área rítmica con barra. La secuencia exige tres acciones distintas, dura cuatro segundos y habilita I seis segundos; un mismo golpe multiblanco o nota rebotada solo cuenta una vez. I concede diez fotogramas de evasión, avanza y golpea a los enemigos que cruza, con fuerza creciente según forma. Recibir daño o cambiar de sala cancela la secuencia. I y P tienen poses propias de anticipación, golpe ascendente y palmas a compás. K protege solo al arrancar y ya no cura: la recuperación ofensiva pertenece a L.

Movimiento compartido: doble toque lateral en dieciséis fotogramas activa carrera (1,4×, tope 12), mientras se mantiene esa dirección. Soltar, invertir o bajar frena; vuelo conserva su control propio. Kilo mantiene salto único en formas 1–2, doble en formas 3–4 y triple en forma 5, además de planeo y vuelo K. HUD, ayuda, metadatos y escena de desbloqueo reflejan el kit definitivo.

Cierre: especificación aceptada en docs/KILO-V1.md e instrucción de mantenimiento en AGENTS.md. El diseño de Kilo queda cerrado; los siguientes personajes reutilizan las bases compartidas sin rediseñarlo. Referencia de versión: kilo-v1.0.0.

Validación V445: 1.289/1.289 pruebas unitarias; auditoría general de navegador PASS; secuencia real H-J-H, bloqueo/consumo de I, remate, carrera/detención y saltos 1/2/3 PASS; activación móvil y movimiento reducido PASS; cinco formas/cuatro evoluciones, vuelo y balsas, L/P/U, álbum/ukelele/pozos, diez salas e I/P de los diez héroes PASS. Capturas de escritorio/móvil revisadas; release gate PASS.

## ohana-444 · El compás se entiende jugando

P de Kilo muestra tres señales que convergen en la ventana real, confirma aciertos y fallos, y dibuja cada onda con el alcance que usa su daño. Los impactos solo producen estela cuando hacen daño. L conserva sus guardianes y curación por impacto, sustituyendo el gran disco frontal por una proyección musical sobre el suelo y estelas hacia las víctimas. El halo de invulnerabilidad queda contenido alrededor del cuerpo en vez de cruzar toda la pantalla. U conserva el compañero que atraviesa el escenario y golpea; las pruebas de dúos comprueban el combate.

Se elimina la capa cosmética antigua que duplicaba los círculos de L y confundía I/P con U. El aviso general de poder pasa a un título breve sin onda de pantalla completa. La ventana tardía válida del ritmo se resuelve antes del daño de ese mismo pulso.

Validación V444: 1.282/1.282 pruebas unitarias; pruebas reales de ritmo y L en escritorio/móvil y U activa sin fallos; vuelo y ambas balsas PASS; cinco formas, entrada, victoria y cuatro evoluciones PASS; release gate PASS. Capturas revisadas.

## ohana-443 · Hula libre y jardín Ohana

K de Kilo pasa de frenar la caída durante un segundo a vuelo dirigido de 4,5–6 segundos según forma. Permite subir, bajar, diagonales y suspensión sin pulsar controles; atraviesa repisas manteniendo el suelo sólido y las salidas. L acompaña durante 4–5 segundos, golpea una vez por enemigo y cura solo al causar daño real. Ambos efectos permanecen visibles durante su actividad.

El Claro sustituye árboles de óvalos y la casita geométrica por palmeras con frondas, nervaduras, troncos anillados y una casa sobre pilotes con porche, listones y tejado de palma. Dos ilustraciones de vegetación se dibujan una vez y se reutilizan. El pelo de Kilo cae por la espalda y gana longitud en cada forma; las evoluciones muestran un cambio de escala más marcado, una revelación ascendente, rayos suaves y el ataque desbloqueado. Se respeta movimiento reducido.

La corrección posterior sustituye la población de 32–37 por 10 enemigos en Claro y 6–14 en las demás salas, en grupos separados. Cada sala reserva un único enemigo especial; el Tambor del Claro ya tiene rig de patas, ojos y mazas sincronizado con el aviso y la descarga. Los demás especiales conservan sus rigs existentes para trabajarlos en su entrega. Los enemigos comunes reutilizan especies y reciben los estados reales de preparación/ataque en sus animaciones. Los encuentros de esta nueva distribución se reinician una vez al actualizar; evolución, secretos y álbumes se conservan.

Las dos plataformas del Claro usan balsas de madera sin sombra ni raíces variables: horizontal de seis segundos por ciclo y vertical de ocho. I y dash conservan su impulso durante el hula.

Validación V443: 1.278/1.278 pruebas unitarias; auditoría general de navegador PASS; vuelo real, suspensión, diagonales, descenso entre repisas, L prolongada y desplazamiento de ambas balsas PASS; álbum de 100, escena de 600 fotogramas, persistencia y recuperación en pozo PASS. Capturas de escritorio/móvil y guardián revisadas; cinco formas/cuatro evoluciones y recorrido de las diez salas PASS; release gate PASS.

## ohana-442 · Kilo: recuerdos, crecimiento y terreno interactivo

Continúa la entrega 1/10. Cada sala dispone de 100 fragmentos persistentes, con 30 en rutas altas. El álbum local muestra su cuadrícula propia sin borrar las diez historias anteriores. El progreso se conserva en partida y perfil al cambiar de sala o héroe. Completar el Claro revela el Ukelele del hogar en la bandera de entrada: todos pueden recogerlo; Kilo protagoniza una escena de diez segundos que detiene la simulación y toca una progresión de ukelele.

Kilo: pelo progresivamente más largo en las cinco formas; cuatro evoluciones con motivos, actuación y frases propios (canción, familia, guardiana y floración); profundidad del aro en K/L/P/U y área musical sobre el suelo. El Claro mantiene pocas repisas e incorpora dos pozos mortales de 100 unidades y tres repisas que se agrietan, ceden a los 45 fotogramas y regresan a los cuatro segundos. Cruces comprobados desde bebé con margen adicional del 20 % en la distancia.

Validación V442: 1274/1274 pruebas unitarias; auditoría general de navegador PASS; recorrido de diez salas, mapas y caídas PASS; captura de cinco formas y cuatro evoluciones de Kilo PASS; recogida de 100 fragmentos con Michi, premio universal, congelación exacta de 600 fotogramas, guardado entre héroes/salas, recuperación en pozo y salida al menú durante la escena PASS. Capturas de escritorio/móvil revisadas y release gate PASS.

Diez repartos de al menos 32 enemigos: criaturas existentes y añadidas, nombres de sala, ocho roles y cuatro variantes de ritmo/alcance, conservando los avisos de ataque y el límite del director. Los enemigos añadidos lejos de cámara y del jugador suspenden sus decisiones. Los objetos de las otras salas tienen datos y presentación base; su dirección artística específica se afinará en su entrega.

## ohana-441 · Entrega 1/10 en construcción: Kilo y su Claro

Nuevo trazado de 16 repisas estáticas y dos transportes (horizontal y vertical), ukelele interactivo con respuesta a J/K de Kilo, recompensa persistente y corriente musical exclusiva. Se evita reconstruir la antigua escalera genérica en el Claro. Paleta rosa/coral/crema del personaje, hibiscos y aro compuesto detrás/delante del cuerpo; el área de daño se proyecta sobre el suelo. Descarte bidimensional de terreno: captura de prueba con 7 plataformas dibujadas y 11 descartadas de 18.

Validación: 1269/1269 pruebas unitarias; auditoría general de navegador PASS (incluida repetición determinista tras reiniciar); transporte horizontal/vertical, canción, mapas, diez salas y escritorio/móvil PASS; release gate PASS. La auditoría del Claro se añade a CI.

El documento V1-DELIVERIES.md fija las diez entregas. Esta versión abre la primera: no declara completo el kit de Kilo ni la V1 oficial. Faltan revisión integral J/K/L/I/P/U, escenas y validación de duración/balance.

## ohana-440 · Escenario y movimiento de Michi

Retirado el rectángulo translúcido del efecto de entrada que aparecía en la captura. Corregidos los solapes entre plataformas del trazado base, desvíos y puente de regreso. Los salientes naturales sustituyen las barras verdes; se añaden relieves, vegetación y cascadas en coordenadas del mundo. El minimapa muestra el entorno cercano y queda por encima de los controles, con el suelo largo recortado por sectores descubiertos. Las flores de salto respetan bajar con ↓: ya no devuelven al jugador automáticamente a la repisa superior.

Michi: articulación independiente de patas, apoyo alterno al correr, recogida al saltar, compresión al aterrizar, cabeza/cola/orejas y amasado durante los 72 fotogramas de ronroneo. La I conserva una pose distinta a K. Se mantienen las cinco siluetas canónicas y las escenas de bienvenida.

Cooperativo: terreno, WebRTC y HTTP comparten los límites por sala; las posiciones a 6880 unidades ya no se rechazan ni se recortan a 2240. La conexión WebRTC completa sigue pendiente de validar en este entorno. Las tres brasas del rito del Dragón se anclan ahora a repisas reales de la Caldera ampliada; la secuencia física 1→2→3 pasa en Chromium.

Validación V440: 1265/1265 pruebas unitarias; auditoría general de navegador PASS; Michi (cinco formas × ocho poses), carrera/ronroneo reales, bajada con ↓ y rito del Dragón 1→2→3 PASS. Auditoría candidata de diez salas, atlas y escritorio/móvil PASS. Release gate PASS. Se añaden las auditorías de Michi y recorrido a CI.

Pendientes para la V1 oficial: duración real de 60–90 minutos, balance completo, cierre de cinemáticas/jefe y conexión WebRTC completa entre dos jugadores (la validación de posiciones HTTP/directas sí pasa).

## ohana-451 · Sincronización WebRTC fuera de orden (J/K/L)

Solucionada la carrera entre la instantánea ligera (frameNo más nuevo) y el evento fiable de ráfaga completa que llega después. Se permite fusionar únicamente la terna visual validada de Michi o Chispín si pertenece al mismo scope, la distancia es de 8 frames o menos y aún no se aceptó esa secuencia. No retrocede frameNo, combate, HP ni objetivos; rechaza paquetes caducados, repetidos o de ámbitos retirados. Node incluye pruebas de llegada inversa, ausencia de daño, expiración y anti-replay. La prueba de navegador continúa verificando los FX reales en ambos jugadores.

## ohana-450 · Ráfagas cosméticas no desaparecen con un frame más reciente

Los paquetes completos J/K/L de Michi y Chispín pueden llegar correctamente por WebRTC fiable y aun así ser reemplazados por la actualización latest siguiente antes del render. Ahora el receptor conserva sólo los componentes validados, del mismo scope y con vida residual positiva, durante los frames ordinarios siguientes. Las FX caducan naturalmente; no reviven, no contienen daño ni sobreviven a un cambio de sala o sesión. Tests Node simulan un frame completo seguido por un frame vacío, expiración y scopes nuevos.

## ohana-449 · Michi y Chispín: FX J/K/L fiables sin tráfico periódico adicional

Las ráfagas cosméticas de tres habilidades pueden ser sustituidas en el canal latest antes de la recepción, también con Michi. Se añade la segunda firma real yarn/purr/wisp al envío fiable de eventos únicamente cuando se envía un combo completo forzado. El canal normal a 5 Hz continúa ligero. Nueva prueba Node pierde el canal rápido, valida la llegada por el fiable, rechaza daño remoto y verifica que los combos parciales no activan el canal fiable; el navegador confirma las tres FX en el motor de origen y luego en el invitado.

## ohana-448 · Chispín J/K/L coherente en WebRTC

El test real de Chispín puede perder la única ráfaga simultánea si el canal latest sobrescribe el paquete antes de entregarlo. Al forzar un lanzamiento completo J/K/L, las tres FX validadas y cosméticas se envían también una vez por el canal fiable de eventos WebRTC; no se añade tráfico HTTP ni se duplican las actualizaciones periódicas. Test Node verifica la entrega fiable cuando falla la vía rápida, ausencia de daño remoto, y coste normal de FX parciales. El test navegador comprueba la presencia real de los tres efectos en origen y en el cliente remoto.

## ohana-447 · Ritual del Dragón en plataformas verdaderamente alcanzables

El E2E llegó más lejos al superar V85 y detectó que dos de tres brasas de Caldera ya no podían mantenerse encendidas: el terreno ampliado las dejaba flotando lejos del suelo. Se distribuyen por tres sectores a 2.000/3.440/5.390 unidades, sobre el suelo real, una terraza y un altar ascendente de dos peldaños. El test de navegador conserva la canalización de 30 fotogramas para cada brasa, toma las coordenadas oficiales y verifica [1,2,3]. Unidad valida el apoyo físico y el reparto por sectores. No fusionar hasta pasar CI y E2E completo.

## ohana-446 · Descenso voluntario sin rebote accidental

El paso intencional con ABAJO a través de plataformas finas tiene prioridad sobre las flores de salto y los mecanismos automáticos de bioma. El rebote sigue operativo en aterrizajes normales y no se dispara tarde al soltar la tecla. Tests de regresión de ambos sistemas; E2E V85 debe verificar que se alcanza el suelo inferior en escritorio y móvil. No fusionar la PR hasta validar quality y focused gameplay.

## ohana-445 · Auditoría E2E del descenso real

Se añade instrumentación limitada a E2E para diferenciar tecla DOWN recibida, plataforma de descenso seleccionada y posible recuperación indebida a la misma altura. El objetivo es reparar la colisión de plataformas sin relajar los tests. Es una fase de diagnóstico, no una versión oficial.

## ohana-444 · Evolución accesible sin animación residual

La auditoría completa de las 100 siluetas de personajes pasó. Corregida la escena de evolución en modo movimiento reducido: el encuadre final y la intensidad de los emblemas permanecen estáticos entre fotogramas. No altera la animación normal ni el combate. Sigue en PR de desarrollo.

## ohana-443 · Chispín original calibrado por medición Canvas

La medición de las cinco siluetas del Chispín redondo original produjo 50/72/99/117/129 px frente a los objetivos 55/70/85/102/120. Se calibra exclusivamente OPTICAL_SCALE por forma para conservar silueta, expresividad y hitboxes en vector y pintado; se retira el registro diagnóstico temporal. Continúan las pruebas CI de navegador antes de publicar.

## ohana-442 · Defensa táctica y avisos honestos

Los escuderos bloquean por delante (30 % del daño de H) pero quedan expuestos por la espalda. Tiradores y artilleros fijan la trayectoria en la preparación: la línea visible coincide con el disparo posterior; mover el héroe no cambia el vector a escondidas. U, secretos, campamento y mecanismos de V441 se mantienen. Requiere pasar quality y verificación de jugabilidad.

## ohana-441 · Mundo con mecanismos, U reactiva y desafíos tácticos

Corrección de navegación de luciérnaga por pulsación en el campamento y guardado persistente de secretos. Dos mecanismos por bioma con acciones distintas, castigos anunciados con nuevas combinaciones de especies, enemigos de retos con roles tácticos y ecos de pareja U que reaccionan a J/K/L/I/P con límite de frecuencia. No fusionar ni publicar hasta superar las validaciones de navegador, cooperativo y V1.

## ohana-440 · Pulido jugable y atlas del Mundo 1 (PR #384, borrador)

Diseño de sectores con menos plataformas repetidas, cartografía local del terreno, atlas ilustrado de diez biomas, acompañantes U animados que persiguen y se posicionan, patrones de disparo propios para artilleros y tiradores. Versión de desarrollo sin desplegar. La revisión de cooperativo, balance y sesiones completas sigue pendiente.

## ohana-439 · Candidata V1 en desarrollo

Salas de 7200 unidades, sectores, pozos alineados, puntos de control y guardado v3 compatible con v2. Minimapa local y atlas de islas; cinco islas de selección por parejas. I y P propios, P por daño efectivo, ocho roles de combate en los sectores nuevos. Se conserva el final del Mundo 1.

Validación: 1256 pruebas unitarias pasaron antes del último ajuste de persistencia de encuentros; pruebas dirigidas de puntos de control y director de enemigos: 14/14. Auditoría de combate en Chromium: diez héroes, U desde bebé, I/P y 160 fotogramas de evolución, sin errores. Auditoría candidata: cinco islas, escritorio/móvil, atlas, checkpoint y caída real Beach→Reef, sin errores. Release gate: PASS.

Pendiente: repetir batería completa tras los últimos ajustes; recorrido completo de 60–90 minutos, balance por héroe y revisión final de cinemáticas/jefe. El E2E general se detuvo en la prueba de batida de Dragón al usar una posición antigua que ahora coincide con una plataforma: se trasladó el punto de prueba a espacio libre, pendiente de repetir. Cooperativo Chromium: timeout abriendo el canal WebRTC; Firefox no está instalado en este entorno. No se ha validado el cooperativo completo. No etiquetar como V1 oficial hasta cerrar estos criterios.

## OHANA · Kilo, Stitcho y Chispín recuperado

Kilo cambia el giro por baile hula y ahora enlaza notas, pétalos, reflejos y curación. Stitcho separa sus habilidades: K es la bola 626 dirigida y rebotadora; L es un baile alienígena repetible de cuatro pulsos que cura, daña y aturde mientras permite moverse. Se animan su entrada, el baile y la evolución. El resto del reparto conserva entradas y gestos finales propios. Chispín vuelve a su diseño original redondo, con branquias y cola de muelle; «Trueno Gordo» recupera su cuarta forma. La criatura de trueno blanca y dorada queda separada como arte reservado para el jefe del Mundo 2.

## V432 · Serafín Aurora y Cuerno Eclipse (ohana-432)

Rediseñadas exclusivamente las formas 4 y 5 de Cuerno. La cuarta despliega seis velas de aurora unidas a hombros de loto; la quinta abre alas de media luna con nervaduras de constelación, corona creciente y un cuerno más largo. Ambas incorporan una melena envolvente y colas más largas. Las formas 1–3 y las estadísticas de combate permanecen iguales. Nombres sincronizados en selección, evolución y galería.

## V431 · Cuerno orgánico y Kirín Aurora (ohana-431)

Se elimina la construcción por piezas visibles: las cuatro patas se dibujan antes del torso, ocultando los extremos planos; el cuello, pecho, lomo y vientre comparten una sola silueta Bézier. Corvejones curvados en reposo y cañas afinadas. La tercera forma se reconstruye como Kirín Aurora: pelaje de jade, seis cintas fluidas nacidas de la nuca, dos serpentinas y corona de tres prismas. Es una transformación de silueta, no otro poni del mismo color. Se mantienen cuatro patas y los orígenes de ataques. Actualizados nombres en roster/cinemática/previsualización. Modo suave determinista, sin gradientes ni partículas nuevas.

## V430 · Cuerno: anatomía suave y alas de constelación (ohana-430)

Refinado del renderer compartido de las cinco formas: patas de silueta continua con articulación y cascos en lugar de tubos, alas con hombro y siete plumas afiladas, coberteras y nervaduras. Crines adultas más largas, cola de aurora barrida, mirada con reflejo inferior, cuerno con faceta nacarada y joya de pecho desde Potro Iris. Estelar y Negro llevan diadema; Negro conserva el pelaje oscuro y gana constelaciones en ala y lomo. El galope sigue la fase real del rig; el movimiento reducido congela también las patas. Se conservan origen del cuerno, estela, tamaños, cuatro patas, colisiones y kit de combate. La misma anatomía aparece en selección, partida, bienvenida y evolución.

## V429 · Chispa: santuario, actuación y progresión (ohana-429)

Vida 82/102/128/156/200 y velocidad 4,8/5,4/6,1/6,6/7,6. J progresa de 2 a 5 blancos y deja marcas durante 150 ticks; L prioriza y consume la marca con +20% de daño. K progresa de 145 a 240 px con evasión breve. Un santuario activo por jugador. Los cinco cuerpos respiran, flotan o corren con preparación y recuperación de golpes; modo suave estable y cuatro patas de Kirin conservadas.

Entrada espiritual en bienvenida e intro personal, sellos de trueno y conductores en el final, nuevo timbre sonoro de L. Chispa como compañero tiene ritual y tres golpes con aviso; la sorpresa canónica de Stitcho dura 360 ticks con encore y despedida, sin daño posterior al tramo de combate. Las réplicas siguen siendo visuales. Validación: 1215 tests Node, 345 escenas del compañero, intro y final reales, 100 tamaños, 200 poses y juego offline escritorio/móvil. Sin despliegue ni reactivación del multijugador.

## V428 · Chispa: de adorable a deidad del trueno (ohana-428)

Cinco anatomías blancas y doradas: semilla espiritual, familiar bípedo, kirin de cuatro patas, asceta levitante de cuatro brazos y deidad serpentina con colmillos. Cuarenta poses transparentes integradas en partida, retrato y evolución. Los rayos son angulosos blancos con borde cian; la L invoca un sello conductor en lugar de una nube sonriente. Colisiones y estadísticas conservadas.

## V426 · Chispa, cinco transformaciones y nube compañera (ohana-426)

Nuevo renderer de Chispa: bebé, mascota bípeda, Feral cuadrúpedo, Cúmulo pesado y guardián Tempestad. Cambian la anatomía, la marcha y el carácter de cada forma. Antenas, cola viva, ojos y gestos propios sustituyen al ajolote eléctrico anterior. La evolución cuenta una travesura con una chispa fugitiva y el nacimiento de una nube compañera. J conecta blancos con descargas limpias, K deja semillas de luz y L incorpora una nube expresiva con preparación y descarga sobre la posición previamente señalada. El aviso no hace daño y las réplicas visuales validan sus coordenadas.

## V425 · Evoluciones escenificadas y profundidad visual (ohana-425)

Cuarenta evoluciones con el mismo actor Canvas que la partida, tres actos, escala adaptable al ancho y alto, nombres reales, mensaje propio y cinco pasos visibles. Botón explícito para continuar, teclas deliberadas y restauración de foco; modo suave sin salto ni cámara temblorosa. Diez fondos con planos de paisaje y paralaje, paletas de profundidad y motivos de cada bioma; se retiran las superposiciones del personaje que invadían el escenario. Enemigos con estado anclado a su posición física, barras acotadas solo cuando aportan información, marca de élite y reducción de destellos. Las colisiones y los tiempos de daño se conservan.

## V424 · Bocadillos, siluetas y sorpresa prolongada (ohana-424)

La frase activa vuelve a ser un bocadillo anclado a su hablante y limitado al viewport. Vida y experiencia muestran sus cifras; la ficha indica la forma y el progreso sin duplicar salud. Auditoría de las 50 siluetas en ambos modos visuales, escala óptica uniforme sin cambiar colisiones y anatomía progresiva de Chispin con continuidad de color. Las U sorpresa duran seis segundos: tres golpes L originales, vuelta cómica por la pantalla, reverencia y despedida visual sin daño adicional. Pruebas de límites, duración, móviles y dibujo de todas las formas.

## V420 · Bienvenida dirigida y conversaciones legibles (ohana-420)

Once escenas: diez protagonistas y una coda con enemigos reales en un islote apartado. Cada héroe prepara su broma, la ejecuta con su rig original y recibe una respuesta de otro familiar. Las actuaciones se ralentizan para acompañar el guion y la cámara enfoca suavemente; los bocadillos fugaces se reservan al modo de inspección de fotogramas. Una sola frase principal, cuatro a seis segundos según longitud, tres intervenciones por escena y 1,2 segundos de descanso. Pausa real, anterior, siguiente, Escape, controles de teclado, movimiento suave y repetición desde el menú. El campamento se conserva como destino; no se altera la campaña ni su guardado.

## V410 · Campamento de la familia (ohana-410)

Diez mejoras: isla Canvas compartida; diez actores reales; luciérnaga navegable; selección por proximidad; selección directa accesible; cámara adaptable; presentación voluntaria de doce segundos con tres frases legibles; álbum de cinco formas; estadísticas y poderes del roster real; misterio U separado del héroe elegido y diseño móvil sin desbordamiento. El entrenamiento y los nuevos niveles quedan para sus rondas previstas. Los renderizadores ambientales antiguos no arrancan en modo campamento.

# OHANA V400 (ohana-400) · Claridad en combate y comodidad al jugar

- Pausa rediseñada con personaje actual, siguiente paso de la sala, forma, exploración y puntos. Controles de combate a la vista; desplazamiento en pantallas pequeñas.
- Música ajustable sin perder los efectos de sonido, con nivel guardado y transiciones suaves. El silencio general y la atenuación de las cinemáticas siguen funcionando.
- Movimiento suave guardado, compatible con la preferencia del sistema: menos sacudidas, daño flotante estable y cinemáticas con movimiento reducido.
- Los golpes numéricos cercanos dentro de seis ticks se agrupan sin prolongar su vida; las etiquetas evitan solaparse. Curaciones, KO y recompensas mantienen su identidad. Presupuesto de 96 intacto.
- Ayuda organizada por acciones y explicación de la U sorpresa. Se conservan los diez personajes, sus cinco formas, el nuevo Michi, la música y el final animado de V381/V382.
- Validación: pruebas de agrupación/vida/separación/volumen y auditoría Chromium del juego real en escritorio, móvil y horizontal, persistencia y reanudación.

## V382 · Compañeros U en acción (ohana-382)

Cada U invoca a uno de los otros nueve héroes al azar, evitando repetir al anterior. Una caja con «?» oculta su identidad durante la entrada y se abre para revelar al compañero; la elección manual desaparece del menú. La EXP pertenece a la pareja que realmente aparece. Los diez compañeros recorren el combate: entrada, saludo breve, tres intervenciones y salida hacia delante. La trayectoria nace del punto de invocación y no se arrastra con el jugador. Se conservan sus diez estilos, cinco formas, nueve parejas y tres rangos. Los cuatro dúos clásicos incorporan el mismo origen independiente y poses reales de carrera, salto o vuelo. Los impactos conservan daños y autoridad; los avisos de L siguen sus geometrías compartidas. El origen viaja como dos números finitos acotados, sin actores ni funciones ni hitsets, y las tramas antiguas siguen siendo compatibles.

## V381 · Michi y final animado (ohana-381)

El reencuentro permanece animado después de la cinemática; los controles se integran debajo de la familia, sin panel central ni título duplicado. Resize permanece activo hasta cerrar. Michi recibe cinco siluetas suaves, ojos expresivos, patas cortas con dedos y colas elevadas detrás de la cadera; nube flotante y alas solo en Eclipse. Michi, Chispín, Pizza y Yomi usan el arte real en sus evoluciones, conservando sus efectos narrativos. La tercera forma se distingue como nube blanca flotante y silueta amplia. Música original con motivos reconocibles, frases de 16 compases con respuestas y pausas, timbres suaves, percusión equilibrada y variación de capas. Pruebas de poses, 48 escenas de evolución, animación final, móvil y cierre.

## V380 · Dino: avisos precisos, accesibilidad justa y cooperativo fiel (ohana-380)

- Movimiento reducido cambia únicamente el aspecto: las cinco evoluciones generan exactamente el mismo número de fósiles (hasta ocho), con la misma cadencia y daños. Se atenúan sacudidas y partículas.
- Los marcadores de fósiles muestran el radio de explosión real, sobreviven a caídas de más de 48 fotogramas y se retiran al impactar su proyectil asociado. Las ondas del Coloso dibujan su área circular de daño sin eliminar el anillo decorativo de suelo. El invitado cooperativo recibe esas mismas circunferencias exactas en un paquete visual inerte.
- Los golpes de Dino transportan impulso horizontal, vertical y aturdimiento numéricos y limitados, conservando un solo árbitro de daño en el anfitrión y un máximo de 6 fotogramas de aturdimiento en jefes. Los demás héroes no reciben cambios de física.
- Se añaden pruebas Node para paridad normal/reducido, marcador prolongado, radios Canvas, serialización de impulsos, valores inválidos, límites de jefes, bloqueo de suplantación de héroe y autoría del daño. Requiere navegador, cooperativo, visual, migración offline y Release Gate verdes antes de fusión. No usar Netlify.

## V379 · Cuerno: prrrf, auroras y evoluciones coherentes (ohana-379)

K tiene preparación tímida, cola levantada, nube arcoíris desde la grupa, sonido sintetizado breve y estela curva de 3 segundos. J y melee nacen visualmente del cuerno. Las evoluciones usan el potrito lila actual, con transición gradual y cuatro relatos. U añade una aurora legible, respeta el compañero elegido y evita duplicarlo con el dúo común. Se conservan daños, cooldowns y hitboxes; pausa y muerte detienen el kit. Efectos acotados y movimiento reducido. Vista interactiva en previews/cuerno-finale.html.

Validación específica: 20 combinaciones de ataque/forma, 12 escenas de evolución, K real en cinco formas, U, limpieza al cambiar de sala, móvil y movimiento reducido.


## V378 · Dino anatomía conectada y efectos cooperativos auténticos (ohana-378)

- Las cinco formas tienen articulaciones dibujadas sobre la curva real de las piernas: rodilla centrada en Bézier, tobillo conectado a la pata y codos articulados. Los dedos conservan su apoyo original y las hitboxes no cambian.
- Respiración corporal diferenciada: costillas, cuello, vientre y cabeza se expanden/retraen suavemente sobre el rig existente, sin mover los pies; movimiento reducido la inmoviliza. Ningún cálculo requiere nuevas texturas ni gradientes por fotograma.
- Los compañeros Dino ven los avisos del Coloso y de los fósiles, piedras que caen, ondas de impacto y proyectiles verdes. Red P2P: solo siete tipos visuales permitidos, tamaño y coordenadas acotados, sin daño, objetivos, actores ni hitsets; protección de versión/sala, secuencia y reinicio de snapshots al atravesar portales. No cambia la autoridad del combate ni genera peticiones a Netlify.
- Tests: geometría de articulaciones y respiración × cinco formas, H/J/K/L/U, escenas de movimiento; validación de datos visuales, repetición, cambios de sala y Canvas reducido. Publicación condicionada a Node + Browser Chromium/Firefox, cooperativo, visual, offline y Release Gate.

## V377 · Dino: Coloso local y telegrafiado (ohana-377)

El golpe inicial de Dino conserva su potencia original y el Coloso de 260 ticks, pero deja de atacar instantáneamente a enemigos remotos. Durante 18 ticks aparece un círculo de 172+32×evolución unidades y únicamente los enemigos que intersectan ese círculo al resolver el aviso reciben el impacto. Los blancos alcanzados se incorporan al conjunto de prevención de dobles impactos del dúo U; el resto continúa disponible para las habilidades L prestadas. Muerte, cambio de sala y cambio de actor anulan el impacto preparado. Se mantienen las ondas sísmicas, el número y cadencia de fósiles, la armadura, el enfriamiento y la autoridad de daño original. Pruebas de círculo real, temporización, salida/entrada tardía, limpieza de estado y movimiento reducido. Publicación condicionada a CI, Browser/Firefox, cooperativo y Release Gate.

## V376 · Stitcho: telarañas y ralentización aisladas por sala (ohana-376)

Hotfix sobre la V375. Una transición de portal aceptada limpia las telarañas de la sala anterior y el temporizador de ralentización del jugador, sin cambiar la velocidad normal ni borrar trampas cuando el portal está bloqueado o no existe. Pruebas Node: colisión real, transición sin persistencia del debuff, ausencia de trampas y orden de aceptación. Se regenera el manifiesto de huellas Git y se actualiza la versión offline para impedir que el Service Worker reutilice módulos antiguos. Publicación sujeta a CI, matriz de navegadores, multijugador y Release Gate.

## V375 · Selector integrado con Cuerno y proporciones (ohana-375)

La cuadrícula conserva los diez héroes y las alturas calibradas de V374. Flechas por filas según las columnas reales, foco sincronizado, Inicio/Fin y controles externos que mantienen sus teclas. Marca visible de selección; en móvil, ficha y controles siguen a las cinco filas sin superponerse. Ambos módulos visuales entran en el precache con sus huellas actualizadas.

## V374 · Cuerno adorable y proporciones del elenco (ohana-374)

Cuerno parte del canvas lila aprobado: ojos violetas con parpadeo, orejas redondeadas, hocico suave, crin continua lavanda, plumas perladas y una forma nocturna más cálida. Expresiones de curiosidad, timidez y victoria conectadas al rig; movimiento reducido conserva una pose quieta. Vista interactiva en previews/cuerno-design.html.

Dino, Dragon, Yomi y Pizza usan alturas ópticas medidas por forma. Se elimina su segunda escala genérica de evolución: primera forma legible junto al resto y crecimiento progresivo hasta la última, compartido entre juego y selector. No se cambian hitboxes, movimiento ni habilidades. Nueva versión de caché para conservar la instalación activa durante la actualización.

## V373 · Cuerno integrado (ohana-373)

Cinco formas, cornada con aviso y estela, lanza astral, estampida, doble salto desde forma 3, emotes, dúo Kilo, curación de evolución, intro/muerte/victoria. Se conserva el circuito común de cooldown, flow y vínculo U. El sueño de U congela IA y movimiento sin omitir contacto, daño ni eliminación. Pools y ataques se limpian al cambiar de sala. Migración offline verificada contra los bytes del commit V372 c01fcc3.

F sigue siendo golpe (alias de H); sueño se activa con U, sin añadir una tecla incompatible. Publicación condicionada a Node, Browser, Visual, Release Gate y cooperativo.

## OHANA V372 · Rendimiento medido, bienvenida fantástica y final del dúo (ohana-372)

- Rendimiento (Chromium headless, perfil iPhone 13, U + J/K/L + G de los 10 personajes en forma 4, mediana de 2 pasadas): V370 13 FPS · V371 12 FPS · V372 38 FPS; CPU de requestAnimationFrame por fotograma 23,1 → 24,1 → 8,1 ms. La causa era la bienvenida invisible, que seguía pintando 10 rigs (~38 ms/fotograma) debajo de la partida cuando el juego arrancaba sin pulsar ENTRAR; ahora deja de pintar con `body.playing` o la pestaña oculta.
- Sin gradientes por fotograma: fondo de la bienvenida (cielo, sol, colinas, hierba) pintado una vez por tamaño en un lienzo aparte, viñeta cacheada; gradientes del final cacheados; viñeta de vida baja con 8 niveles cacheados. Etiquetas y bocadillos sin `shadowBlur`.
- Bienvenida (`systems/intro-fantasy.js`): 3 huecos de tiempo fijos por bucle; cada ejecución elige 3 maravillas distintas de 7 (lluvia de estrellas, portal, ballena voladora, Stitcho roba la cámara, farolillos, puente arcoíris, luna globo) y quién reacciona. El ritmo nunca depende del azar; `?welcomeSeed=N` la fija; con reduced-motion se muestra una sola maravilla quieta y sin movimiento de cámara. Sigue siendo saltable con ENTRAR / Enter / Espacio / Esc.
- Final (`systems/ending-duo.js`): el héroe y su compañero U (el elegido, `uPartner`) protagonizan el acto I con golpes de firma propios de cada personaje (10 motivos distintos), nombre del dúo y frase propia; comparten el centro del retrato final.
- Los 2 módulos nuevos entran en el precache; nueva línea base `tools/offline-baseline-v371.json` desde b58cf3a. Los tests de migración calculan el delta exacto contra esa base.

- Enemigos (arte): 18 bichos redibujados por los especialistas en `engine/foes/{kilo,stitcho,michi,chispin,dino}-foes.js` (el cucaracho vuelve a ser una cucaracha de verdad; la avispa se distingue de la abeja con `variant`). Poses de reposo, aviso, ataque, golpe y muerte, variantes por dureza y sin gradientes por fotograma.
- Enemigos (IA): `engine/foes/*-ai.js` enganchados en `game.js` (Kilo, Stitcho con telarañas, Michi, Chispín con la guardia del cangrejo ×0,35 en cuerpo a cuerpo, Dino con charcos, chispas y abducción del ovni que suelta al jugador si hay techo).
- Cinemáticas de evolución propias de los 10 personajes (`systems/evo-cine/*.js`, 4 s); la cinemática clásica queda para movimiento reducido y como respaldo ante errores.
- Selector: `systems/select-screen.js` añade barras de estadísticas y animaciones a las tarjetas; las barras flotan sobre la tarjeta seleccionada para no encoger el retrato.
- G en pausa: Chispín, Michi/Yomi y Dino/Dragón ya no encolan la G pulsada durante la pausa.

## OHANA V371 · Interacciones G y capas visuales J/K/L/U de los 10 personajes (ohana-371)

- Kilo y Kétchup, Stitcho y Cuerno, Chispín y Pizza, Michi y Yomi, Dragón y Dino: 3 interacciones propias por pareja y nuevas capas visuales en J/K/L/U, en los módulos `systems/kilo-frita-interactions.js`, `systems/stitcho-cuerno-play.js`, `systems/chispin-pizza-play.js`, `systems/michi-yomi-play.js` y `systems/dino-dragon-play.js`.
- Michi: U con 9 colas realistas en abanico desde la cadera, festones de pelo, punta oscura y látigo en S, sin gradientes.
- Dragón: carga del U ampliada a 0,4 s (24 frames), con carga, estallido y daño sincronizados; se cancela al morir o cambiar de sala.
- Tecla G de emote por personaje, ignorada mientras se escribe en campos de texto o chat y en pausa.
- Los 5 módulos nuevos entran en el precache offline; nueva línea base `tools/offline-baseline-v370.json`: 196/207 recursos reutilizados, 11 descargados.

## OHANA V370 · Arte y U mejorados de los 10 personajes (ohana-370)

- Arte revisado de las 5 formas y poses de Kilo, Stitcho, Chispín, Michi, Frita, Pizza, Yomi, Cuerno, Dragón y Dino, sin gradientes por frame.
- U con carga, impacto y rótulos legibles: Supernova Celeste (Dragón), Corazón de Coloso (Dino), Horno real (Pizza), Juicio del Umbral (Yomi) y nube de sueño con Zzz (Cuerno).
- Nuevos módulos `systems/dragon-supreme.js` y `systems/dino-quake-u.js` en el precache offline; nueva línea base `tools/offline-baseline-v369.json`: 182/202 recursos reutilizados, 20 descargados.

## OHANA V369 · Primera actualización incremental comprobada (ohana-369)

- Comparación de datos reales desde la edición V368 publicada: 200 recursos con SHA de Git y tamaño verificable, 199 mantienen contenido idéntico. Solo `index.html` cambia de `ohana-368` a `ohana-369`.
- Modelo exacto sobre los bytes del repositorio: **6.433.149 bytes (6,14 MiB)** reutilizables, 17.817 bytes de la nueva portada y 99,5% de recursos iguales. Estos son bytes de origen sin comprimir, no métricas de red sobre conexión real.
- `tools/offline-baseline-v368.json` retiene el inventario anterior para pruebas reproducibles; `tools/offline-upgrade-report.mjs` valida la huella actual de cada archivo, calcula el diferencial y emite `test-results/performance/v369-offline-upgrade.json`.
- La nueva versión del Service Worker almacena únicamente en CacheStorage local `/.ohana-install-stats.json` (reutilizados, descargados y total). Sin analítica, identificadores ni servicios nuevos.
- Pruebas Node instalan un V368 simulado con los 199 archivos reales conservados, prueban una sola petición de nueva portada, comparan bytes de `game.js`, validan el contador de instalación y confirman que una petición fallida no sustituye la versión anterior.
- Nuevo test Chromium con Service Worker y CacheStorage auténticos: instancia un entorno V368 con contenidos reales, comprueba solicitudes HTTP de actualización, verifica manifestación de `199 reutilizados + 1 descargado` y que el juego se abre offline después de activar V369.
- Se preserva la limitación de seis conexiones, las 200 entradas offline, todas las cinemáticas, diez héroes, matriz cooperativa completa y GitHub Pages sin servicios de pago.

## OHANA V368 · Precaché incremental y seis descargas simultáneas (ohana-368)

- La instalación PWA conserva el catálogo completo de 200 recursos estáticos y módulos del juego, más la ruta `./`, incluyendo las cinemáticas diferidas de V367, personajes, CSS y sprites para jugar sin conexión.
- El instalador deja de lanzar ~200 peticiones simultáneas mediante `cache.addAll`. Ahora prioriza el arranque visible y utiliza como máximo 6 descargas simultáneas, sin competir agresivamente con la primera pantalla.
- Se descarga `index.html` solo una vez y se reutiliza la misma respuesta para `./`. La diferencia es pequeña pero real desde la primera instalación.
- Nueva tabla de huellas Git SHA-1 de contenido, verificada recurso a recurso por Release Gate contra los bytes del repositorio. Las próximas versiones podrán copiar desde la caché anterior los assets con huella idéntica y no tendrán que descargarlos de nuevo. V368, que migra desde V367 sin metadatos, tiene que descargar los recursos la primera vez.
- Una versión nueva solo toma el control después de preparar todos sus recursos y escribir correctamente el manifiesto, conservando la versión anterior si la instalación falla o se interrumpe. La activación elimina entonces cachés antiguas.
- `tools/update-offline-revisions.mjs` permite regenerar determinísticamente las huellas al actualizar archivos y versión. Test Node simula primera instalación, descargas concurrentes, instalación con fallo, reutilización verificada y continuidad offline.
- Sin servicios de pago: GitHub Pages, sin volver a llamar a Netlify o TURN desde el juego público.

## OHANA V367 · Arranque ligero y cinemáticas por demanda (ohana-367)

- El arranque pasa de diez entradas JavaScript a seis: se mantienen motor, portada, escenas de mundo, director visual y tutorial, y se añade un despachador de cinemáticas.
- La bienvenida deja de ejecutar todo el módulo de evolución: funciones Canvas compartidas trasladadas a `systems/cinema-kit.js`, reutilizadas y reexportadas por `systems/evo-cinema.js` para preservar API pública y cinematografía completa.
- Victoria, evolución y supremas se cargan únicamente cuando llegan sus eventos `ohana-win`, `ohana-evolve` y `ohana-supreme`. Los eventos iniciales se conservan durante la importación y se invoca el render original, sin sustituirlo por una versión abreviada.
- Se dejan de cargar `title-fx.js` y `atrium-interact.js` en el selector `family-grid`, donde sus propias protecciones ya impedían ejecutarlos.
- El Service Worker sigue precargando absolutamente todos los módulos originales y nuevos para primera instalación y partida offline. El cambio reduce código ejecutado en primera página, no promete reducir el total de bytes descargados por el precache de instalación.
- Tests Node verifican seis scripts iniciales, reexportaciones, compatibilidad de caché y rutas de eventos. Nuevo test Chromium verifica que los módulos raros no se importan en arranque y que cada evento abre su propia escena original.
- Se conserva la matriz completa cooperativa Chromium/Firefox, regresión visual y Release Gate. GitHub Pages es la única publicación; no se reactivan Netlify ni TURN.

## OHANA V366 · Calidad adaptable, recuperación y medición real (ohana-366)

- Perfiles de inicio: los móviles con indicios explícitos de hardware muy limitado (2 GB RAM o menos, o dos núcleos o menos) arrancan con Canvas DPR 1; pantallas pequeñas modernas conservan nitidez normal.
- Presión sostenida: se mantiene el degradado gráfico anterior, sin afectar a físicas, entrada de teclado/táctil, sonido o sincronización.
- Recuperación: tras un mínimo de 12 segundos y 240 fotogramas fluidos, la resolución gráfica puede restaurarse automáticamente; pausa, cambio de pestaña y tirones interrumpen la recuperación.
- Observabilidad local optativa: añadir `?perf=1` a la URL muestra FPS y tiempo de render p95, ventana de 120 fotogramas y DPR; no envía ningún dato fuera del navegador ni activa timers de diagnóstico en visitas ordinarias.
- Pruebas Node para perfiles, aislamiento de CPU móvil y escritorio, ventana de recuperación, percentiles y límite de memoria.
- Nueva batería Chromium real escritorio + móvil emulado: captura FPS, p95 frame/render, DPR, y registra `test-results/performance/v366-chromium.json` como artefacto de GitHub Actions. Son medidas de CI, no sustituyen una prueba en móvil físico.
- GitHub Pages sigue siendo el único despliegue. Netlify y TURN de pago permanecen sin uso, y el cooperativo público sin servicio de salas continúa en pausa.

## OHANA V365 · Rendimiento de Canvas en partida (ohana-365)

- Renderizado world: sky, gradación cromática, viñeta de profundidad y sombra del HUD reutilizan CanvasGradient cuando el contexto, dimensiones, sala y paleta son idénticos. Brillos y movimiento de horizonte siguen siendo dinámicos.
- Atmósfera: viñeta de cada sala y halo solar tienen caché de recurso 2D; mapa de afinidad de 10 salas se comparte en vez de reconstruir objetos en cada fotograma.
- Living World: aura vinculada al personaje se reutiliza sin detener el pulso de luminosidad.
- Caché de gradientes aislada por Canvas con WeakMap, límite de 32 elementos por contexto y expulsión del más antiguo para no acumular memoria.
- Motor game.js: calcula viewport y frescura de combate cooperativo una vez por render en lugar de repetir en todos los enemigos y proyectiles, sin tocar daño ni simulación.
- CombatFX: elimina el filtrado que generaba arrays cada tick; compacción estable in situ con vidas y límite de 40 impactos intactos.
- Tests Node v365: identidad de recursos, aislamiento entre Canvas, invalidación tras resize, límite de caché, dibujo del mundo original en fotogramas consecutivos y continuidad de efectos.
- No se ha reactivado Netlify ni TURN. Se conserva el bloqueo del cooperativo público (sin servidor de salas) y se publica únicamente por GitHub Pages si CI integral aprueba.

## OHANA V364 · GitHub Pages, caché rápida y funcionamiento sin créditos (ohana-364)

- Versión de sw.js e index.html sincronizada; precache completo de módulos preservado para juego sin conexión.
- Segunda visita con caché caliente: los módulos estáticos salen de la caché actual sin repetir decenas de peticiones de red; faltas offline devuelven 503 de texto, no HTML como JS.
- Portada: botón cooperativo deshabilitado claramente mientras no haya servidor de salas/señalización WebRTC ni TURN de pago. Juego individual permanece disponible en GitHub Pages. No se despliega ni invoca Netlify desde la portada.
- Menú Canvas: el gradiente de cada retrato se crea al cambiar aura/tamaño en vez de en cada dibujo, y se reutiliza el contexto 2D.
- Game loop: en menús/pausa/pestaña oculta no se despierta 60 veces por segundo; durante gameplay mantiene requestAnimationFrame y el reloj determinista original.
- Seis pruebas nuevas en tests/v364-static-performance.test.js de SW real, red en caché caliente, errores offline, backend externo, enlace desactivado y preservación de simulación.
- La intervención evita tocar habilidades, físicas, daño, colisiones, guardado y WebRTC; publicación condicionada a Node, Browser, Visual, cooperativo Chromium/Firefox y Release Gate.

## OHANA V363 · Michi, diez personajes y cierre de segunda ronda (ohana-363)

- Décima intervención profunda individual de diez: Michi ocupa el último slot, pero ya no permanece casi quieto el resto de un ciclo de 14 segundos. Conserva los cinco beats originales de actuar como director (inspect, sideeye, groom, flick, purr) y cinco encuentros con la familia: Kilo (.62–1.4 s), Chispín (1.73–2.55 s), persecución Frita/Pizza (5.64–6.42 s), farol de Yomi (8.06–8.93 s) y pisotón Dino (11.83–12.72 s).
- `characters/art/cat.js` sigue siendo la única anatomía: cuerpo redondo F0, gato real F1, nube flotante F2, figura lunar F3 y Eclipse F4 con alas emplumadas únicas. Nunca se generan patas de gato debajo de la nube ni alas en F0–F3.
- `michiWelcomeRig`: respiración real de vientre F0 vs torso F4, escala del cuerpo de la cadera al apoyo, cuello, mirada y orejas, cola unida, apoyos y mano del acicalado. Cada pose mantiene extremidades originales; se añaden apenas cinco señales analíticas de interacciones, no sprites nuevos ni poderes.
- El movimiento de cuerpo utiliza el mismo Canvas del personaje y sus transformaciones originales. El sello de dibujo incorpora respiración y los cinco encuentros para evitar fotogramas congelados. Se conserva todo combate, daño, hilo/yarn, U, red y U cooperativa.
- `prefers-reduced-motion` inmóvil y estados no-idle intactos. Seis pruebas Node de anatomía F0–F4, cinco encuentros, cadera/patas/alas, modo reducido, continuidad de reloj y preservación del reparto.
- Browser E2E escritorio/móvil, cinco capturas de Michi durante otros actos y lámina de diez imágenes de F0–F4 con dos fases respiratorias. Actualizadas versión HTML/SW `ohana-363` y documentación.
- V363 depende de V362 Chispín: no fusionar la rama hasta que Node, Browser, Visual, Release Gate y los dos cooperativos estén verdes, y Chispín se integre primero. No desplegar Netlify.

---

## OHANA V362 · Chispín, branquias, orejas y cola de muelle auténticas (ohana-362)

- Novena intervención de la segunda ronda individual, tras la V361 Stitcho ya publicada. Mantiene las cinco actuaciones de los primeros 3.30 segundos y ahora interpreta corporalmente el resto del ciclo de 14 s.
- Cuatro encuentros nuevos con la familia: estornudo de Dragón (3.43–4.15), persecución de Frita/Pizza (5.32–6.22), farol de Yomi (8.08–8.96) y pisotón de Dino (11.80–12.74). Son reacciones expresivas de cuerpo, no poderes, relámpagos que hagan daño ni proyectiles nuevos.
- El rig original de `characters/art/pikachu.js` se anima de manera unificada y sin sustituir el sprite: expansión física del tórax más visible en F0 que F4, rotación de cabeza, orejas en la misma raíz craneal, branquias, axilas, brazos, pies y cola de muelle con punta de batería auténtica. Las cinco formas mantienen rasgos y proporciones propios; la cresta, nubes de F3 y corona/aurora de F4 no aparecen en formas incorrectas.
- `chispinWelcomeRig` devuelve controles acotados y finitos durante los catorce segundos. `opts` dibuja el cuerpo con esos datos y su escala está alrededor de la base de apoyos del Canvas, por lo que cola, orejas, brazos y patas comparten geometría. Sin cambiar colisiones ni hitboxes.
- El modo reducido permanece inmóvil; las habilidades J/K/L/U, cooperación, física, red, guardado y otras nueve actuaciones quedan fuera de estos nuevos datos de intro.
- Seis nuevas suites Node de respiración, eventos aislados, partes conectadas, 5 formas, accesibilidad y cache. E2E escritorio/móvil, cuatro capturas nuevas del elenco y auditoría real de píxeles de F0–F4 en dos tiempos de respiración. HTML y SW alineados a `ohana-362`.
- No fusionar sin Node, Browser, Visual, cooperativo Chromium/Firefox, Release Gate y Pages verdes. Sin Netlify.

---

## OHANA V361 · Stitcho: huevo vivo, antenas y garras durante 14 segundos (ohana-361)

- Octava revisión individual profunda de los diez miembros. Stitcho conserva los cinco beats originales (observa, provoca, se enrolla, se asusta y presume) de los primeros 3.13 s; su anatomía continúa interpretando el resto del ciclo de 14 s.
- Nuevas respuestas de cuerpo y mirada: estornudo de Dragón (3.42–4.13 s), carrera de Frita/Pizza (5.35–6.2 s), farol de Yomi (8.05–8.96 s) y pisotón de Dino (11.81–12.72 s). Sin plasma, cast, daño ni ninguna habilidad cooperativa nueva.
- **Cinco formas auténticas, no sprites genéricos.** F0 es un huevo azul con patas y manitas cortas y antenas; F1 es el alien con garras; F2 integra púas y carrera cuadrúpeda; F3 tiene visor, armadura y propulsor real; F4 conserva estrellas, corona y dos anillos orbitales por detrás y delante. No se crean miembros ni efectos de otras evoluciones.
- En el arte original `characters/art/stitch.js`, `stitchoWelcomeRig` calcula respiración distinta por forma, apoyada en la cadera verdadera mediante `upper()`; cabeza, orejas, dos antenas con bases y brazos se desplazan en ese mismo Canvas conectado. Las piernas conservan su apoyo separado del pecho. `faceFor` cambia ojos, boca, antenas y orejas según cada gag.
- Movimiento reducido inmóvil. Estados de run, salto, daño, wall, roll, caos, victoria y J/K/L/U mantienen comportamiento canónico; el arte de intro solo actúa en `idle`.
- Seis suites Node específicas, Browser E2E móvil/escritorio, cuatro capturas de la familia completa, fingerprint actualizado y `ohana-361` en HTML y service worker. No cambia hitbox, física, multiplayer, daño, U, guardado ni red.
- V361 está desarrollada en rama sobre V360 y permanece no fusionada hasta confirmar CI Node, E2E, Visual, cooperativo Chromium/Firefox, Release Gate y Pages. No desplegar Netlify.

---

## OHANA V360 · Kilo completa el ciclo musical con manos, ukelele y cuerpo conectados (ohana-360)

- Séptima intervención anatómica individual de la segunda ronda de 10 héroes. Kilo ya protagonizaba cinco beats (escuchar, tocar, florecer, sorprenderse, finalizar) en los primeros 2.16 segundos. Ahora continúa vivo **los catorce segundos**: escucha el estornudo de Dragón (3.35–4.10 s), anima la persecución de Frita/Pizza (5.23–6.18 s), reacciona al farol de Yomi (8.03–8.94 s) y responde al pisotón de Dino (11.78–12.69 s).
- Las cuatro escenas extra no invocan ataque ni U: la cadera del dibujo original sigue conectada al pecho que respira, y las manos articuladas `ik()` siguen unidas a los hombros y al ukelele real. El pelo, la falda, los apoyos, la expresión y las alas de F4 se mueven con amplitudes distintas según evolución.
- **Cinco formas intactas:** F0 tiene respiración redonda, chupete y pequeño instrumento, con gateo propio al correr; F1/F2 cantan con su ukelele real; F3 conserva bastón, vestido y capa, sin introducir un instrumento extra durante escenas nuevas; F4 conserva el ukelele y las alas ancladas a los hombros, que reaccionan a la familia.
- Implementado en `characters/art/lilo.js` (fuente de verdad de `characters/art/kilo.js`), `systems/intro-kilo-stage.js`, `systems/intro.js` y el fingerprint del Canvas de `characters/draw.js`. No sprites de pegatina ni FX que suplanten anatomía.
- Siete nuevas suites Node: reloj puro, cuatro reacciones separadas, expansión torácica en F0–F4, IK/uke/staff/alas, accesibilidad, pintura caché, preservación de los otros nueve. Browser E2E y cuatro nuevos fotogramas dirigidos dentro de la composición completa, además de todos los fotogramas anteriores.
- `prefers-reduced-motion` impide estas animaciones; estados de juego, combate, J/K/L/U, físicas, hitboxes, multijugador, evolución y guardado siguen intactos. HTML y service worker sincronizados a `ohana-360`.
- No fusionar sin Node, Browser, Visual, Chromium/Firefox Coop, Release Gate y Pages verdes. No desplegar Netlify.

---

## OHANA V359 · Cuerno y las cinco anatomías verdaderas, vivas durante 14 segundos (ohana-359)

- Sexta revisión individual de la segunda ronda, apilada sobre Yomi V358. Tres reacciones nuevas mientras la atención está en el resto de la familia: escucha a Kilo (0.73–1.47 s), se sobresalta con el estornudo de Dragón (3.34–4.13 s) y observa el farol de Yomi (8.04–8.90 s).
- **Cuerno no es un caballo pequeño en todas las evoluciones.** F0 continúa siendo un cuerno animado sin extremidades; F1 una cara esférica flotante, también sin patas; F2 un potro con cuatro patas articuladas y sin alas; F3/F4 tienen cuatro cascos, columna, crin, raíz de cola y alas de verdad. No existe código que cree cascos o alas en las dos formas más pequeñas.
- En `characters/art/cuerno.js`, el antiguo `cuernoWelcomeAnatomy` controla ahora la respiración y la dilatación de su cuerpo original en las cinco funciones de render independientes. Las deformaciones se anclan en el mismo origen que cada figura y no crean hitboxes ni miembros nuevos.
- El director `systems/intro-cuerno-stage.js` mantiene intactas sus cinco escenas y las especializaciones de música, susto y fantasía. Las reacciones nuevas solo se aplican al doble artístico `idle`; J/K/L/U, sueño, U cooperativa y guardado no se alteran.
- Modo reducido inmóvil; todos los valores geométricos acotados y finitos, ciclo puro de 14 s. Seis tests Node (silueta por evolución, 3 reacciones, anatomía real, estados no-idle, fingerprint, otras nueve familias); E2E móvil/escritorio, tres fotogramas nuevos y caché `ohana-359`.
- No fusionar hasta quality Node, Browser, visual, coop Chromium/Firefox, Release Gate, Pages y V358 fusionada. No usar Netlify.

---

## OHANA V358 · Yomi respira con sus costillas de farol y mangas reales (ohana-358)

- Quinta revisión anatómica individual de la segunda ronda. Yomi mantiene su intro de cinco actos con teatro de sombras, pero deja de ser un farol casi inmóvil mientras actúan los demás: respiración de papel y reacciones a la música de Kilo (.65–1.42 s), la chispa de Chispín (1.78–2.52 s) y el pisotón de Dino (11.72–12.59 s).
- `yomiWelcomeAnatomy` actúa sobre el dibujo original `characters/art/yomi.js`: proporción horizontal/vertical de costillas del farol, levitación, balanceo de cinta, giro del cuerpo, mangas articuladas en sus raíces, rostro y llama interior. Los cinco cuerpos se conservan distintos: F0 semilla, F1 caminante, F2 guardián alado, F3 caballero y F4 luna creciente doble.
- La geometría continúa unida en el mismo Canvas; la luz de escenario sigue limitada a su posición, sin recortar la silueta ni esconder a Yomi. Ningún hechizo, daño, U, hitbox ni teletransporte nuevo.
- Movimiento reducido estático y estados no-idle intactos, incluido J/K/L/U. Tres reacciones puras y deterministas dentro del ciclo de 14 s sin timers, red ni azar.
- Seis pruebas Node: 5 formas, respiración continua, bounds, mangas y corazón del farol, condiciones reducidas, caché, ciclo 14 s, integridad de todo el reparto. Browser E2E escritorio/móvil y tres capturas nuevas. HTML y service worker `ohana-358`.
- PR apilada sobre Pizza V357, luego cambiar base a `main` sin duplicaciones. No fusionar sin Node, navegador, visual, multijugador Chromium/Firefox, Release Gate y Pages. No desplegar Netlify.

---

## OHANA V357 · Pizza: masa viva, corteza y queso unidos durante catorce segundos (ohana-357)

- Cuarta revisión individual de la segunda ronda. Mantiene intactos los cinco actos originales de su persecución con Frita y los diez personajes de la intro; también mira el ukelele de Kilo (0.59–1.39 s), el chispazo cercano de Chispín (2.12–2.91 s) y el pisotón de Dino (11.83–12.64 s).
- `pizzaWelcomeAnatomy` se integra en el **dibujo original** `characters/art/pizza.js`, no como capa gráfica superpuesta. Deforma masa y corteza bajo un único `ctx.scale(P.sx,P.sy)`, compartido por toppings, queso anclado, hombros, brazos, zapatos y cara, con elasticidad distinta por evolución F0–F4.
- Coreografía temporal pura con microrespiración perceptible fuera del chase; orienta rostro, desplazamiento y extremidades sin activar ataque/horno, habilidades, daño, suelo o red. El modo de movimiento reducido neutraliza el rig de intro.
- Seis nuevas pruebas Node de anatomía de cinco formas, continuidad, anclajes reales, modo reducido y fingerprint. Browser E2E desktop/mobile y tres capturas nuevas, además de todas las anteriores. Versión `ohana-357` cacheada.
- PR apilada sobre V356, pendiente cierre en orden de V354–V356 y pruebas Node, visual, cooperativo Chromium/Firefox y Release Gate. Netlify no se despliega.

---

## OHANA V356 · Frita: chef vivo, columna flexible y útiles unidos (ohana-356)

- Tercera intervención de la ronda profunda individual, después de Dragón V354 y Dino V355. Cinco actos originales de Frita conservados, pero la patata ya no queda sin actuación fuera del chase de 4 a 7 segundos.
- Nueva complicidad temporal con Kilo (música, 0.6–1.3 s), susto ante Dragón (fuego 3.35–4.08 s) y ternura al ver a Yomi (8.02–8.88 s). Reacciones físicas, no habilidades nuevas.
- `fritaWelcomeAnatomy` modifica la `spine()` original por evolución, añadiendo inclinación, flexión, base de cadera, brazo delantero/trasero, dos zapatos, mirada y capa con amplitudes distintas en F0–F4.
- Los elementos de cocina siguen saliendo de `handF` calculada por el brazo unido al cuerpo: salero en manos infantiles, tenedor en formas maduras y botella en la persecución original. Nada de props flotando o inventar trajes/evoluciones.
- La animación solo se activa en el dummy de intro al estar `idle`, no en U, colisiones, combate, física, red ni guardado. Movimiento reducido inmóvil. Reloj analítico de 14 s.
- Seis pruebas Node nuevas de continuidad, anclajes, expresiones, evoluciones, accesibilidad, actor de intro y cache; pruebas E2E escritorio/móvil y tres capturas dirigidas adicionales. Versión `ohana-356` sincronizada en HTML y precaché.
- PR apilada sobre V355 hasta que V354 y V355 superen CI y se fusionen. Bloqueo: Node, Browser E2E, regresión visual, cooperativo Chromium/Firefox, Release Gate y publicación Pages; sin Netlify.

---

## OHANA V355 · Dino con cuello, pecho y peso conectados todo el ciclo (ohana-355)

- Segunda intervención de la ronda profunda por personaje. Dino deja de limitar su actuación visible al gag final de pisotón. Sin reescribir los cinco beats originales, ahora responde a la melodía de Kilo (0.5–1.3 s), al estornudo de Dragón (3.3–4.1 s) y a la persecución de Frita/Pizza (5.4–6.3 s). Vuelve a su pisotón original hacia los 11–13 s.
- `dinoWelcomeAnatomy` calcula por evolución respiración y contracción de pecho y reacción de cadera/cuello/cabeza/brazos/cola. Se usa el rig original `characters/art/dino.js` y el cuello se dibuja con `dinoNeckBridgePoints(P,headX,headY)` **después** de calcular la cabeza: evita abrir una costura entre cuello y cuerpo. El escalado de la mitad superior se ancla a la cadera y no multiplica ni desplaza los pies apoyados.
- F0 huevo-cáscara mantiene su vientre redondo y patas cortas; F4 Coloso se mueve con mayor peso y dilatación torácica menor. El rodar, el hipo, los fósiles, la U y la física no se modifican. En los estados de combate, daño o vuelo la señal extra está inactiva.
- Modo reducido estable, reloj puro reproducible, datos de reacción en E2E, fingerprint para no congelar fotogramas, cinco formas comprobadas, pruebas Node de geometría/continuidad y tres capturas adicionales; caché `ohana-355`.
- PR apilada sobre V354 hasta que su CI y su fusión finalicen. No pasar a `main` antes de Node, navegador, cooperativo Chromium/Firefox, regresión visual y Release Gate verdes. Sin despliegue Netlify.

---

## OHANA V354 · Dragón vivo durante catorce segundos y auditoría de los diez (ohana-354)

- Primera edición de la segunda ronda **personaje por personaje**. Se ha estudiado el código del reparto entero en `AUDITORIA_PERSONAJES_V354.md`; quedan objetivos precisos V355–V363 para Dino, Frita, Pizza, Yomi, Cuerno, Kilo, Stitcho, Chispín y Michi.
- Hallazgo: los beats principales duran unos 2–3 segundos, dentro de un loop de 14. La primera ronda consiguió escenas individuales; la segunda exige continuidad entre actuaciones, articulación original y reacción colectiva.
- Dragón: `dragonWelcomeAnatomy` modifica en el Canvas original la expansión de pecho, peso, cuello, cabeza, mandíbula, brazos, dos alas ancladas y cola. F0 respira más por el vientre y F4 más por los hombros. No altera las cinco formas.
- Tres momentos nuevos **sin tocar las cuatro fases iniciales**: observa la persecución Frita/Pizza, se asusta del farol de Yomi y reacciona al pisotón de Dino. La respiración continúa durante el reposo, incluso cuando no hay diálogo.
- Funciones deterministas sin azar, ciclo de 14 s exacto, modo reducido estático, estado de combate intacto, sin daños/colisiones/U online.
- Seis nuevas pruebas Node específicas del cuerpo, diez actores auditados en matriz independiente, navegador, tres nuevos fotogramas visuales. `index.html` y `sw.js` alineados a `ohana-354`.
- No fusionar sin Node, E2E, visual, cooperativo Firefox/Chromium, Release Gate y publicación Pages correcta; no desplegar Netlify.

---

## OHANA V353 · Michi: el gato que juzga a toda la familia con cinco actos (ohana-353)

- Décima intervención artística individual de la portada, cerrando la ronda de los diez personajes originales. Michi interpreta una historia propia dentro de los 14 segundos de escena: examina la travesura eléctrica, mira de reojo, se acicala una pata, mueve la cola como advertencia y acaba ronroneando con cariño. Diálogos «¿QUÉ HACÉIS?», «YO NO FUI.», «ME ACICALO.», «NI ME MIRES.» y «PERO SOIS MÍOS.»
- Director `systems/intro-michi-stage.js`, cinco beats `inspect/sideeye/groom/flick/purr` deterministas, iluminación rosa-lunar suave y efectos frontales limitados a su slot. No se activan las U, J/K/L ni hitboxes.
- Arte real `characters/art/cat.js`: bebé F0 con orejas y patas cortas, gato F1, nube F2, gato lunar F3 y guardián alado F4, sin reemplazar el lienzo por un dibujo ficticio. `michiWelcomeRig` dirige ojos, cara, orejas, cola, pata, rotación de cabeza, cuerpo y plumas originales de F4. Las alas no aparecen en F0–F3, y las colas adicionales del combate supremo no se invocan en la bienvenida.
- `systems/intro.js` integra su actuación junto a Dragon y Chispín sin romper sus escenas. `characters/draw.js` conserva Canvas original con una fingerprint diferente en cada acto y pasa la señal solo al doble escénico.
- Accesibilidad `prefers-reduced-motion`: ausencia de movimientos rápidos y de efectos delanteros. Seis tests Node cubren guion 14 s, cinco formas, accesibilidad, FX, caché y preservación del reparto. Browser E2E de escritorio/móvil más cinco fotogramas en regresión visual.
- Caché `ohana-353` en HTML + SW y precaché del director. Solo fusionar después de CI Node, Browser E2E, cooperativo Chromium y Firefox, visual y Release Gate verdes. No desplegar Netlify.

---

## OHANA V352 · Chispín interpreta una tormenta pequeña con cinco gestos reales (ohana-352)

- Novena intervención artística individual de la bienvenida de diez personajes. Chispín deja de repetir la pose `attack/victory` del duelo genérico: olfatea una chispa, hace una travesura a Stitcho, acumula electricidad en las branquias y el muelle, tiene un hipo cómico durante el accidente luminoso y crea una nubecilla amable. Cinco beats deterministas en 14 segundos: `sniff/prank/charge/hiccup/cloud`, con diálogos propios y respuesta «UPS.» en el hipo.
- `systems/intro-chispin-stage.js`: director temporal independiente y efectos decorativos acotados a su espacio, sin añadir ataques reales, daño ni cambio al rayo escénico compartido.
- Arte verdadero: `characters/art/chispin.js` reexporta `pikachu.js`. `chispinWelcomeRig` conecta las cinco expresiones a cabeza, ojos, boca, orejas, branquias, brazos, patas y cola de muelle; F0 tiene proporciones compactas, F2 conserva su cresta, F3 su cuerpo ancho y nubes, F4 la corona y aro tormentoso. Los efectos de combate `mouthSpark/skyBolt/whip` no se disparan por la intro.
- `characters/draw.js` pasa la señal de actuación solo al doble de la intro, en el Canvas verdadero y con una clave de caché diferente en cada gesto; el personaje real del juego y su repertorio J/K/L/U se conservan.
- Modo de movimiento reducido: pose estática sin FX frontales. Seis nuevos tests Node: dramaturgia temporal, accesibilidad, 5 formas, geometría, caché y protección del rig; Browser E2E desktop/mobile y cinco capturas visuales.
- Validación CI de cooperativo: tras dos cierres transitorios WebRTC registrados en el runner de Chromium (Dino y Yomi, no relacionados con el código escénico), `tests/browser/six-hero-multiplayer.mjs` reintenta **una única sesión completa** solo si `rtc-retry-policy.mjs` confirma pérdida real del canal y fallo de eco de U. Se mantienen 3 s, todas las comprobaciones de daño/eco y un segundo error bloquea CI; cinco pruebas Node controlan expresamente la política contra falsos positivos.
- Caché `ohana-352` en `index.html` y `sw.js` más precaché del nuevo módulo. Barrera de fusión: Node, Browser E2E, multijugador Chromium y Firefox, regresión visual y Release Gate, sin despliegue Netlify.
- Siguiente personaje: Michi V353, para finalizar la ronda individual de diez.

---

## OHANA V351 · Stitcho interpreta cinco actos con anatomía original (ohana-351)

- Octava intervención artística individual en la intro de diez héroes. Stitcho tiene cinco escenas deterministas: antenas curiosas (scout), provocación gestual (taunt), encogerse antes del relámpago (curl), reacción de sorpresa al accidente con Chispín (shock), y recuperación arrogante (swagger). Cada escena se dirige mediante una señal pura dentro del bucle de 14 s; los diálogos son «¿LISTO?», «¡TE PILLO!», «¡PLAN B!», «¿EN SERIO?» y «¡CALCULADO!». Se mantiene el gag compartido con Chispín y su «UPS.».
- `systems/intro-stitcho-stage.js` separa el director de gestos de los efectos visuales locales: luz cian/violeta y trazos pequeños en su slot, sin disparos, hitboxes ni daño. Sin temporizadores ni azar.
- El verdadero arte se encuentra en `characters/art/stitch.js`; `stitcho.js` es un reexport. `stitchoWelcomeRig` interviene en rotación de cabeza, inclinación del tronco, pequeñas patas y brazos conectados, expresión de ojos/boca, antenas, orejas y cola. F0 sigue siendo un huevo con extremidades cortas; F2 conserva púas; F3 su visor, mochila y hombreras; F4 sus anillos cósmicos. No se convierten unas formas en otras durante la intro.
- `characters/draw.js` pasa la actuación exclusivamente al Canvas original del doble de bienvenida y separa las poses en su caché; ningún estado, arma, evolución, combate o multijugador es alterado.
- Movimiento reducido: Stitcho se queda en pose quieta y sin trazos de primer plano. Pruebas Node comprueban fases, loop 14 s, cinco formas, coordenadas FX, caché y preservación de activos; E2E escritorio/móvil valida la intro y regresión visual captura cinco fotogramas nuevos.
- Caché sincronizada `ohana-351` en index.html/Service Worker con el nuevo director precacheado. Antes de fusionar exigir Node, navegador, cooperativo Chromium/Firefox, visual, Release Gate y despliegue Pages correcto. Netlify no se despliega.
- Próximos personajes individuales: Chispín (V352), Michi (V353).

---

## OHANA V350 · Kilo protagoniza la música de bienvenida (ohana-350)

- Séptima revisión artística individual después de Dragón, Dino, Frita, Pizza, Yomi y Cuerno. Antes Kilo recibía solo polen flotando y cambiaba aleatoriamente entre `idle` y `victory` por un seno continuo. Ahora interpreta una **historia propia de cinco beats**, en el mismo ciclo determinista de 14 segundos: escucha `listen`, toca ukelele `strum`, florece `bloom`, se sorprende y estornuda por el polen `surprise`, remata alegre `finale`.
- `systems/intro-kilo-stage.js`: director temporal puro, resplandor cálido de jardín local, notas cercanas al instrumento original, cinco pétalos pequeños que no invaden los otros nueve slots, gesto de sorpresa y estrella final. Diálogos «¿LO OYES?», «¡MÚSICA!», «¡FLORECEMOS!», «¡ACHÍS DE POLEN!» y «¡OTRA!».
- **Código del verdadero dibujo**: `characters/art/kilo.js` es un mero reexport de `lilo.js`; por tanto las modificaciones de anatomía están en `characters/art/lilo.js`. `kiloWelcomeRig` dirige cabeza, pelo, falda, cadera, manos y rodillas a través de la cinemática inversa original `ik`, y mantiene el ukelele sujetado a las manos. Conserva el chupete y el pequeño cuerpo de F0, el cuerpo de las evoluciones F1/F2, el bastón y la capa en F3 y las alas originalmente nacidas del cuerpo de F4; no inventa alas en el resto.
- El último guardián alado abre sus alas en sincronía con la música, sin alterar el código de las habilidades o el multijugador. `characters/draw.js` fuerza Canvas solo en el doble de intro y propaga `pose.kiloWelcome` al rig real, con fingerprint diferenciado por fase.
- Accesibilidad: modo de movimiento reducido anula partículas y gestos rápidos en el director y mantiene el dibujo de Kilo accesible y reconocible. No hay daños, impactos, hitboxes, poderes ni físicas nuevos.
- Seis nuevas pruebas Node verifican los cinco beats, bucle 14 s, geometría Canvas finita, modo reducido, las cinco evoluciones, reglas de alas, cache y conservación de la cinemática inversa original. Browser E2E escritorio/móvil prueba director real. La matriz visual añade cinco nuevas capturas, manteniendo las de seis personajes anteriores.
- Caché `ohana-350` sincronizada en HTML/Service Worker y módulo escénico nuevo precacheado. Barrera antes de fusión: Node, Browser E2E, cooperativo Chromium y Firefox, visual y Release Gate verdes. Sin despliegue Netlify.
- Siguientes personajes por separado: Stitcho, Chispín y Michi, cada uno con intervención artística individual en la misma intro.

---

## OHANA V349 · Cuerno individual: cuerno vivo, orbita y aurora del unicornio (ohana-349)

- Sexta intervención individual en la bienvenida después de Dragón V344, Dino V345, Frita V346, Pizza V347 y Yomi V348. Se respeta **la verdadera evolución**: F0 es un cuerno vivo con ojos, sin cuerpo ni cascos; F1 añade cara flotante, sin inventar caballo; F2–F4 obtienen cuatro patas articuladas y crines, F3–F4 alas nacidas de los hombros.
- Director independiente `systems/intro-cuerno-stage.js`: cinco beats de 14 segundos, `wonder/tiptoe/aurora/surprise/bow`, con respiración suave, curiosidad, amago de paso, un arco de siete colores pequeño originado en el cuerno, sorpresa y reverencia final.
- `characters/art/cuerno.js` recibe únicamente la señal temporal `pose.cuernoWelcome` del doble de la intro. `cuernoWelcomeAnatomy` modula el cuerno y la cara flotante de las dos formas recién nacidas, y participa en huesos de cuatro cascos, movimiento retrasado de melena y cola en F2–F4, y plumas articuladas de alas en F3–F4. Se mantienen las raíces de extremidades, las uniones escapulares y las cinco formas; los ritos J/K/L/U y el sueño no se tocan.
- No hay llamaradas ni auroras de daño global: halo pastel moderado, 7 trazos pegados al cuerno y partículas locales sin colisión. Diálogos: «¿ESO BRILLA?», «¡MIRA MI LUZ!», «¡UY!» y «PARA TI.».
- El render `characters/draw.js` pasa `pose.cuernoWelcome` exclusivamente al dummy de la intro y actualiza `poseFingerprint`; se fuerza el Canvas original del personaje, sin dibujarlo como otro unicornio independiente ni sustituir siluetas.
- Modo reduced motion: Cuerno conserva el dibujo quieto, sin siete bandas animadas o sacudidas. Director temporal determinista y reproducible, no timers ni azar.
- Pruebas V349: seis comprobaciones Node de las fases, límites y período, Canvas acotado, accesibilidad, **restricciones por evolución** (sin cascos ni crines prematuros), conservación de las cinco formas y cuatro ritos, render cache. Browser E2E escritorio/móvil y cinco capturas visuales reales añadidas a las 22 capturas individuales anteriores.
- `ohana-349` en HTML/Service Worker y nuevo módulo precacheado offline. No integrar hasta Node, Browser E2E, visual, cooperativo Firefox/Chromium y Release Gate en verde. Sin Netlify ni garantías de Pages actualizado.

---

## OHANA V348 · Yomi, el farol fantasma que nunca desaparece de la intro (ohana-348)

- Quinta revisión artística individual después de Dragón V344, Dino V345, Frita V346 y Pizza V347. La intro mantiene los diez personajes **visibles durante los 14 segundos completos**; Yomi deja de esconder su silueta tras un estado de entrada. Su presencia misteriosa se actúa, no se simula retirándolo.
- Nuevo director `systems/intro-yomi-stage.js` con cinco beats originales: escucha curiosa (`listen`), sombras que se juntan (`gather`), revelación del farol (`reveal`), Yomi se asusta de su propio truco (`startle`) y reverencia tímida (`bow`). Todos deterministas, sin RNG, sin relojes ni efectos de daño.
- `characters/art/yomi.js` conserva intactas las cinco arquitecturas de silueta y el repertorio de cuatro rituales J/K/L/U. Los gestos de intro modifican exclusivamente el mismo cuerpo farol original: inclinación, altura, mangas unidas a hombros, movimiento retrasado de cinta/capa, expresión de ojos y boca y llama interior, sin monstruos superpuestos.
- Efectos gráficos locales: luz de papel cálida y rosa pálido, sombra baja que **no tapa el cuerpo**, motas de papel, una media luna, gesto de sobresalto y estrella de despedida. Diálogos «¿QUIÉN ANDA AHÍ?», «¡BU!», «¡AY, ME ASUSTÉ!» y «ERA BROMA.».
- Se elimina el truco antiguo `yomiIn` basado en variar la opacidad del héroe; en la intro se dibuja siempre con `alpha:1`, en Canvas canónico forzado sólo en el actor temporal. `characters/draw.js` propaga `pose.yomiWelcome` para ese actor y versiona las fases dentro de `poseFingerprint`.
- Con movimiento reducido, permanece en postura estable sin sombra móvil ni motas; la intro conserva su diseño inclusivo. No se tocan ataques, muerte, jefe, ejecuciones, colaboración, hitboxes, físicas ni red.
- Pruebas V348: cinco fases sobre bucle exacto de 14 s, parámetros acotados, Canvas finito con save/restore, movimiento reducido, 5 formas, J/K/L/U y continuidad visual. Browser E2E valida escritorio/móvil y la suite visual añade 5 fotogramas de Yomi conservando los de los cuatro anteriores.
- Caché `ohana-348` sincronizada en HTML/Service Worker, módulo incorporado al precaché offline. Barrera de fusión: Node, Browser E2E, matriz visual completa, cooperativo Firefox+Chromium y Release Gate. Ningún despliegue de Netlify.
- Siguiente trabajo individual: Cuerno, mejorando la expresión del unicornio y su aurora sin sustituir sus cinco formas o su sueño.

---

## OHANA V347 · Pizza protagonista individual de la intro (ohana-347)

- Cuarta revisión individual, después de Dragón V344, Dino V345 y Frita V346. La persecución de la patata continúa, pero Pizza tiene ahora su propia progresión cómica: olfatea queso, se impulsa como masa elástica, estira mozzarella, atrapa un pepperoni y termina celebrando orgulloso.
- `systems/intro-pizza-stage.js` implementa las cinco fases `sniff/spring/stretch/catch/flourish` dentro de un ciclo determinista de 14 segundos. Iluminación cálida, ondas pequeñas al saltar, hebras de queso y un solo pepperoni escénico: todos decorativos, sin colisiones ni daño.
- El arte original en `characters/art/pizza.js` participa físicamente: masa comprimible y recuperable, inclinación de la corteza, gravedad del queso, ojos/boca expresivos, brazos conectados y zapatos reaccionando a cada fase. Se respeta `pizzaOvenActing`, las cinco evoluciones y las mecánicas J/K/L/U.
- `characters/draw.js` inyecta únicamente `pose.pizzaWelcome` en el personaje temporal de la bienvenida y diferencia cada fase en el fingerprint Canvas, evitando fotogramas congelados. Fuera de la intro, el personaje no recibe el nuevo parámetro ni cambia su comportamiento.
- La composición conserva intacta la persecución con Frita, incluyendo sus propias escenas y diálogos, mientras Pizza presenta «¿HUELO QUESO?», «¡ES MÍO!», «¡PILLADO!» y «¡SOY DELICIOSO!».
- Movimiento reducido: escenario estático y sin gotas, hebras ni movimientos rápidos; el director sigue sin usar timers o aleatoriedad.
- Pruebas V347 Node: ciclo de 14 s, tiempos y fases acotadas, efectos Canvas finitos, accesibilidad, actualización del render y preservación de los cinco diseños y el horno. Browser E2E de escritorio/móvil comprueba el director real de Pizza; cinco capturas visuales dirigidas se añaden a las de los tres héroes anteriores.
- Caché `ohana-347` sincronizada en index.html y sw.js, con módulo de Pizza precacheado offline. CI Node, E2E, multijugador Chromium/Firefox, visual y Release Gate obligatorios. Sin despliegue de Netlify.
- Siguiente personaje individual: Yomi, con énfasis en presencia fantasmal, expresividad y continuidad durante toda la intro.

---

## OHANA V346 · Frita protagoniza la intro con cuerpo flexible y comicidad propia (ohana-346)

- Tercera revisión individual de la portada, después de Dragón V344 y Dino V345. Se conserva su persecución compartida con Pizza, pero Frita ya no es un icono de carrera: preparación de chef, esprint con capa, intento de alcanzar la patata, pequeño tropiezo y orgullo final.
- `systems/intro-frita-stage.js` contiene un director determinista de 14 segundos, con cinco fases diferenciadas: `ready`, `dash`, `reach`, `wobble` y `triumph`. Los reflejos ámbar, líneas cinéticas, gotas de kétchup y miguitas se anclan a la silueta del personaje, no son ataques ni colisiones.
- La anatomía y las expresiones se modifican en el verdadero `characters/art/frita.js`: tronco-patata flexionado con continuidad, brazos y piernas conectados, pies, cara, capa de kétchup, salero y botella sostenidos. Las cinco formas y las habilidades J/K/L/U conservan sus rutas originales; solo las copias de la intro reciben `pose.fritaWelcome`.
- La puesta en escena ahora ofrece «¡A COCINAR!», «¡CASI!», «¡AY, LA SAL!» y «¡BON APPÉTIT!», sin quitar el gag compartido «¡MÍA!» / «¡NI HABLAR!» a Pizza. La escala se calibra ópticamente con la misma función V343 y queda en su espacio limitado.
- Accesibilidad: el modo de movimiento reducido elimina las partículas y gestos rápidos. El ciclo usa matemáticas de fase, sin temporizadores ni aleatoriedad, y no modifica daño, física, invulnerabilidad, hitboxes ni multijugador.
- Pruebas V346: director, loop 14 s, modo reducido, geometría finita Canvas, anticongelación del render, cinco formas y preservación de Frita Cooking. El Browser E2E valida el director en escritorio/móvil y la regresión visual añade cinco fotogramas de Frita conservando los de Dragón y Dino.
- El módulo de la intro se incluye en el precaché offline. `ohana-346` se sincroniza en HTML y Service Worker; CI Node, Browser E2E, visual, cooperativo Firefox/Chromium y Release Gate obligatorios antes de fusionar. Sin Netlify.
- Pendiente siguiente personaje: Pizza, con su propio trabajo de anatomía y puesta en escena, en mensaje posterior.

---

## OHANA V345 · Dino protagonista de la intro, dirección artística individual (ohana-345)

- Segundo personaje trabajado individualmente después de Dragón V344. Escena de 14 segundos con peso, expresividad y cinco actuaciones diferenciadas: curiosidad, preparación con las patas plantadas, pisotón teatral, reacción sorprendida y orgullo final.
- `systems/intro-dino-stage.js` dirige las fases `curious/brace/stomp/startled/delighted` de forma matemática, sin temporizadores, azar o dependencias de física/red. Pequeñas partículas y ondulaciones elípticas **solo decorativas** nacen bajo sus propios pies, sin crear golpes de área reales. Se mantiene el reparto V343 con diez personajes.
- `characters/art/dino.js` conserva el mismo dinosaurio vectorial y las cinco evoluciones. Para la bienvenida únicamente, dirige el peso del cuerpo, mandíbula y ojos, cuello y cabeza, bracitos, patas apoyadas, cola y dedos anclados al suelo con sus funciones anatómicas actuales. Los sistemas de Coloso, fósiles, hipo, rodar y ataques no cambian.
- `characters/draw.js` inyecta exclusivamente `pose.dinoWelcome` cuando el dummy de la intro lo solicita, amplía el fingerprint de la caché para que cada gesto se dibuje y utiliza el Canvas original en vez de una sustitución pintada.
- Texto y ritmo del gag: «¡PUM!», después «¿HE SIDO YO?», y recuperación «¡SOY ENORME!». Mantiene los elementos del Dragón V344 sin alteraciones.
- Accesibilidad: el modo de movimiento reducido elimina los temblores/partículas y deja una presencia estática. Las fases recorren un loop de 14 segundos sin corte de posición. No hay cambios a multijugador, daño, hitboxes ni terreno.
- Pruebas nuevas Node: fases, límites numéricos, modo reducido, geometría Canvas real, caché, las cinco evoluciones y conservación de API de Dino. E2E navegador de escritorio/móvil comprueba el director en la intro. La suite visual captura cuatro momentos, manteniendo las tres capturas de Dragón.
- Versión de caché `ohana-345` en HTML, Service Worker y precaché del módulo nuevo; no dar por integrado hasta Node, E2E, pruebas visuales, cooperativo Chromium/Firefox y Release Gate completos. Sin despliegue Netlify.

---

## OHANA V344 · Dragón protagonista de la intro, acabado individual (ohana-344)

- Intervención exclusiva sobre **Dragón**, usando como punto de partida la intro ópticamente equilibrada V343. Nada se ha rediseñado arbitrariamente en el resto de personajes.
- Coreografía original de 14 segundos en `systems/intro-dragon-stage.js`: reposo con respiración, carga de aire, estornudo de fuego pequeño pero legible, sobresalto, reacción de Michi y recuperación orgullosa. Gags «¡ACHÍS!» y «¡LO TENÍA!» aparecen en sus respectivos momentos, no simultáneamente.
- La actuación es determinista y está dirigida por tiempo, sin temporizadores adicionales, RNG, destellos estroboscópicos ni acciones de combate. Con movimiento reducido se mantiene la presencia pero se eliminan los efectos bruscos.
- Se dirige el arte **existente** de `characters/art/dragon.js`: cabeza y mandíbula, peso en el abdomen, desplazamiento de hombros, patas, alas articuladas y cola responden de manera específica a cada fase. Nunca se cambia la anatomía canónica, las hitboxes, las evoluciones ni la U.
- `characters/draw.js` propaga exclusivamente el parámetro de actuación de intro al rig, garantiza que Dragón use su Canvas canónico durante la bienvenida (sin reemplazos de arte pintado) e incorpora las fases al fingerprint del render, evitando congelaciones por caché.
- El escenario usa iluminación cálida contenida, marcas de respiración, pequeños anillos de humo y una llama de corto alcance anclada a su hocico, sin tapar a Kilo. La altura escénica crece suavemente dentro del encuadre responsivo V343.
- Pruebas V344: coreografía completa, las cinco fases temporales y repetición de 14 segundos, accesibilidad, geometría y estados Canvas, actualización del fingerprint, preservación del módulo original. El Browser E2E valida el director real en escritorio y móvil y la regresión visual captura tres planos dirigidos de Dragón (inhalar, estornudar y remate).
- Versión de caché `ohana-344` sincronizada y nuevo módulo precacheado offline. CI obligatoria: Node, Browser E2E, visual completa, cooperativo Firefox/Chromium y Release Gate. No fusionar hasta finalizar en verde.
- Las mejoras de Dino, Frita, Pizza, Yomi, Cuerno y Michi siguen pendientes de integrarse por separado, con revisión anatómica mensaje a mensaje. **No se ha desplegado en Netlify.**

---

## OHANA · Ajuste visual de bienvenida (ohana-343)

- La pantalla inicial mostraba tamaños incoherentes: Kilo, Stitcho, Chispín y Michi se dibujaban casi dos veces más grandes porque el guion utilizaba `baseHeight` de la cinemática antigua (34 px), pero el artista actual utiliza alturas base propias de entre 60–64 px; Cuerno arrastraba además un parche `*.48` que no medía su cuerpo real.
- `systems/intro.js` ahora pinta cada héroe una sola vez fuera de pantalla y obtiene su silueta real de los píxeles visibles (`alpha >= 110`), incluyendo alas, cuernos, patas y contornos. Las escalas del reparto se calculan por altura y anchura disponible a través del helper puro `systems/intro-cast-fit.js`, sin tocar arte, evolución, hitboxes, juego ni habilidades.
- Los diez héroes quedan distribuidos en diez posiciones individuales en escritorio; en móviles usan dos filas de cinco. Los rótulos con nombres siguen a cada figura incluso durante sus pequeñas acciones humorísticas.
- Yomi permanece visible todo el ciclo. La aparición fantasmal se conserva como actuación y deja de ocultarlo durante ocho segundos. Dragón/Dino/Frita/Pizza/Cuerno recuperan presencia comparable a los personajes vectoriales ampliados, sin sacrificar la anatomía original.
- La calibración funciona con nuevas versiones de Canvas y tiene valores de reserva cuando el navegador impide leer píxeles. El cálculo se efectúa una vez por apertura, no en cada fotograma.
- Nuevas pruebas Node de reparto 10/10, tamaños, distribución responsive, fallbacks, conservación del guion y antitruncamiento; E2E inspecciona medidas y posiciones reales de los diez en los navegadores. Mantener `ohana-343` sincronizado en `sw.js`, `index.html` y precaché.
- Validación obligatoria antes de fusionar: Node, Browser E2E, escenas visuales, Chromium/Firefox multijugador y Release Gate. No se ha desplegado Netlify; corrección de intro independiente de la V326 de combate Dino.

---

## OHANA V325 · Dragón y Pizza: aviso real antes del impacto inicial U (ohana-342)

- Eliminado el daño global instantáneo del **lanzamiento inicial** de Dragón y Pizza. Ahora muestran un anillo fijo de advertencia durante 12 frames y únicamente al cerrarse aplican daño mediante el `hitEnemy` habitual.
- El área autorizada de la explosión inicial se calcula con intersección círculo/AABB y radio visual real: 320 unidades para Dragón, 430 para Pizza. Las zonas y la misma duración se comparten en `systems/u-field-targeting.js`; los enemigos fuera del círculo no reciben daño.
- La comprobación de alcance se realiza **en el instante del impacto**, por lo que enemigos que entran o salen de la zona durante el aviso se comportan de forma consistente. Cambiar de sala o morir cancela el impacto pendiente.
- El dúo U de cada héroe arranca en el lanzamiento, pero `legacyTargets` se rellena exclusivamente con enemigos realmente dañados al finalizar el aviso. Se conservan las L prestadas a los ticks 42/66/90, las cinco evoluciones y las nueve elecciones de compañero.
- Conservados fuerza y retroceso del daño original de Dragón, vuelo, sacudida y meteoros posteriores. Pizza conserva la fórmula de daño, Horno Real, rebotes y puntos por enemigos golpeados, sin recompensar enemigos distantes no alcanzados.
- El campo posterior de Pizza continúa atacando hasta 430 unidades: se dibuja un contorno externo constante con ese mismo radio. La advertencia de lanzamiento sigue dibujándose aunque se active movimiento reducido, sin flashes estroboscópicos.
- Pruebas V325: 90 lanzamientos reales (2 héroes × 5 formas × 9 compañeros), 12 cuadros sin daño previo, colisión de borde, objetivos móviles, cancelación por cambio de sala/muerte y deduplicación de compañero; también se revisaron las aserciones anteriores de fuerza de Dragón y recompensa de Pizza.
- Pruebas de calidad obligatorias: Node, Browser E2E, escenas visuales, seis héroes como anfitrión/invitado en Chromium y Firefox y Release Gate. No anunciar aprobados ni fusionar hasta terminar CI. Sin publicación Netlify.
- El issue #318 **continúa abierto**: quedan por revisar especialmente Dino (Coloso y fósiles), Yomi (juicio/ejecuciones), Cuerno (sueño) y autoridad de lanzamiento en la red.

---

## OHANA V324 · U de Frita: lanzamiento local y protección contra dobles golpes (ohana-341)

- El golpe inicial de Frita pasa a respetar el mismo círculo de 126 unidades del aura U que sus pulsos periódicos; ahora no alcanza enemigos lejanos ni los elige por orden de aparición.
- Los cinco objetivos más cercanos, como máximo, pueden recibir el daño original del lanzamiento. Curación, velocidad Centella, fórmula de daño y enfriamiento permanecen intactos.
- El conjunto `legacyTargets` enviado al dúo contiene únicamente objetivos alcanzados realmente por el lanzamiento de Frita. Los enemigos no tocados conservan el derecho a recibir golpes L en los momentos visibles 42/66/90 cuando entren en sus áreas. Dino, Yomi, Dragón, Pizza y Cuerno conservan sus rutas originales.
- Pruebas de juego reales: 5 evoluciones × 9 parejas, radio de frontera, límite de cinco, exclusión de blancos lejanos, curación y marcador de no-doble-golpe. No se declara validado hasta CI de Node, Browser, multiplayer, visual y `release:check`.
- Sigue abierto #318: autoridad, telegrafiado de impactos iniciales de otros héroes y pruebas entre dispositivos reales. Sin publicación Netlify.

---

## OHANA V323 · Primer arreglo local de U de Frita (ohana-340)

- Recuperación de emergencia V323 fusionada: `systems/abilities.js` y `PROGRESS.md` restaurados desde V322 íntegramente; pruebas contra archivos truncados en PR #332. Se retiró el parche incompleto que no podía aplicarse con seguridad.
- PR #333: los pulsos repetidos del campo U de Frita ahora solo seleccionan hasta cinco enemigos cercanos dentro de un radio de 126 unidades de mundo, con selección estable y sin mutar la lista de enemigos. El anillo Canvas usa la misma constante de alcance y no se dibuja más pequeño que la zona afectada.
- Permanecen intactos el golpe original de lanzamiento, la velocidad/curación de Frita, las habilidades U de los otros nueve personajes, la física y el intercambio de daño host/invitado.
- Nuevas pruebas Node de selección determinista, distancia y radio visible; suite obligatoria: `node tests/browser/e2e.mjs`, `node tests/browser/visual-regression.mjs`, pruebas cooperativas Chromium/Firefox y `release:check`. No declarar aprobadas hasta que finalice CI.
- Esta es una mejora parcial del issue #318, no el rediseño completo de autoridad/telegraph de las U. No se ha publicado Netlify ni verificado una partida entre dos dispositivos.

---

## OHANA V322 · Postintegración de seis héroes y Leyenda (ohana-339)

- Integradas #317, #314, #321, #320, #322, #323 y #324: seis personajes vectoriales y host/invitado para los diez. No afirmar Netlify publicado hasta tener cuota y validar dos dispositivos.
- Rangos de afinidad: el tercer rango da una acción escénica distinta a las seis parejas canónicas dentro del mundo, sin alterar los golpes L en ticks 42/66/90, las otras 84 parejas ni sus EXP.
- Rendimiento/a11y: caché Canvas incluye giro, frenada, anticipación y movimiento reducido. Invalida la antigua caché de 338 para servir las poses mejoradas.
- Regresión obligatoria en PR: Node, Browser, 1.350 escenas U, Chromium/Firefox host/invitado, Visual, release:check; en main GitHub CI + Pages posterior.
- Pendiente coordinado #318: el impacto legacy de lanzamiento de U sigue siendo inmediato y amplio para algunos héroes; no se ha convertido a daño local telegrafiado ni se presenta como resuelto.

## Multijugador · impactos de los diez héroes y protección visual U (ohana-338)

Se elimina la limitación de cuatro héroes en los impactos de habilidades del invitado. Solo el invitado y objetivos con identidad estable/visita válida pueden enviar impactos; el anfitrión conserva autoridad y deduplicación. La protección visual contempla también familyDuet y parejas alternativas, conserva señales explícitas de daño real y respeta protección larga de Yomi sin alterar invulnerabilidad. Nuevas pruebas Chromium/Firefox con los seis restantes como anfitrión e invitado; lanzamiento U real, aparición de NPC, daño aplicado una vez y recuperación de conexión. No modifica los impactos legacy de las U ni la PR #312 de GPT.com. Publicación pendiente de créditos Netlify.

## Michi · segunda pasada de personalidad (ohana-337)

Huellas de patas en sus formas terrestres, destellos en Nube rosa, medias lunas en Michi Luna, aterrizajes suaves y curvas de ovillo en giro/frenada. Cinco formas revisadas en Canvas nativo. Efectos locales deterministas, suprimidos con movimiento reducido y durante aire/daño/muerte/cast/U; sin mutar físicas ni causar daño. Conserva U V304 y avances GPT.com hasta V313. Integra después de Chispín en una entrega separada; Netlify sigue pendiente de créditos gratuitos.

## Chispín · segunda pasada de personalidad (ohana-336)

Dos chispas de carrera, nubecitas amortiguadoras al aterrizar, zigzag de giro y remolinos de frenada en cinco formas, con acento rosa de Tormenta. Efectos locales deterministas, suprimidos por movimiento reducido, aire, daño, muerte, cast y U activa. No altera físicas, daño ni U V303; conserva avances GPT.com hasta V313. Sigue Michi en una entrega separada. Netlify pendiente por créditos agotados: preparar y validar GitHub, sin reintentar ni contratar planes.

## Integración Stitcho + aportaciones V313 (ohana-335)

Preserva PR #302, #305–#308 y Stitcho #304. Los conflictos de versiones se resuelven con una caché nueva que incluye todas las dependencias de main. Revalidación completa antes de publicar.

## Stitcho · segunda pasada de personalidad (ohana-332)

Costuras de carrera, aterrizajes de garras, giros segmentados y frenadas con tres trazos, adaptados a sus cinco formas y su acento Nébula. Efectos locales sin mutaciones de física ni daño; suprimidos por movimiento reducido, aire, daño, muerte y poderes de roll/chaos/climb. Conserva U V302 y las aportaciones GPT.com. La segunda pasada sigue por Chispín y Michi; después continúa Dragón V305 y se revisa/reutiliza PR #302 para V306–V310.

## Kilo · segunda pasada de personalidad (ohana-331)

Nueva prioridad del usuario: completar una segunda pasada de personalidad/movimiento para Kilo, Stitcho, Chispín y Michi, una entrega por personaje, antes de continuar Dragón V305–Cuerno V310. Conserva las aportaciones GPT.com #293–#300 ya publicadas con Michi. Kilo añade pétalos de carrera, aterrizajes musicales, curvas al girar y respuesta suave al frenar; efectos locales y deterministas, sin daño ni cambios de física, suprimidos con movimiento reducido.

## V304 · Michi: ¡Ese ovillo quema! (ohana-330)

Cinco formas con crecimiento vectorial explícito, contraste revisado y cascabel meteoro. U de 120 ticks con Dragón: nueve colas orbitales atrapan tres meteoros con avisos de aterrizaje. Movimiento, cooldown y colisiones conservados; daño local tras preparación visible, cancelación por muerte/cambio de sala. J/K/L replican ovillo, ronroneo y wisps nativos mediante datos limitados sin daño ni curación remotos. CI incluye cinco formas, tacto y Michi anfitrión Chromium/Firefox.

## V303 · Chispín: Nueve colas, un trueno (ohana-329)

Cinco formas vectoriales con crecimiento explícito, contraste ámbar/violeta y aurora abierta. U de 120 ticks dentro del escenario: Michi salta a por una chispa y sus nueve colas liberan wisps dirigidos bajo tres pulsos de tormenta. Conserva movimiento, física, colisiones y cooldown; daño limitado a enemigos cercanos y cancelación al morir o cambiar de sala. J/K/L replican sus efectos nativos mediante datos visuales limitados, sin generar daño remoto. Chromium/Firefox, táctil y cinco evoluciones incluidos en las puertas de CI.

## V302 · Stitcho: Caos bajo la nube (ohana-328)

U de dos segundos dentro del escenario: Chispín llega con la nube de su L, despeina las antenas de Stitcho y combina tres tandas de rayos locales con el caos controlable del protagonista. Sin pantalla completa ni desplazamiento automático. Cinco formas accesibles, potencia por evolución y enfriamiento conservado.

Paletas azul/cobalto/violeta revisadas, crecimiento visual compensado y constelación orbital de Nébula en lugar de corona genérica. Conserva los gestos y costuras del trabajo anterior y las físicas. Dúo cosmético replicado por WebRTC, movimiento roll/chaos del compañero y daño del invitado sincronizado con identidades estables.

## V301 · Kilo: ¡a compás! (ohana-327)

Primera revisión de diez personajes. U combina el Anillo Ohana de Kilo y los rebotes de Stitcho durante dos segundos dentro del mundo: llamada, despiste, caos y pétalo final. Disponible desde bebé, con potencia por evolución y enfriamiento original. No abre escena completa, no mueve al jugador automáticamente y daña únicamente según la geometría visible.

Cinco formas vectoriales con crecimiento compensado, paleta coral/crema, collar tropical, trenza Ohana, corona solar que abre al atacar y ukelele pequeño del bebé. Conserva físicas y colisiones. La revelación de evolución usa un destello suave que mantiene el diseño visible.

J/K/L y U se replican visualmente por el canal rápido. Los impactos de habilidades de Kilo del invitado llegan al anfitrión con identidades estables; las réplicas son cosméticas. Las acciones en enfriamiento no envían animaciones falsas.

Pruebas de fases, límites, daño, muerte, enfriamiento y cinco formas; vista real Canvas y entrega del dúo por WebRTC. Los otros nueve personajes conservan sus U hasta su revisión propia.

## V290–V300 · Mundo cooperativo compartido (ohana-326)

- V290: validación atómica de instantáneas y límites de tamaños/valores.
- V291: identidades estables de enemigos y secuencias por sesión y visita.
- V292: reconciliación de aparición, transformación y desaparición de enemigos.
- V293: predicción limitada a doce ticks; el invitado no ejecuta otra IA tras perder paquetes.
- V294: proyectiles enemigos compartidos con colisión local y consumo sin daño repetido.
- V295: proyectiles, tajos y rayos del compañero mediante los renderizadores originales, sin simular daño duplicado.
- V296: dimensiones reales, embestida de Cuerno, nube de Chispin y deduplicación de acciones.
- V297: los enemigos ordinarios del anfitrión consideran al compañero vivo más cercano.
- V298: instantáneas descartables en el canal rápido y respaldo HTTP autenticado a 1 Hz.
- V299: estado visible de sincronización de combate y aviso de versiones incompatibles.
- V300: pruebas de ciclo de vida, daño y efectos por canales reales; actualización del precache completo.

Se conservan las plataformas y pozos de V288/V289. La IA del jefe sigue ejecutándose en el anfitrión; sus efectos especializados que no usan proyectiles/tajos/rayos no se replican íntegramente. No se promete sincronización perfecta ni latencia cero. TURN gratuito conserva su cuota existente y no se contrata ningún plan.

## 10/10/2026 · OHANA V110 · negociación RTC en una sola petición · ohana-315

- SDP WebRTC típico enviado en una sola señal Netlify autenticada, en lugar de varios fragmentos de 640 caracteres. Grandes negociaciones ICE conservan hasta 4 fragmentos.
- Solo RTC válido puede utilizar hasta 12.400 caracteres por evento; las demás señales siguen limitadas a 1.800. El juego usa la misma autoridad y guarda los mismos datos.
- Pruebas de SDP de tamaño real, límite del relé y fragmentación más grande, además del E2E Chromium y release:check.
- Netlify debe desplegarse y verificarse por separado; un CI verde no equivale a una partida pública real, ni resuelve redes que exigen TURN.

## 10/10/2026 · OHANA V109 · enlace directo recuperable y ping WebRTC verdadero · ohana-314

- **Corrección de conexión entre mundos:** SDP/WebRTC pasa por la validación de identidad aunque los personajes estén en salas distintas. Antes se descartaba por un filtro de mundo destinado a ataques.
- **Recuperación del enlace:** un canal abierto sin recibir posiciones durante 4,5 segundos ya no se anuncia como «directo». Reintentos espaciados 16/27/45 segundos, con negociación nueva y restauración de ambos canales; no se disparan peticiones en pestañas ocultas, lobby o cuando el enlace funciona.
- **Cambio de oferta en el invitado:** una oferta nueva sustituye la conexión WebRTC vieja (sin rehacer personajes ni guardar estados), ignorando IDs viejos para evitar negociación regresiva.
- **Latencia real:** ping/pong sobre el canal de eventos SCTP cada 1,5 s, mostrado como «P2P N ms» independiente del RTT de Netlify. Se identifica sin engaños el respaldo «SERVIDOR (CON RETRASO)».
- **QA:** tests de caducidad, retry, SDP por salas, recuperación de answerer, ping real y simulación en dos Chromium: se corta un canal ya conectado y debe negociarse otro con ambos canales abiertos. No se altera la física, combate, identidad de sala, guardados ni los cien recuerdos.
- **Publicación:** GitHub Pages y Netlify siguen siendo despliegues distintos. Hasta comprobar Netlify en producción y red pública real no se considera solucionado el problema de sincronización de dos dispositivos.

## 10/10/2026 · OHANA V108 · vía WebRTC directa, Netlify solo autoridad y respaldo · ohana-313

- **Cambio arquitectónico real:** las posiciones y animaciones de ataques viajan entre jugadores por WebRTC (canal de poses SCTP no ordenado y sin retransmisiones, máximo 20 Hz; canal independiente y fiable de acciones/salas). Netlify autentica la sala y sigue guardando su estado; su repetido sondeo ya no dicta el ritmo visual cuando funciona el enlace directo.
- **Negociación segura:** SDP fragmentado en señales `action/rtc` que el servidor existente ya acepta (carga inferior a 1800 bytes), identidad ligada a los dos jugadores autenticados, protocolo antiguo sin migrar. STUN estándar; sin servidor TURN, las redes que bloquean P2P seguirán utilizando Netlify.
- **Sin engaños:** HUD distingue `DIRECTO WEBRTC` frente a `SERVIDOR (CON RETRASO)`. El ping indicado es el RTT del servidor, no un RTT WebRTC medido. La conexión directa no modifica salud, puntuaciones ni poderes autoritativos. Todos los movimientos se validan, se ignoran paquetes duplicados y se protege el orden de sala.
- **Fallback:** si el navegador no ofrece WebRTC o los navegadores no pueden negociar ICE, el modo tradicional sigue funcionando, con toda su latencia declarada. Sin bloqueo de la interfaz.
- **Pruebas:** validación de payload, SDP fragmentado y reordenado, límites de datos, poses a 50 ms, mensajes de acciones y E2E real con dos pestañas Chromium que deben alcanzar estado directo y ver el movimiento de la otra. Node, browser, multiplayer, matriz visual y Release Gate.
- **Despliegues independientes:** GitHub Pages no publica automáticamente la función de Netlify. No declarar el multijugador en producción solucionado hasta comprobar la URL de Netlify desde dos dispositivos con WebRTC activo.

## 10/10/2026 · OHANA V107 · menos GPU invisible, cooperativo coherente · ohana-312

- Menú: `menuPaintAllowedInDocument()` detiene los dos Canvas ocultos durante bienvenida y cinemática de inicio. Los MutationObserver existentes reanudan dibujo al volver a la cuadrícula, sin quitar ningún personaje ni reducir sus controles.
- Servidor Netlify: las posiciones 0 y la vida 0 son valores válidos, no datos ausentes. Ahora se aceptan como cero en vez de sustituirlos por el dato anterior. Se acotan NaN/Infinity y valores extremos.
- Indicador de cooperativo: ping estimado y red retrasada visibles en la partida, con mensajes de reconexión y espera. No añade peticiones de red ni bucles; evita costoso desenfoque en badge.
- Sin alterar guardados, las cien escenas, efectos de personaje, físicas, autorizaciones del servidor ni protocolo multijugador.
- Cache coherente `ohana-312`; cobertura unitaria para render oculto y sincronización con vida/posición cero. Browser, Multiplayer, Visual y Release Gate antes del merge.

## 10/10/2026 · OHANA · recuperación inmediata de fluidez · ohana-311

- **Problema confirmado en código:** bienvenida con bloqueo de 1,1 s; portales con carga de 20–45 fotogramas; tres bucles gráficos simultáneos en la portada; render a DPR hasta 1,25 y UI de partida demasiado frecuente. La molestia real la ha comunicado quien juega; esto aún no equivale a una medición de hardware remoto.
- **Pantallas:** la bienvenida es accionable desde 160 ms; se dibuja a máximo ~30 fps; la cinemática de nueva partida es ~460 ms (240 ms con movimiento reducido) y puede saltarse. Portales ya cargados requieren 8–10 ticks (5 con movimiento reducido), conservan las partículas, bloqueo por evolución y protección contra reentrada.
- **Rendimiento real:** los personajes de portada dibujan a 20 fps para el principal y con menor frecuencia los secundarios; atmósfera y partículas se refrescan a ~9 fps sin ralentizar entradas. En partida, menos regeneraciones del HUD, máximo tres pasos de recuperación de física y canvas a DPR adaptativo por resolución o presión de fotogramas sostenida.
- **Sin sacrificar juego:** poderes, físicas, cien recuerdos, cooperativo y guardados no cambian. Nueva suite de pruebas de latencia estructural, presión de fotogramas, resolución y compatibilidad. Las pruebas de navegador y QA son obligatorias antes de publicar.
- **Validación real posterior:** comprobar en el equipo del jugador los milisegundos de entrada, las transiciones entre mundos y el FPS sostenido; los tests automáticos no garantizan rendimiento en Firefox/GPU de ese equipo.

## 10/10/2026 · OHANA V106 · Cien recuerdos, museo y epílogo familiar · ohana-310

- **Recuerdos 81–100:** Caldera y Nido Final reciben diez viñetas Canvas originales cada uno, con motivos y relatos únicos conectados a sus coleccionables reales.
- **Museo interactivo:** cada recuerdo descubierto tiene un botón «✦ Ver» en su capítulo. Abre su retrato Canvas sin salir del álbum, sin mover al jugador, sin tráfico nuevo ni alterar guardados. Los recuerdos bloqueados no se pueden abrir. Escape restaura el foco.
- **Atlas 100/100:** muestra diez sellos de capítulo y permite revivir la celebración de la familia completa. La repetición no concede recompensas.
- **Móvil y accesibilidad:** retratos estáticos sin bucle animado, navegación por teclado, colores de cada mundo y movimiento reducido.
- **Compatibilidad:** los mismos 100 coleccionables, misma clave de almacenamiento `ohana-festival-v1002` y mismo progreso. Netlify y Santuarios Dúo V105 intactos.
- **QA:** test de 100 escenas distintas, galería cerrada a piezas bloqueadas, render Canvas, E2E del álbum y `ohana-310` en SW/HTML; controles Node, Browser, Multiplayer, Visual, Release Gate y Pages. Validación Netlify de dos dispositivos en V111.

## 09/10/2026 · OHANA V105 · Santuarios Dúo reforzados · ohana-309

- **La V105 de recuerdos 61–80 ya existe en #246:** Órbita y Arrecife mantienen veinte dibujos y microhistorias únicos, objetos originales y el guardado `ohana-festival-v1002`. Esta contribución se construye sobre esa PR para no duplicar código.
- **Diez Santuarios Dúo realmente compartidos:** cada uno tiene su identidad y lema. El servidor comprueba dos personajes vivos, conectados, recientes y cada uno sobre una placa diferente, durante 1200 ms continuos. El resultado se guarda por sala y únicamente emite una recompensa `duo-lit` incluso si llegan señales repetidas.
- **Carga visible en ambos clientes:** el servidor transmite el estado de carga, y la interfaz muestra el progreso, el objetivo de mantener ambas placas y las pistas de cada santuario. Al completarse quedan dorados.
- **Interrupción segura:** moverse fuera de la placa, abandonar la sala, caer, desconectarse o reaparecer con una sesión nueva invalida la carga anterior. Nadie consigue un ritual por solo mandar el mensaje de red ni se reanuda la carga después de una desconexión.
- **QA automatizada:** test de los diez santuarios y todas sus variantes, interrupciones, reconexión, recompensa única, contexto visual y regresión de guardado. Node, Browser E2E, Multiplayer E2E, Visual Matrix y Release Gate deben aprobarse antes de fusión y despliegue Pages.
- **Sin tareas manuales para el usuario hasta V111:** Netlify queda en V102 hasta que se actualice en la candidata V111; la evolución de código y su lógica de servidor se verifica automáticamente entre tanto. Ningún test simulado prueba rendimiento público real.

## 09/10/2026 · OHANA V105 · 80 recuerdos vivos · Órbita y Arrecife · ohana-309

- **Veinte nuevas escenas reales:** Órbita (space-0…9) y Arrecife Abismo (reef-0…9) tienen cada uno diez dibujos vectoriales originales y microhistorias relacionadas con sus coleccionables originales, sin nuevos objetos.
- **Ochenta de cien:** V102/V103/V104/V105 aportan ahora ochenta escenas distintas; el álbum sigue teniendo 100 piezas y se mantiene `ohana-festival-v1002`, guardados, recompensas y sellos 10/10.
- **Eficiencia y accesibilidad:** dos efectos como máximo, 128 ticks de duración, recorte fuera de cámara, limpieza al cambiar de sala y presentación estática en movimiento reducido. No se alteran física, habilidades, combate, red ni servidor Netlify.
- **Release:** `ohana-309` en HTML y service worker, nuevo módulo precacheado. Unit, Browser E2E, Multiplayer E2E, Visual y Release Gate obligatorios. Verificación pública real de dos dispositivos y Netlify reservada para V111.

## 09/10/2026 · OHANA V104 red · consolidación con recuerdos 41–60 · ohana-307

- **Trabajo unificado:** la V104 original de recuerdos para Alien Lab/Cumbre es PR #243. En esta rama se integran mejoras de multijugador sobre esa implementación, sin duplicar ni sustituir dibujos y sin dos colecciones incompatibles.
- **Sin pruebas manuales por versión:** el desarrollo V104–V110 utiliza GitHub CI, E2E de dos contextos, matriz visual y Release Gate; la prueba pública con dos dispositivos y el despliegue final de Netlify se reservan para V111, según `docs/V111-QUALITY-PROTOCOL.md`.
- **Snapshots seguros:** respuestas atrasadas del sondeo o de movimiento no retroceden el estado ya observado; métricas de RTT, salud de red y paquetes desordenados.
- **Movimiento remoto con jitter:** extrapolación acotada basada en intervalos de paquetes reales, incluso cuando Netlify responde mucho más despacio de 180 ms.
- **Señales acotadas:** servidor rechaza tipos desconocidos y cuerpos grandes antes de guardarlos en Netlify Blobs.
- **Tests:** nueva suite Node contra snapshots atrasados, muestras lentas y señales falsas, sumada a las pruebas V104 de recuerdos, navegador, multijugador, visual y Release Gate. No declarar Netlify actualizado sin publicación posterior.

## 09/10/2026 · OHANA V104 · Laboratorio y Cumbre: 60 recuerdos vivos · ohana-307

- **Recuerdos 41–60:** veinte escenas Canvas originales para Alien Lab (lab-0…9) y Cumbre (ridge-0…9). Cada hallazgo muestra su dibujo particular y su microhistoria, sin crear objetos adicionales y sin pausar al jugador.
- **Libro y guardados intactos:** continúa `ohana-festival-v1002` con los mismos cien elementos y el sello 10/10 de V101. V102 y V103 siguen funcionando en sus salas; ninguna recompensa se puede repetir por esta animación.
- **Rendimiento:** dos escenas como máximo por mundo, caducidad automática, recorte fuera de cámara, animaciones sin timers y versión estática cuando se solicita reducir movimiento.
- **No confundir producción:** esta V104 no toca el backend Netlify del modo cooperativo. El ritmo de red de V103 debe desplegarse y medirse por separado antes de afirmar mejoras en servidores reales.
- **QA:** tests de 20 dibujos únicos, guardados de 100 piezas, limpieza entre salas, movimiento reducido, integración E2E y precaché offline. Publicación condicionada a Node, Browser, Multiplayer, Visual, Release Gate y Pages.

## 09/10/2026 · OHANA V103 · Misma aventura, menos esperas · ohana-305

- **Prioridad explícita: multijugador lentísimo en Netlify tras el primer despliegue real V102.** Hipótesis fundada en código: peticiones POST cada 125 ms para movimiento más sondeo cada 180 ms por jugador, con lectura/escritura en Netlify Blobs. No es una medición del servidor real.
- **Menos peticiones, controles locales intactos:** red adaptativa a la latencia con envío de posición en torno a 340 ms (hasta 750 ms bajo sobrecarga), sondeo en torno a 650 ms (hasta 1250 ms si el servidor responde despacio). No ralentiza la simulación, el input, saltos ni habilidades locales. Los cambios importantes (sala, vida, evolución) se envían cuando toca; en reposo se evita tráfico salvo heartbeat de 2,6 s.
- **Las respuestas a movimientos ya traen a tu compañero:** no se duplica un poll durante una respuesta reciente; conserva backoff y colas acotadas. RTT medio se expone solo en `document.body.dataset.coopRtt` y ritmo de envío en `data-coop-move-interval` para inspección de rendimiento.
- **Servidor Netlify / Blob:** sondeos en motor original sin cambios se contestan en lectura directa, sin clonar/escribir el estado en Blobs, preservando comprobación de credenciales, heartbeat a 4 s y caducidad por 15 s. El motor antiguo conserva su semántica.
- **Gráficos:** no dibujar el otro personaje cuando se encuentra a más de 240 px fuera de la cámara. Se siguen dibujando los dos Santuarios Dúo.
- **20 recuerdos más:** Jungla Alta y Cueva Azul, números 21–40, reciben escenas vectoriales originales ligeras al recoger los mismos objetos. Las 100 piezas, el progreso local de V100.2 y los sellos V101 permanecen intactos.
- **Pruebas:** pacing adaptativo, movimiento y heartbeat, sondeo sin escrituras, 20 autorías únicas, expiración de efectos, caché offline y suites Node/navegador/multijugador/visual/release.
- **Pendiente real:** actualizar Netlify manualmente una vez fusionada y publicada V103; medir RTT en dos dispositivos, fluidez y número de solicitudes, comparando V102 versus V103. Un CI verde nunca garantiza velocidad en conexión doméstica.

## 09/10/2026 · OHANA V102 · Los veinte recuerdos vivos · ohana-304

- **Mismos 100 objetos, mismos guardados:** V102 anima los 20 hallazgos de Claro y Costa, no reemplaza ni invalida el álbum de V100.2/V101. Sin objetos extra ni ventanas que congelen la acción.
- **20 microhistorias visuales propias:** un dibujo Canvas distinto por objeto (abrazo, ukelele, siesta, seta cantante, palmera, castillo, cangrejo, etc.), breve, posicionado sobre el hallazgo real y con su frase única. Máximo tres eventos temporales en memoria, con soporte reduced-motion y descarte al cambiar de sala.
- **El sello 10/10 sigue siendo la celebración importante** y mantiene su recompensa V101. La secuencia de mundo terminado no se adelanta.
- **Multijugador del mismo motor original:** al reconectar una sala previamente iniciada el servidor deja de reiniciar a los dos avatares (posiciones, evolución, sala y experiencia); en ausencia temporal del compañero el cliente espera sin expulsar a quien sigue conectado.
- **Recuperación real de sesión:** POST con timeout de 10 s, reanudación de credenciales al recibir DISCONNECTED, identidad actualizada en sessionStorage, reenvío acotado de señales, movimientos obsoletos descartados y error terminal claro ante STALE_SESSION/INVALID_SESSION. Sin bucles de peticiones agresivos.
- **QA:** nuevos tests de autoría, animación y reconexión de dos identidades en el servicio real sin red + smoke de navegador Chromium, además de Node, E2E multijugador, matriz visual, Release Gate y Pages.
- **Recordatorio de producción:** Netlify y GitHub Pages se despliegan por separado. La PR en GitHub no actualiza automáticamente la publicación de Netlify del 7 de octubre; el cooperativo público necesita versión nueva y verificación en dos dispositivos antes de afirmar ese despliegue.

## 09/10/2026 · OHANA V101 · Los diez sellos · ohana-303

- **No se rehacen los coleccionables:** permanecen los mismos 100 recuerdos interactivos, diez por sala, con el mismo almacenamiento `ohana-festival-v1002`. Se conserva el álbum y todo el progreso del jugador.
- **Primer recuerdo:** texto de descubrimiento más amable y acceso al álbum con B, sin introducir tutoriales largos.
- **Diez celebraciones originales 10/10:** título, verso, sello, epílogo, brillo y recompensa propia de capítulo. Solo el primer 10/10 de cada sala concede la bonificación (+250 puntos, +25 de vida, +8 XP); la ceremonia se puede revivir desde el álbum sin duplicar recompensas.
- **Libro de capítulos:** navegación accesible por las diez salas, un capítulo visible por vez, diez objetos por capítulo y sello permanente cuando se completa.
- **Experiencia original online, dos personas:** el enlace del juego publicado lleva al sitio Netlify ya existente y no a una función sin servidor en GitHub Pages; al crear una sala, ambos comienzan juntos en el Claro, dentro del mismo motor original.
- **Sin inventar garantías:** la web pública de Netlify muestra un despliegue del 7/10 en la captura facilitada; es necesario implementar y publicar este commit también en Netlify antes de afirmar que el modo online está al día. El E2E simulado no es una prueba de producción.
- **Estado:** candidata en rama. Requiere Node, Browser, Multiplayer, Visual, Release Gate y Pages en verde, revisión manual de la ceremonia y prueba real de dos dispositivos antes de cerrarse.

## 09/10/2026 · OHANA V100.2 · Fiesta de los cien · ohana-302

- **100 descubrimientos interactivos diferentes**, diez por cada una de las diez salas, con nombre, localización sobre plataformas reales, silueta Canvas y diez clases de respuesta.
- **Recompensas jugables moderadas**: experiencia, curación, invulnerabilidad breve, combo, puntuación y celebración. Conserva físicas, jefe y red originales.
- **Álbum 0/100** en portada, durante la partida y con tecla B. Recuerda el progreso en el navegador y muestra diez capítulos con sus objetos aún ocultos.
- Diseño adaptativo, compatibilidad con movimiento reducido y render limitado a diez objetos en la sala activa.
- Continúan intactos los diez héroes, el multijugador SME y el final único de la V100 Especial.
- **Estado: candidata**. Solo publicar con Node, Browser, Multiplayer, Visual, Release Gate y Pages en verde.

## 09/10/2026 · OHANA V100 ESPECIAL · El Claro de los Diez · ohana-301

- **Nueva selección directa**: diez ilustraciones originales Canvas simultáneas; cuadrícula de 5 × 2 en escritorio y 2 × 5 adaptable con desplazamiento vertical en móvil, sin carrusel ni flechas.
- **Nuevo escenario de portada**: «OHANA» centrado, jerarquía legible y horizonte Hoku fijo por CSS en lugar de una escena de fondo Canvas de pantalla completa en bucle.
- **Derrota de la Reina**: sprite original visible, fracturas y explosión determinista de 26 fragmentos; puente de 210 ticks sin reactivar peligros o enemigos.
- **Cinemática final única**: el epílogo de 14,5 segundos empieza cuando la Reina ya se ha roto, sin repetir la caída ni mostrar el cartel antes de la familia.
- **Intro tipo cómic**: burbujas limitadas al viewport y separadas si se solapan, protagonistas más proporcionados en móviles y dos nuevos gags.
- **Protección**: cache/HTML ohana-301, 10 personajes/5 formas, multijugador SME/Dino/Cuerno sin tocar, contratos QA nuevos y adaptados.
- **Estado: PR candidata**. Publicar solo al pasar Node, Browser E2E, Multiplayer, Visual Matrix, Release Gate y Pages.

## 09/10/2026 · OHANA V100 · diez héroes, diez celebraciones · ohana-300

- Retrato final con diez coreografías deterministas y personales; no se multiplica el número de dibujos, las hitboxes ni el coste de la simulación.
- El héroe elegido mantiene su pose y el modo movimiento reducido dispone de retrato estable. V99 evita que aparezca el cartel prematuramente.
- Integra V93 Cuerno, V94 director de enemigos, V95 Reina/cooperativo, V96 móvil, V97 accesibilidad y V98 rendimiento.
- **Estado: candidata**. Se declarará publicada únicamente al superar Node, Browser, Multiplayer, Visual, Release Gate y Pages.


## 09/10/2026 · OHANA V99 · el cartel espera al final · ohana-299

- Tarjeta de resultados y acciones inertes durante el film: solo aparecen al completar los 14,5 segundos; el botón de salto mantiene acceso a quien lo necesite.
- Sin línea horizontal decorativa atravesando el cielo del selector. Se conservan efectos, trama, héroes y fixes V93–V98.
- Contratos regresión heredados actualizados para la nueva duración. Release candidata hasta CI y Pages.


## 09/10/2026 · OHANA V98 · Canvas eficiente · ohana-298

- Orbes, corazones, enemigos no-jefe, proyectiles y fantasmas fuera del viewport se omiten únicamente en el dibujo, nunca en física o multiplayer.
- Se mantienen las señales de amenaza globales, los relojes de Reina, el acceso móvil y los eventos ARIA de V97.
- Margen conservador de 192px con pruebas. Candidata CI/Visual/Release Gate/Pages.


## 09/10/2026 · OHANA V97 · narración puntual accesible · ohana-297

- Lector de pantalla: evolución, fase de la Reina y alertas de salud con histéresis; sin 60 anuncios/s.
- HUD con región ARIA discreta y forced colors nativos. Conserva los controles V96 y los módulos de enemigos/cooperativo V95.
- Candidata a release sujeta a CI y Pages.


## 09/10/2026 · OHANA V96 · controles táctiles adaptativos · ohana-296

- Diseño táctil para 320–420 px en vertical y 450 px de altura en apaisado, con separación real entre poderes, movimiento y salto.
- Mantiene botones E/J/K/L/U, safe areas, foco visible y movimiento reducido sin cambiar bindings ni física.
- Se preservan los avisos de Reina, el director global y el cooperativo estable de V95. Candidata CI/Visual/Release Gate/Pages.


## 09/10/2026 · OHANA · CONCURSO SME · RITUALES DÚO

- Nuevos **diez santuarios de cooperación**, uno por mundo: dos placas en lugares físicos distintos que requieren a los dos jugadores simultáneamente durante al menos 1,2 segundos. No se pueden activar en solitario.
- **Validación en Netlify:** el servidor comprueba dos jugadores conectados, vivos, en la misma sala, posiciones recientes y placas diferentes. Estado de logros por sala compartido, recuperable al reconectar e imposible de repetir para acumular curación.
- **Recompensa:** un vínculo de energía OHANA que cura hasta 15 puntos a cada jugador cuando recibe la confirmación del servidor. Las placas y el resultado se dibujan con Canvas limitado y accesible a movimiento reducido.
- **Contrato multijugador original:** no se cambia la progresión de campaña, las físicas ni las estadísticas de personajes; los santuarios son opcionales y no bloquean puertas.
- **Compatibilidad:** nuevas pruebas de escenarios negativos, 10 salas, continuidad, mensajes, Canvas, cola de señales y precaché offline. Preparado como PR de concurso independiente para coordinar el orden de versiones hasta V100.

## 09/10/2026 · OHANA V95 · cooperativo estable y avisos precisos · ohana-295

- Los cuatro indicadores de intención de la Reina se suman a la señalización global e índice espacial V94, sin alterar el director ni las hitboxes.
- Cooperativo con predicción limitada, sin carreras fantasma tras pérdida de paquetes, etiqueta «SEÑAL RETRASADA» y recuperación automática.
- Se preservan todos los archivos y tests del V94 publicado. Release candidata sujeta a Node, navegador, multijugador, visual y Release Gate.

## 09/10/2026 · OHANA V94 · ENEMIGOS LEGIBLES Y ESTABILIDAD GLOBAL · ohana-294

- Los diez biomas comparten un **indicador contextual de amenaza**: solo los tres rivales prioritarios muestran señales sobre la cabeza; el aviso de ataque real queda claramente distinguido del mero permiso de ataque.
- **Rendimiento del director de enemigos**: búsqueda espacial por celdas para grupos grandes (>12), con distancias euclídeas exactas. Combate, daño, hitboxes, IA, agresividad y presupuestos de ataques quedan idénticos.
- Canvas sin efectos persistentes, sin temporizadores, sin RNG y compatible con movimiento reducido; oculta enemigos fuera de cámara y no interfiere en el jefe ni el final.
- Pruebas de vecindad, comportamiento, accesibilidad, señales, precaché y contratos de V93 en preparación.
- `ROADMAP_V100.md` fija los criterios de salida de V95 a V100. Las fases CI + Browser + Multiplayer + Visual + Release Gate son obligatorias antes del merge.

## 09/10/2026 · OHANA V93 · CUERNO · METAMORFOSIS COMPLETA · ohana-293

- Cuatro rituales de transición, sincronizados con la cinemática de evolución: cuerno vivo que abraza su futura cara, nacimiento de cuatro patas, dos alas con plumas y Aurora final con siete arcos y cuernos nacarados.
- Nuevo módulo determinista `systems/cuerno-v93-metamorphosis.js`, integrado en `systems/evo-cinema.js` y precacheado para jugar sin conexión. Cuerno mantiene silueta propia y movimiento reducido.
- Se conservan los contratos mecánicos y visuales de Dino V90 y Cuerno V92, sin nuevas hitboxes ni cambios en el motor cooperativo.
- `index.html` y `sw.js` sincronizados a la caché `ohana-293`. La release requiere Node, Browser E2E, Multiplayer E2E, Visual y `release:check`.

## 09/10/2026 · OHANA V92 · CUERNO: RESONANCIA PRISMÁTICA Y CONTACTO REAL · ohana-292

- **K, contacto físico entre fotogramas:** la estela arcoíris ahora reconoce a enemigos rápidos que cruzan el camino entre actualizaciones. La comprobación usa el segmento de movimiento enemigo contra hasta 32 puntos de la cinta, con un límite de desplazamiento de 180 px para impedir impactos falsos por teletransportes. El daño, duración de 600 frames y máximo dos estelas permanecen intactos.
- **L, interacción auténtica K→L:** al alcanzar con la onda Iris a un enemigo previamente encantado por K aparece una resonancia de **siete cuernitos** alrededor del enemigo y el texto `✦ PRISMA`. Recibe un pequeño aturdimiento visualmente legible; **sin daño adicional**. Máximo cinco resonancias por lanzamiento de L.
- **Arte:** trazos nacarados, anillo ovalado y animaciones puramente deterministas, sin PNG, sin partículas dinámicas ni filtros costosos; admite movimiento reducido.
- **Aislamiento:** nueva geometría en `systems/cuerno-v92-resonance.js` y pruebas `tests/cuerno-v92-resonance.test.js`. No cambia el dibujo ni la física de Dino V90, tampoco carrusel, jefes ni la U.
- **Offline:** `index.html` y `sw.js` sincronizados a `ohana-292`, nuevo módulo registrado en precaché.
- **Release Gate:** pruebas Node, Browser E2E, Multiplayer E2E, regresión visual, release y después GitHub Pages.

## 09/10/2026 · OHANA V91 · CUERNO · MAGIA CON SIGNIFICADO · ohana-291

- K: huellas de cascos nacaradas en el arcoíris, como máximo siete por estela; conservan los 10 segundos y dos rastros simultáneos.
- Encantamiento: el enemigo ahora muestra un aro de cuenta atrás para distinguir el daño de fantasía del resto del combate. Sin más ticks de daño ni estados nuevos.
- L: siete cuernos curvos recorren el radio REAL de la onda de impacto, manteniendo los tres arcos iris y una única hitbox.
- Geometría aislada en `systems/cuerno-v91-illusions.js`, 7 colores, soporte movimiento reducido y límites estrictos de trazos.
- Pruebas de forma, límites de dibujo, duración del estado y precaché `ohana-291`. Dino V90 no se modifica.

## 09/10/2026 · V90 · DINO: RODILLO VIVO Y FÓSILES LEGIBLES · ohana-290

- K: nueva bola de ocho placas, ojos y sonrisa, con giro adaptado a movimiento reducido.
- L y U: preavisos fósiles que muestran exactamente dónde caerá cada proyectil, con un marcador de avance creciente.
- Refactor visual independiente en `systems/dino-stagecraft.js`, sin aumentar daño, hitboxes ni cargas multijugador.
- Test Canvas y precaché `ohana-290`. CI + E2E + Visual + Release Gate obligatorios.

## 08/10/2026 · OHANA V89 · COOPERATIVO RESILIENTE + GUARDADO · ohana-289

- Se elimina el reintento instantáneo infinito de las mutaciones de red: reintentos controlados de 200–3600 ms desde el tick normal; señales importantes esperan sin crear microtareas sin límite.
- El estado online indica reconexión/recuperación y se reinician las colas y deduplicadores al comenzar una nueva sesión.
- Interpolación J2 corregida: posición y tiempo previos se capturan ANTES del nuevo paquete. Cambios de sala/teletransportes se sitúan sin surcar todo el escenario.
- La progresión del ritual de las tres brasas se guarda de forma compatible con el save v2; la carga parcial no se preserva ni permite explotar recompensas.
- Tests de red determinista y guardado más matriz CI/Browser/Multiplayer/Visual/Release Gate obligatoria antes de merge.

## 08/10/2026 · OHANA V88 · RITO DEL DRAGÓN · ohana-288

- Las tres brasas ahora se **canalizan en orden** Aliento → Batida → Ascenso: se necesita mantener proximidad durante 30 fotogramas por brasa. Alejarse reinicia solo la carga actual.
- El lienzo dibuja un aro de progreso 0–100%, indica qué brasa sigue y el rito es viable para los 10 personajes.
- Salir temporalmente de la Caldera ya no reinicia sus brasas; iniciar nueva partida sí. Recompensa única por sesión y sin bloqueos incompatibles con multiplayer.
- Tests de lógica y E2E del recorrido actualizados, cache `ohana-288`.

## 08/10/2026 · OHANA V87 · SANTUARIO DEL DRAGÓN + U IMPACTO EN VIVO · ohana-287

- La Caldera incluye tres Brasas del Dragón colocadas a distintas alturas. Al tocarlas se despiertan; la tercera concede cura limitada y puntuación. Sigue siendo opcional: nunca bloquea una puerta por estado no sincronizado en multijugador.
- Las brazas son Canvas vectorial y una enorme silueta de alas en el fondo. No se introducen sprites PNG ni efectos incontrolados.
- Durante las U, la escena cinematográfica muestra una ventana acotada del combate real, sin crear otro bucle ni modificar el estado de juego; se omite con movimiento reducido.
- Nuevos tests de geometría, progresión, estabilidad y precaché de la versión `ohana-287`. Mantiene el lanzamiento solo tras Browser/Multiplayer/Visual/Release Gate.

## 08/10/2026 · V86 · EL CIELO VUELVE A SER CIELO · ohana-286

- Intro: marca OHANA central, el reparto original sigue jugando y Cuerno bebé recobra proporción.
- Atrium: sin cables entre retratos, ni efectos sobre la intro. Se conservan chispas y reacciones.
- Playa: fuera palmeras flotantes; quedan costas, islas, espuma, conchas y rocas.
- Refactor: las 30 definiciones de habilidades salen de abilities.js a systems/ability-catalog.js. API inalterada.
- Las U ganan cuatro o cinco actos visibles con duración propia de 4.8 a 6.3 s. La versión de movimiento reducido dura 1.2 s. Sin cambiar daño, cooldown ni desplazamiento.
- El Nido tras la muerte de la Reina ya no mantiene el boss ni un círculo amarillo: se abre una grieta alada luminosa con fragmentos. Se conserva el final de 12 segundos y sus resultados.
- Entrega sujeta a Unit/Browser/Multiplayer/Visual/Release Gate.

## 08/10/2026 · OHANA V85 · DESCENSO SIN REBOTE · ohana-285

**Base:** Cuerno V84 fusionado (`795cd4b2`). **Ruta a V100:** [V100-ROADMAP.md](V100-ROADMAP.md).

- Flecha abajo / S sobre una plataforma fina: la atraviesa con colisión selectiva real durante todos los subpasos y frames necesarios.
- El rescate de caídas no reposa al héroe sobre esa misma plataforma: recuerda exactamente la superficie ignorada hasta salir, saltar por encima o aterrizar debajo.
- Los bloques sólidos y las plataformas más bajas mantienen intacta su colisión. Nada cambia en Dino, Cuerno, J/K/L/U o dificultad.
- Módulo de físicas aislado `engine/platform-drop.js` y pruebas `tests/v85-platform-drop.test.js` (física, subpasos, rescate, suelo sólido, reinicio).
- Precaché `ohana-285`. CI completo (Node + Browser E2E + Multiplayer E2E + Visual Regression + release:check) obligatorio antes de merge/Pages.

## 08/10/2026 · CUERNO V84 · ARCOÍRIS VIVO Y SIETE CUERNOS

**Base:** Dino V83 `e051b357` publicado. **Versión de caché:** `ohana-284`.

- **K Galope encantado:** conserva el galope, choque con muros y los cuatro lazos de movimiento originales. Añade una cinta arcoíris física y persistente **600 frames ≈ 10 segundos después de terminar K**. 7 franjas suaves, reflejos nacarados limitados y hasta 32 puntos por senda. Como máximo dos cintas simultáneas; volver a lanzar K nunca hace que la cinta anterior siga al personaje.
- **Fantasía venenosa:** al rozar la cinta, los enemigos quedan encantados. Efecto visual de tres estrellas sobre su cabeza y daño progresivo cada 30 ticks (≈ 0,5 s); el estado permanece 90 frames tras el último contacto y expira por sí mismo. Un único reloj por enemigo impide acumular daño descontrolado al superponer cintas. Jefe recibe el balance general de daño a jefes; no se altera su IA.
- **L Corona de los Siete Cuernos:** mantiene el único `irisHalo` con su onda y daño anteriores. Como puesta en escena se añade un effecto `cuernoPrismCrown` de 68 frames: 7 cuernos curvos de nácar, sus espirales y tres arcos de siete colores. La corona no genera hitboxes ni daños adicionales.
- **Rendimiento y seguridad:** toda la geometría, el contacto y la cadencia del veneno están en `systems/cuerno-fantasy.js`. `systems/abilities.js` permanece bajo su límite estricto de 135 KB y sin tocar arte de Dino, física de ninguno, carrusel ni cinemáticas globales.
- **QA:** `tests/cuerno-v84-fantasy.test.js` cubre 10 s, 7 colores, contacto real, daño progresivo, K consecutivas, geometría reducida, L visual y caducidad. La matriz visual de Chromium incorpora K persistente y L de cuernos.
- **Offline:** `index.html` y `sw.js` usan `ohana-284`; el nuevo módulo se incorpora a la precaché.

**Contrato:** Node, Browser E2E, Multiplayer E2E, Visual Regression y Release Gate antes de merge, y GitHub Pages después. No publicar si falla alguno.

## 08/10/2026 · DINO V83 · ANATOMÍA AÉREA Y ARTICULACIONES

**Base:** OHANA V82 `ba8b0b5f` publicado. **Caché:** `ohana-283`.

- Cinco evoluciones: salto y caída comparten una pose suave gobernada por la velocidad vertical normalizada. En el ápice (`vy=0`) no se produce un cambio brusco de postura, cabeza, cola, patas ni brazos.
- Uniones de cadera y hombro en las formas Dino Joven, Pico, Rex y Coloso: pliegues del mismo color del cuerpo y sin contorno duro sobre el nacimiento de las extremidades, manteniendo los volúmenes de cada evolución.
- Bebé F0 conserva su casco; el rodillo de K continúa siendo una esfera compacta, sin articulaciones de pie añadidas mientras rueda.
- Función pura `dinoAirbornePose`, determinista, acotada, sin RNG, sin timers ni cambios de física/hitbox.
- `tests/dino-v83-airborne-joints.test.js` revisa continuidad real del dibujo, límites de anatomía, cadera/hombro y K; `tests/browser/visual-regression.mjs` añade una captura 5×3 con el renderizador Canvas auténtico.
- Sin cambios en los archivos de Cuerno, carrusel, motor de rendimiento, combate J/K/L/U ni balance.

**Contrato de fusión:** Node, Browser E2E, Multiplayer E2E, matriz visual y Release Gate, y publicación de GitHub Pages sobre el nuevo `main` tras fusionar.

## 08/10/2026 · OHANA V82 · OPTIMIZACIÓN DE SESIONES LARGAS Y ÚLTIMO CINE

**Base:** `main` tras integrar V81 rendimiento y la anatomía de Dino y Cuerno, commit `4c2ec0b3`. Versión de caché `ohana-282`.

### Problemas corregidos
- El bucle de efectos del Atrium solicitaba fotogramas constantemente aunque la pestaña estuviera oculta o el juego activo, aun sin pintar nada. V82 **detiene el propio bucle** y lo reinicia solo al volver al menú o hacerse visible la pestaña.
- Cada fotograma de Atrium calculaba repetidamente la posición de las tarjetas al dibujar enlaces, héroes y estelas. Ahora utiliza **una lista de centros compartida por fotograma**, manteniendo el efecto y reduciendo lecturas de geometría.
- Los retratos del selector reescribían atributos DOM `data-evo`, `data-fit-scale`, `data-fit-envelope` y estados de Cuerno/Stitcho en cada cuadro, incluso si el dibujo era el único cambio. Ahora se actualizan **solo al variar realmente la forma, encaje o pose**, sin reducir su frecuencia de renderizado.
- El diálogo del final reutilizaba el mismo nodo y acumulaba escuchas de teclado si se saltaba la película con ratón. El manejador se reemplaza por película y no intercepta teclas cuando ya se muestran resultados. Además, Escape en captura global tenía prioridad indebida sobre la película: ahora, si el final está ejecutándose, el motor envía Escape directamente al botón de resultados antes de considerar la pausa, sin cambiar física, combate ni habilidades.
- La cinemática adapta la resolución del lienzo a rotaciones/cambios de ventana y elimina el listener de redimensionamiento al terminar. Conserva los **12 segundos** de reunión, el salto y el modo de movimiento reducido.

**QA V82:** pruebas unitarias específicas y regresión de navegador con dos victorias sucesivas (Kilo y Cuerno) y salto por teclado. Mantiene Node, Browser E2E, Multiplayer E2E, matriz visual y Release Gate. La publicación queda bloqueada hasta que todo pase.

**Alcance:** infraestructura compartida, sin cambios en `characters/art/dino.js`, `characters/art/cuerno.js`, J/K/L/U, física ni hitboxes. Dino puede continuar tras merge/deploy.

## 08/10/2026 · V81 · ENTREGADA DINO + CUERNO / CACHÉ OHANA-281

**Estado:** fusionadas V81 rendimiento (PR #212) y V81 anatomía Dino/Cuerno (PR #211) en el mismo `main`, commit `cbef5e6b`. La actualización `ohana-281` invalida el caché anterior `ohana-280` después de publicar las nuevas formas y movimientos, sin alterar los archivos del juego. `sw.js`, `index.html` y sus pruebas usan la misma versión. Este lanzamiento sigue condicionado al Release Gate completo.

## 08/10/2026 · V81 · PERFORMANCE ARCHITECTURE / VICTORY REUNION

**Base de integración:** `be8070e3` (V80 publicada con Dino y Cuerno V79); caché `ohana-280`. Cambios de infraestructura/selector/fin exclusivamente. Sin editar `characters/art/dino.js` ni `characters/art/cuerno.js`.

### Corrección de una regresión real de V80
El final de `title-stage.css` volvía a activar filtros CSS `drop-shadow`, `saturate` y `brightness` sobre los Canvas de retratos, y presentaba cinco tarjetas en CSS aunque `title.js` solo dibujaba y exponía tres al lector de pantalla. El código V80 funcionaba, pero las reglas antiguas posteriores ganaban la cascada `!important`.

### V81
- Contrato de **tres tarjetas reales** en JS, CSS, teclado y ARIA; sin dos retratos fantasma invisibles para el renderizador, pero visibles para CSS.
- Orden CSS explícito al final de la hoja; ninguna capa `drop-shadow` sobre Canvas animado ni filtros en tarjetas. Se conservan los focos radiales y el diseño dimensional.
- Menos capas GPU: `will-change` solo para el protagonista y dos vecinos. Transiciones de posición/opacidad de coste acotado y movimiento reducido sin animaciones.
- Buffer de los siete Canvas ocultos reducido a 1x1 al salir de la selección; se vuelve a crear en la entrada, sin eliminar el nodo/las pruebas de personaje. Los laterales emplean DPR 1, protagonista conserva su calidad V80.
- Cinemática final con **12.0 s** y plano familiar sostenido antes de resultados. La tipografía entra antes del último tramo y permanece visible; el botón de omisión y reducción de movimiento (1.6 s) permanecen.
- Nuevo límite opcional de DPR en `fullCanvas`: 1.2 para el final, sin modificar la resolución de la evolución ni las supremas de Dino/Cuerno.
- Browser E2E real recorre diez personajes y verifica CSS calculado, buffers ocultos, Canvas central y coincidencia de accesibilidad. Visual regression valida las tres tarjetas.
- Tests antiguos adaptados al comportamiento nuevo, manteniendo todas las verificaciones estructurales de cinemática y release.

**Contrato de publicación:** Node, Browser E2E, Multiplayer E2E, Visual Regression, Release Gate y Pages, sin excepciones.

## 08/10/2026 · OHANA V80 · RENDIMIENTO DEL CARRUSEL Y EPÍLOGO

**Base:** main con Dino y Cuerno V79 juntos (`8d15da20`). Caché nueva: `ohana-279`. Línea de trabajo de rendimiento compartido, sin tocar las ramas de personajes.

- **Tres tarjetas de verdad:** el selector hace accesibles solo protagonista y dos vecinos, igual que su representación visual.
- **Lienzos:** protagonista a 24 fps, vistas previas laterales a una frecuencia máxima aproximada de 8 fps y refresco inmediato tras cambiar de personaje. `ResizeObserver` invalida las dimensiones del lienzo sin forzar mediciones de layout en cada cuadro.
- **Menos escritura en DOM:** nombre de forma e indicadores de evolución se actualizan cuando cambian forma o selección, no en cada fotograma.
- **Fondo más ligero:** animación procedural a ~13 fps, con DPR máximo de 1.12–1.25 para evitar repintados gigantes. La mezcla de escenarios mantiene una transición de ritmo equivalente.
- **Filtros:** retirados drop-shadow sobre Canvas y saturación/brillo de las tarjetas laterales, que obligaban a compositar imágenes animadas completas.
- **Visibilidad:** bucles de portada dejan de dibujar en pestañas ocultas y se reanudan al regresar.
- **Final más cinematográfico:** pasa de 7.4 a 10.2 segundos. La familia entra antes del plano general y el gran titular se reserva para el 88–97% de la escena, tras la reunión. El cartel de resultados permanece oculto hasta completar la secuencia, con salto manual y movimiento reducido a 1.6 segundos.
- **Fotogramas de la cinemática:** 24 fps como máximo aunque los 10 personajes se dibujen juntos. La progresión se basa en tiempo transcurrido real.
- **Seguridad:** tests específicos, CI de Node, E2E, multijugador, regresión visual y Release Gate. Sin modificaciones de arte, habilidades, físicas o hitboxes de Dino ni Cuerno.

**Publicación condicionada a pruebas completas en verde.**

## 08/10/2026 · CUERNO V79 · ESPIRAL VERDADERA

**Base:** main con Cuerno V78 y Dino V76/V77; caché `ohana-278`.

- Potro Iris y Unicornio Estelar dejan atrás el zigzag afilado: el cuerno ahora tiene silueta cónica orgánica, cinco estrías nacaradas recortadas dentro del volumen y un único reflejo longitudinal. Cuernín y Destello conservan su pequeña espiral original; Unicornio Negro conserva su corona de obsidiana y marfil.
- El módulo de arte de Cuerno lee la preferencia `prefers-reduced-motion` mediante un solo MediaQueryList de estado vivo. El galope, la melena, la cola y las alas del V78 pueden adaptar su movimiento sin cambiar a otros personajes ni añadir temporizadores.
- Contrato de Canvas, articulación de cuatro patas, cinco formas, determinismo, equilibrio de contextos y límites validados en Node. Ninguna modificación en Dino, físicas, colisiones ni habilidades.

**No publicar sin quality completo.**

## 08/10/2026 · DINO V78 · MEJORAS DE SENSACIÓN DE COMBATE

**Rama aislada:** `feat/dino-v78-combat-feel-20261008`. **Base:** OHANA V77 publicado; Cuerno es propiedad de su desarrollo paralelo. **Cache propuesta:** `ohana-277`.

- **J · Mocosaurio:** anticipación acotada de enemigos que se desplazan en horizontal o vertical; trayectoria curvada sin teletransporte. Al chocar contra una pared hace exactamente un «boing» con partículas y aro dorado y rebota hacia atrás; si vuelve a chocar, hace un único «splat» y desaparece. Las trazas siguen limitadas a 7 puntos (3 con movimiento reducido).
- **K · Dino Rodillo:** choque frontal contra paredes con frenado físico y ligero rebote hacia atrás. Una onda de alcance muy corto puede impactar una sola vez a enemigos pegados al muro. Retroceso, polvo ajustado a reduced-motion y el mensaje «¡BOING!». Sin daño lejano ni bucles de impactos.
- **L · Extinción:** los meteoritos anticipan un máximo de 68 px del movimiento del objetivo durante su caída. Las marcas proyectan la posición prevista de impacto, siguen buscando la plataforma real bajo el objetivo y el marcador es más legible en pantalla.
- **U · Corazón de Coloso:** los cometas fósiles también consideran de forma limitada el movimiento del objetivo (máximo 52 px), con los mismos límites de daño y número de efectos. Se mantiene la película de cinco actos.
- **Arquitectura:** únicamente `systems/dino-combat.js` y el tramo del rodillo en `systems/abilities.js`, test independiente `tests/dino-v78-combat-feel.test.js` y versión offline `ohana-277`. Los archivos propios de Cuerno no cambian.
- **Pruebas:** rebote finito J, seguimiento predictivo, marcador L/U con plataforma, máximo de meteoritos y choque K con daño solo local y una activación.

**Fusionar únicamente con OHANA CI y quality completos: Unit, Browser E2E, Multiplayer E2E, Visual Regression y Release Gate.**


## 08/10/2026 · CUERNO V78 · GALOPAR CON EL ALMA

**Base:** main con Cuerno V75 y Dino V76/V77, caché de publicación `ohana-276`. Trabajo aislado en Cuerno: sin tocar arte, ataques ni lógica de Dino, ni alterar físicas, velocidad, salto o hitboxes.

- **Canon:** Cuernín sigue siendo solo un cuerno; Destello solo cuerno + esfera. Potro Iris, Estelar y Unicornio Negro conservan exactamente cuatro patas, y las dos formas finales sus alas.
- **Galope compartido:** una función pura articula fases independientes de los cuatro cascos, rodillas, recorrido de zancada y recogida durante el salto.
- **Melena viva:** mechones que responden a ritmo, velocidad y suspensión en lugar de animaciones aisladas por evolución.
- **Accesibilidad y rendimiento:** respuesta compatible con movimiento reducido; todas las oscilaciones están acotadas. Sin temporizadores, PNG, VFX persistentes ni estados globales nuevos.
- **Calidad:** una nueva batería comprueba las cinco formas, siete estados, determinismo, articulación y cierre de Canvas. Las protecciones y hechizos J/K/L/U anteriores permanecen.

**Condición de publicación:** Node + Browser E2E + Multiplayer E2E + regresión visual + Release Gate en verde.

## 08/10/2026 · DINO V77 · U «CORAZÓN DE COLOSO»

**Rama de capítulo:** `feat/dino-v77-colossus-u-20261008`, derivada de la V76 de Dino. La U se publica **después** de integrar la PR #203; no se modifica a Cuerno ni se sobreescribe main. **Caché prevista:** `ohana-275`.

### Cinematografía de cinco actos
1. **LATIDO:** la tierra vibra y aparecen dos ojos diminutos.
2. **DESPERTAR:** Dino se engrandece y se levantan columnas de piedra como una armadura viva.
3. **FRACTURA:** dos grietas avanzan desde su cuerpo mientras el escenario responde.
4. **COMETAS FÓSILES:** cinco rocas luminosas cruzan el aire, con trayectorias y aviso de impacto.
5. **CORAZÓN:** una pequeña estrella tropieza con el Coloso; aparece un corazón luminoso y la escena termina de forma tierna, no con un flash cegador.

La película se dibuja con Canvas procedural y tiene función `dinoColossusStage(k)` pura para reproducción reproducible y contrato de browser. Duración 3.22 s en animación normal y accesibilidad reduced-motion sin vibración excesiva.

### Mecánica U renovada, compatible con sus poderes J/K/L
- Se mantiene el identificador `impact`, la U de la tecla 3, su cooldown, el impacto inicial y el especial **Modo Coloso**.
- **260 ticks reales** de protección, armadura y aura corporal; se evita que un temporizador termine prematuramente dejando otro colgado.
- Pulsos sísmicos periódicos de daño moderado en alcance limitado, sin repetir el antiguo campo supremo genérico de Dino, para no duplicar daño.
- Entre **3 y 8 meteoritos fósiles** como segunda fase, según evolución y `reducedMotion`: el terreno marca el destino y cada meteorito explota una vez; objetivos visibles y daño con los controles estándar frente a jefes.
- Efectos con memoria, partículas y recuentos estrictamente acotados; sin nuevas dependencias, PNG ni controles ajenos.

### QA y mantenimiento
- Módulos dedicados `systems/dino-combat.js` y `systems/dino-ultimate-film.js`.
- `systems/abilities.js` permanece bajo 135 kB.
- Pruebas de Node: cinco actos, duración, salida, U original, controles de daño, meteoritos, reducción de movimiento, equilibrio de transformaciones Canvas.
- Browser: capturas del latido, el desfile de cometas y el corazón final.
- Precarga offline completa con la versión `ohana-275`.
- **No fusionar** si falla alguna etapa de Unit, Browser E2E, Multiplayer E2E, Visual Regression o Release Gate.


## 08/10/2026 · DINO V76 · COMBATE CINEMÁTICO SIN PERDER EL PERSONAJE

**Rama compatible con Cuerno V74:** `feat/dino-v76-cinematic-combat-20261008`. **Cache:** `ohana-274`.

Dino conserva las cinco siluetas, colores, personalidad, 100 calibraciones de evolución y su habilidad U original (`impact` / Modo Coloso). Cuerno no se modifica.

- **J · Mocosaurio:** disparos vivos con ojos animados que persiguen un enemigo, cambian de objetivo cuando muere o se aleja y atraviesan su trayectoria mediante subpasos para no saltarse enemigos diminutos ni paredes estrechas. Estela acotada a 7 puntos, o 3 en reduced-motion, y explosión cómica con daño único.
- **K · Dino Rodillo:** reemplaza visualmente el mero giro del dinosaurio erguido por **una silueta circular propia**, con cola enrollada, barriga, nueve púas externas, ojos expresivos, dientes/sonrisa y armadura distinta en cada evolución. Usa el movimiento real protegido, frenando en colisiones sin modificar la hitbox.
- **L · Extinción:** preserva las dos ondas del terremoto y añade meteoritos de roca verde/dorada con impactos explosivos. Los avisos de caída se anclan al suelo debajo del enemigo y reutilizan la física validada del Dragón sin alterar su habilidad.
- **Sistema:** `systems/dino-combat.js` aislado, importado por `systems/abilities.js` sin superar presupuesto. Precache nuevo y contratos de la versión 273 actualizados. Nuevas pruebas de colisiones barridas, advertencias de meteorito y las cinco esferas articuladas.
- **QA:** las pruebas de navegador incluyen capturas separadas de J, K y L, y el multijugador espera una variación real de posición con foco explícito y ventana limitada. No cambia el juego solo para hacer pasar el test.

**Nota de integración:** se toma como base `main` después de fusionar Cuerno V74, manteniendo íntegra su evolución. No hacer merge sin CI, Browser E2E, Multiplayer, Visual Matrix y Release Gate completados.


## 08/10/2026 · V75 · CUERNO IRIS FINAL · ANATOMÍA VIVA

**Caché** `ohana-273` · Continuación sobre V74, no reinicio del personaje. El canon se mantiene: Cuernín es solo cuerno, Destello es cuerno con esfera sin patas, Potro Iris estrena cuatro patas, Estelar despliega alas y F4 es Unicornio Negro obsidiana.

- **F1:** cara esférica y cuerno nacen del mismo pivote elástico; no se anticipan orejas ni pezuñas.
- **F2:** cuatro patas con anticipación de trote y cola de cuatro cintas sujeta a la grupa. El golpe de aire no separa la cola del cuerpo.
- **F3:** alas realmente articuladas, con apertura, bisagra y aleteo según carrera, salto, victoria o hechizo; cola anclada.
- **F4:** pelaje negro obsidiana `#1b1a28`, cuello orgánico en S sin contorno rectangular, cara más definida, cuerno pulido, alas nocturnas reactivas y seis hebras de cola de movimiento limitado.
- **Animación determinista:** `cuernoTailPose` y `cuernoWingPose` mantienen posiciones acotadas sin temporizadores, asignaciones de sprites ni efectos aleatorios. En daño o derrota, alas y colas quedan inmóviles.
- **Relato unificado:** textos de las cuatro transformaciones actualizados en `characters/evolution.js` para que coincidan con lo que se ve. El nacimiento de las alas sucede en F3, no al final.
- **Compatibilidad:** Cuerno mantiene la velocidad y salto natural superiores, sus cinco formas, las cuatro habilidades J/K/L/U (incluida la U de sueño) y sus hitboxes. **Dino no se modifica.**
- **Regresión nueva:** `tests/cuerno-v75-final-anatomy.test.js` verifica cinco siluetas en ocho estados, balance de Canvas, cola limitada, alas dinámicas, esfera y cuerno unidos, textos y reposo al recibir daño. Se han eliminado expectativas de caché antigua en `tests/hardening.test.js` y `tests/michi-soul.test.js`.
- **Calidad:** 370 pruebas Node PASS, `node tests/browser/e2e.mjs` PASS, Multiplayer E2E PASS y `node tests/browser/visual-regression.mjs` PASS con 92 capturas en rama V75. La fusión requiere también `release:check` PASS y comprobación final de GitHub Pages.
- **Publicación:** `index.html` y `sw.js` comparten `ohana-273`; el historial V74/V73 se conserva debajo.

## 08/10/2026 · V75 · CUERNO · VERDADERO NEGRO, ESCALA EN CARRUSEL, CONTRASTE

**Caché:** `ohana-273`. Esta fase se basa en inspección manual de las **capturas Chromium reales** de V74, no solo en lectura de código.

- **Defecto visual grave detectado:** al cambiar de evolución, el renderizador global aplicaba una capa `#ffffff` de hasta **90%** sobre el personaje (durante el destello `evoBurst`). Como resultado, **Unicornio Negro F4 aparecía BLANCO en el carrusel durante la mayor parte de la transición**, pese a tener pelaje negro correcto dentro del código y la partida. Se reduce **solo para Cuerno** a un máximo de **7,5% de nacarado lila**. Las transiciones de los otros nueve héroes mantienen su animación original y Cuerno conserva su aura de evolución.
- **Escala corregida de verdad en portada:** el selector normalizaba *cada evolución* para llenar su espacio, con lo que F0 se veía casi tan grande como F4. El nuevo contrato `CUERNO_PORTRAIT_GROWTH=[.68,.77,.86,.94,1]` establece crecimiento visual progresivo legible y `CUERNO_PORTRAIT_ASPECT=[.66,.81,1.16,1.52,1.60]` reserva anchura real a las alas y evita recortes en móvil. Juego y hitboxes no cambian.
- **Anatomía reforzada:** F3 usa alas azul perla con contorno acero y plumas separadas del pelaje claro. En F4, un filo lunar color índigo da lectura al lomo negro contra fondos oscuros; un segundo reflejo sigue el cuello en S y la cabeza tiene borde lavanda. No aparecen rectángulos nuevos ni partículas.
- **Iluminación propia:** el óvalo de luz del retrato F4 pasa del oro intenso a un resplandor lila suave, que distingue la piel obsidiana.
- **Pruebas:** nueva regresión de proporciones de título y destello con comprobación de píxeles de screenshot, prueba de tintado máximo y permanencia de pelaje negro durante evolución, cinco formas y J/K/L/U. Se conservan todos los tests V59–V74; Quality, Browser E2E, Multiplayer E2E, Visual regression, Release Gate y Pages obligatorios.
- **Dino intacto.** La prioridad es asegurar que Cuerno se vea como el personaje solicitado en selección y en juego real.

## 08/10/2026 · V74 · CUERNO RECONSTRUCCIÓN CANÓNICA

**Caché** `ohana-272` · Rediseño ordenado por petición expresa; V73 no era la definitiva. El canon visual es obligatorio.

- **F0:** Cuernín es solo un cuerno vivo. Ojos y boca se integran en la superficie del cono, sin bola, torso, collar ni patas.
- **F1:** Destello es literalmente **el mismo cuerno con UNA cara esférica**, dos ojos y boca. **CERO patas, cuello, hocico o torso equino**. El rebote y el squash se aplican a la cabeza redonda, sin simular pasos.
- **F2:** aparece por primera vez el cuerpo de Potro Iris con **exactamente cuatro patas articuladas**. Conserva gesto, melena, hocico y salto recogido.
- **F3:** Unicornio Estelar sigue teniendo cuatro patas y ahora desarrolla **dos alas geométricas** desde la espalda; tienen plumas, transparencias y apertura dependiente de salto/cast/victoria. No se añade vuelo físico ni cambios a las físicas.
- **F4:** renace como **Unicornio Negro** (pelo obsidiana `#1b1a28`, cuello S orgánico de anchura decreciente, alas tinta nocturna, mirada lila, melena iris). Se reemplaza el contorno de cuello ancho-rectangular por curvas de Bézier cónicas que unen pecho, crin y cabeza. No cambia la inmunidad de jefes.
- **Proporciones corregidas en el origen del error:** antes Cuerno recibía un multiplicador por altura de forma, otro de evolución general y otro de `evolutionVisual`; la ampliación era acumulativa. Ahora usa `CUERNO_VISUAL_H=[118,92,91,86,82]` para compensar geometría real, con **una sola escala óptica**, compartida por juego y retratos, sin alterar la hitbox. F0 deja de ser diminuto y F4 deja de ser un gigante.
- **Conservación del juego:** Cuerno sigue siendo el más rápido y el que más alto salta de los 10 personajes en F0–F4. No se modifica J/K/L/U, incluida la U Aurora con sueño por objetivos seleccionados, cinco pulsos, inmunidad de jefes y cinemática. Se conserva el modo reduced motion.
- **QA:** revisados tests antiguos para que no exijan patas en F1 (ya prohibidas); regresión de 5 formas con conteo real de patas, presencia y ausencia de alas, color negro de F4, geometría de cuello, escalas ópticas, render Canvas balanceado, J/K/L/U y las capturas reales Chromium. Dino y multijugador sin modificación.
- No fusionar sin Node, Browser E2E, Multiplayer E2E, Visual regression matrix, Release Gate SUCCESS; luego verificar Pages y CI de main.

## 08/10/2026 · V73 · CUERNO · EDICIÓN ESTRELLA FINAL, DEDICADA A LA SOBRINA

**Caché:** `ohana-271`. Última V de Cuerno. El personaje y su evolución deben ser inolvidables, fáciles de leer y divertidos de manejar para jugar en familia; **Dino está muy avanzado y se reserva sin modificar**.

### Evoluciones y colores
- F0 Cuernín mantiene su silueta de **cuerno viviente**, F1 Destello nace con dos patas, F2 Potro Iris tiene cuatro, F3 Estelar es equino adulto y F4 Aurora despliega alas, cuatro apoyos y cabeza real.
- Las **cinco formas** llevan ahora un pequeño corazón/joya de nácar en un punto anatómico diferente. Los tonos pastel se transforman con él: rosa fresa, lila, amatista, cielo y dorado de Aurora. Son piezas de Canvas dibujadas con geometría, no PNG ni pegatinas.
- Cada forma esconde un gesto visual propio que responde a vuelo, sueño o victoria: halo curioso, orejas de Destello, herraduras de Potro, mapa estelar y corona de Aurora. El lienzo adulto tiene bordados opalescentes y alas más expresivas al lanzar poderes; todos los gestos siguen el movimiento del cuerpo.

### Personalidad, ataques y pasiva
- **Expresividad definida**: emociones puras `wonder/calm/dash/flight/focus/dream/joy/quiet`. Solo se representan cuando el personaje está activo, sin efectos alegres durante daño o muerte.
- **J · Lanza Astral** sigue perforando a tres enemigos, pero su cuerpo de nácar contiene siete filamentos iridiscentes reales; proyectil único y misma hitbox/daño.
- **K · Galope Radiante** sigue deteniéndose en las paredes y respetando el impulso; ahora deja cuatro cintas vectoriales tras sus apoyos con color vinculado a la evolución y menos sacudida.
- **L · Círculo Iris** conserva siete arcos evolutivos y daño único al alcanzar la ola. Una constelación de siete pequeñas chispas marca la cresta de la onda.
- **U · Sueño Arcoíris** preserva las cinco oleadas, la cúpula F4, el elenco de enemigos capturado al pulsar, la inmunidad de jefes y el modo movimiento reducido. La película ya dibuja símbolos de sueño solo según los objetivos reales; termina con una diadema de siete puntos y más expresividad de Aurora. Se corrige la elección del actor en la película: F0 no aparece por error como F4.
- **Pasiva permanente · Impulso innato**: sigue siendo el personaje más rápido y el que salta más alto **en las cinco evoluciones**. F4 velocidad 9.6, impulso 18.6, cuatro saltos, sin depender de J/K/L/U. Carrera y saltos dibujan chispas de un color distinto por forma, limitadas por frame; cada aterrizaje marca un único anillo de cariño. No se alteran físicas, velocidades, daño ni colisiones.

### Calidad y siguiente personaje
- Prueba V73 de cinco formas y emociones, geometría de diseño, stack Canvas, J/K/L/U y pasiva, película y cinemática, rendimiento; capturas reales adicionales de **J** y **K**, manteniendo L/U y toda la matriz anterior.
- CI Node, Browser E2E, Multiplayer E2E, Visual regression matrix, Release gate y GitHub Pages son condiciones de fusión/publicación. Presupuesto JS V70 de 3 MB permanece intacto.
- **Siguiente paso, sin anticiparlo:** Dino tendrá una revisión especial propia, centrada en el disfrute de los sobrinos, aprovechando lo ya avanzado.

## 08/10/2026 · V72 · CUERNO FORMA 4 · LA ÚLTIMA AURORA

**Caché:** `ohana-270`. Se completa específicamente **Unicornio Aurora F4** y su definitiva **U · Sueño Arcoíris** antes de dedicar una revisión adicional, orientada a niños, a Cuerno y a Dino.

- **Identidad innata verificada:** Cuerno continúa siendo más rápido y saltando más alto que los otros nueve héroes **en todas las formas**, sin K ni U. F4: velocidad `9.6`, impulso de salto `18.6`, cuatro saltos. Física, hitboxes, proyectiles, 150 ticks de U, cinco pulsos, protección y jefes inmunes se conservan.
- **La cúpula real de F4:** el campo U guarda el índice de evolución en el instante del lanzamiento. **Solo la F4** despliega una aurora panorámica de siete bandas y un filo nacarado que alcanza hasta `1.18 × diagonal` del viewport. Se dibuja detrás del personaje sin ocultar enemigos: tinte de fondo máximo 3.5%, trazos de 10–14% de opacidad, sin flashes rítmicos, objetos persistentes ni PNG.
- **Sueño con pulso reconocible:** los durmientes conservan sus sellos y hilos V71, y en Aurora F4 cada oleada de daño desencadena una ondulación sutil alrededor de cada enemigo. Reduce-motion desactiva ondulación y vaivén sin reducir daño.
- **Cuerpo y película unificados:** siete segmentos iridiscentes coronan el cuerno de F4 mientras mantiene U; la escena del último acto añade un halo marfil discreto y declara `data-cuerno-final=aurora`. Las alas y los ojos responden como antes. En formas 0–3 sigue la U V71, pero sin gigantesca cúpula F4.
- **Confort:** la U final evita sacudidas y destellos excesivos (flash 5 y shake 3 frente al estándar 20/12), dejando intactos daños y momentos de impacto para el resto del elenco.
- **Nueva regresión:** pruebas de cobertura real de pantalla F4 y exclusión de F0–3; balance Canvas, reduced-motion, identidad máxima en velocidad/salto, jefe inmune y cast-time targets. Capture real `09r-cuerno-aurora-final-u-canopy` tras la cinemática; Quality, multijugador, Release Gate y Pages obligatorios.
- **Próxima etapa separada:** revisión extra y cariñosa para la experiencia infantil con Cuerno; **Dino** queda reservado para su revisión profunda especial, pensando en los sobrinos, sin tocarlo ahora.

## 08/10/2026 · V71 · CUERNO · SUPREMA: SUEÑO ARCOÍRIS VIVO

**Caché:** `ohana-269`. Auditoría: las diez fases están implementadas; la fase 3 Potro Iris se recuperó en V63 después de la fase 4 Estelar V62. No falta ninguna fase numerada.

- **U justa:** fija en `dreamTargets` del campo temporal solo los enemigos normales visibles cuando el jugador pulsa U. Jefes y enemigos inicialmente fuera de cámara quedan inmunes; los que entran después no son ejecutados por una U antigua. Los seleccionados siguen recibiendo las cinco oleadas si la cámara se desplaza. Se conservan los cinco pulsos, la curación y el blindaje de Cuerno.
- **Magia individual:** cada enemigo realmente dormido dibuja tres arcos de iris de bajo brillo, luna de nácar, dos ojos cerrados y una pequeña z. Hasta seis hilos de aurora conectan los durmientes con el origen del hechizo. El dibujo utiliza solo Canvas y estados ya existentes, sin PNG ni objetos FX extra. Se respeta `reduceMotion`.
- **La cinemática sabe quién duerme:** se envía el recuento verdadero de objetivos al evento `ohana-supreme` y al storyboard de Cuerno. Aparecen hasta nueve estrellas según los enemigos alcanzados, no constelaciones inventadas. El resto de las supremas no cambia.
- **Pruebas nuevas:** objetivos capturados y recién llegados; objetivo que sale de cámara después del lanzamiento; jefe inmune; dibujo Canvas con conservación save/restore, act 3 ligado al recuento real y contrato de accesibilidad. Browser E2E, multijugador, regresión visual y Release Gate sin excepciones.
- Mantener presupuesto V70: límite 3 MB JS, aviso 2,4 MB; CSS, FCP y simulación controlados. Dino aún sin modificar.

## 08/10/2026 · V70 · PRESUPUESTO ADAPTATIVO PARA DINO + MULTIJUGADOR

- Se sustituye el tope rígido e histórico de `1.500.000` bytes JS por un máximo **3.000.000 bytes**, con **aviso a 2.400.000**. El nuevo contrato se centraliza en `tools/performance-budgets.mjs` para Browser E2E y Release Gate.
- Se compara tanto la **transferencia JS real en navegador** como el **tamaño estático de todo el JavaScript de producción**, que no queda oculto por Service Worker o caché caliente.
- Los demás límites siguen vigentes: CSS de 500 KB, FCP de 4 s, simulación de 1.000 ms, consola sin errores, QA de navegador, multijugador y regresión visual. No se sube el límite para disimular regresiones, sino para dar espacio consciente a Dino y a las próximas mejoras cooperativas.
- El cierre V69 de Cuerno sigue en PR #195, con caché `ohana-268`, a la espera de CI y Quality PASS antes de publicar. **Dino todavía no está modificado.**

## 08/10/2026 · V69 · CUERNO 10/10 · LA LEYENDA DEL ARCOÍRIS

**Caché:** `ohana-268` · Fase definitiva de Cuerno. Dino y Grok intactos.

- **Bug real corregido:** los gestos de victoria y la contemplación durante U estaban declarados en `cuernoSoulBeat`, pero se dibujaban con intensidad nula porque el rig solo activa `flourish` en estado `idle`. Ahora `victory` y `cast` tienen intensidad propia, sin temporizadores, y no se permite la comedia cuando Cuerno está herido o derrotado. Un gesto de victoria existe realmente en sus cinco formas.
- **Anclaje anatómico:** los gestos, la lanza, las estelas, los siete anillos y el dosel U siguen exactamente la traslación vertical y la inclinación usadas para pintar el cuerpo de Cuernín, Destello, Potro Iris, Estelar y Aurora. Un único wrapper Canvas guardado/restaurado evita magia desacoplada del cuerno en salto, trote o caída. Las geometrías y físicas no se alteran.
- **Cierre audiovisual:** F4 inclina la cabeza y el cuerpo durante una reverencia; durante U despliega alas, mira a las estrellas y crea el sueño de arcoíris sin desplazar el jugador. El criterio principal es personaje legible, menos destellos redundantes, un gag coherente por forma.
- **QA decisivo:** cinco capturas `01p-cuerno-victory-form-N` reales en navegador, forzadas únicamente bajo `TITLE_E2E`; se compara por píxeles cada victoria con su variante herida, en las cinco formas. Nuevas pruebas Node inspeccionan que el acto de victoria se dibuja con `flourish=0`, que herida/muerte no liberan magia y que el equilibrio Canvas `save/restore` se conserva en todos los estados y habilidades. Suite heredada J/K/L/U, jefes inmunes a sueño, multijugador, visual y release gate obligatoria.
- **Política de integración:** PR → CI + Quality PASS → merge → CI sobre `main` + Pages desplegado y verificado. No modificar Dino para hacer el cierre de Cuerno.

## 08/10/2026 · V68 CUERNO · MENSAJE 9/10 · EL GRAN ESPECTÁCULO

**Caché:** `ohana-267`. El gameplay y la biología ya están cerrados; esta etapa depura puesta en escena, ritmo, legibilidad y accesibilidad.

- **J/K/L/U en tres tiempos**: la magia del propio personaje ahora marca anticipación, liberación y eco visual, derivados del progreso real del casteo. J proyecta una lanza nacarada graduada; K lleva estelas de galope con recorrido variable; L abre círculos de radio creciente; U extiende un dosel que se abre antes del sueño. En F0-F4 la emisión sigue naciendo en el cuerno, no en un centro genérico de sprite. Sin alterar proyectiles, daño, movilidad ni bosses.
- **L · Círculo Iris**: conserva el radio evolutivo, la única aplicación de daño por enemigo y el baño de arcoíris a pantalla completa en la forma máxima. Reordena la presentación visual: ataque de apertura breve, cresta marfil de la ola, siete anillos finos con opacidad contenida y reducción de tinte de fondo para mantener enemigos/balas legibles.
- **U · Sueño Arcoíris**: mini-film exclusivo de cuatro actos codificados `breath → iris → dream → aurora`, sincronizados con la forma final y su cuerno. Aliento de estrellas, círculo de siete colores, cinco Z somnolientas y alba iridiscente. Aurora se eleva sutilmente sin desplazar al jugador, cambia su pose y despliega magia con su propio rig en el retrato de cine. Los efectos se dibujan **detrás** del personaje, y se respetan reduced-motion y el tiempo establecido de 2.12 s.
- Los efectos persistentes de la U en el escenario tienen transparencia y anchura reducidas; los jefes siguen inmunes al sueño y al daño, exactamente como antes.
- QA añadido: contrato de actos cinematográficos, ritmos de J/K/L/U, conteos de Canvas y estabilidad, escena real de la U en matriz visual del navegador. Tests previos de las 10 supremas, multi y release gate obligatorios para integrar.
- Dino, Grok, enemigos, hitboxes y otros héroes sin cambios funcionales.

## 08/10/2026 · V67 CUERNO · MENSAJE 8/10 · MAGIA VIVA

**Caché:** `ohana-266`. **Contrato:** 10 personajes, 5 evoluciones cada uno; Dino y Grok intactos. Sin mutar física/hitbox/boss ni J/K/L/U.

- Cada J/K/L/U nace de la punta **real** del cuerno dibujado, con su propia geometría y paleta. J proyecta una lanza de nácar; K deja cuatro cintas de galope; L origina siete anillos difuminados que se expanden desde el asta; U extiende siete caminos de sueño y pequeñas Z de luz alrededor del unicornio.
- La reacción evoluciona con Cuernín, Destello, Potro Iris, Estelar y Aurora: punta anclada a anatomía, amplitud creciente y arco/lenguaje propios, sin imágenes ni generadores de partículas.
- La forma F4 coordina alas y expresión: despliega completamente en U, casi por completo en L y cierra los ojos serenamente durante el sueño, manteniendo sus cinco formas previas, animaciones cómicas y el animal legible.
- Tras U, la aura de sueño local perdura discretamente durante el temporizador ya existente y se apaga automáticamente. No genera nuevas acciones, no reejecuta daño y no altera dirección ni salto; la inmunidad absoluta de jefes y el daño progresivo de la U siguen siendo responsabilidad exclusiva de `systems/abilities.js`.
- `cuernoMagicPose` es un contrato puro, determinista y medible. Pruebas Node de los cuatro trazos, cinco formas, Canvas save/restore, estado herido/muerto y regresión mecánica; cuatro capturas Chromium reales J/K/L/U bajo fuerza QA exclusiva, con cache de retrato segura.
- Presupuesto JS: compactación exclusivamente de indentación en tres assets sin backticks ni cambios semánticos. CI Node, E2E navegador y multijugador, regresión visual y release gate obligatorio antes de merge.

## 08/10/2026 · V66 CUERNO · MENSAJE 7/10 · ALMA DE UNICORNIO

**Caché:** `ohana-265`. **Contrato:** 10 personajes / 5 formas, Dino y Grok intactos. Fases anteriores, Círculo Iris L y Sueño Arcoíris U preservados.

- Cuerno tiene ahora pantomimas individuales en Canvas, con origen en los estados reales del rig: F0 Cuernín curioso y juguetón; F1 Destello tímido; F2 Potro Iris que hace cabriolas; F3 Unicornio Estelar que contempla constelaciones; F4 Unicornio Aurora que estornuda nácar o se inclina majestuosamente.
- Seis secuencias visuales reutilizables pero con identidad por etapa: `curious`, `shy`, `prance`, `stargaze`, `sneeze`, `bow`. Controles del rig `idle`, `victory`, y casteo U, pulsos `flourish` periódicos y `flourishN`, sin RNG/temporizadores/recursos externos. La forma final cierra los ojos al estornudar o saludar e inclina su anatomía real; el potro recoge los cascos al jugar.
- El carrusel de personajes incorpora una prueba visual forzada no productiva, con seis capturas PNG en navegador real y control de `dataset.cuernoBeat`/cache render. Se respetan el tiempo de animación, el contorno del personaje y el dibujo de rostro.
- Cobertura específica Node de comportamientos, silencio en combate o herida, estados de victoria y U, determinismo de píxeles por estados y equilibrio `ctx.save/restore`. No se modifica física, hitboxes, cifras, enemigos ni otros personajes.
- Ajuste exclusivamente de sangría en `characters/draw.js` y `characters/art/pizza.js` para respetar el límite de JavaScript de 1.5 MB, sin modificar su ejecución. Calidad Node/Chromium/Firefox/Safari donde corresponda, multiplayer, visual y release gate.

## 08/10/2026 · V65 CUERNO · MENSAJE 6/10 · CÍRCULO IRIS Y SUEÑO ARCOÍRIS

**Caché:** `ohana-264`. **Contrato:** 10 personajes / 5 formas, Dino y Grok sin cambios.

- **L · Círculo Iris**: ya no son siete bolas rectas; emite un arcoíris circular difuminado que crece y alcanza enemigos una vez por ola. Radios dependientes de evolución: 170, 260, 400, 610 y diagonal de pantalla ×1.12 en F4. El arcoíris F4 cubre visualmente todo el viewport con un gradiente suave y siete anillos, sin estrobos ni efectos sin límite.
- **U · Sueño Arcoíris**: todos los enemigos normales visibles entran en sueño (stun) y reciben cinco pulsos progresivos hasta quedar derrotados. Los jefes son inmunes a este efecto: ni dormidos ni dañados. Fuera de pantalla no hay ejecución global invisible. La U mantiene su protección y curación existentes.
- **J · Lanza astral**: una forma nacarada afilada y perforante en Canvas sustituye la bola genérica. **K · Galope radiante**: embestida con cuatro apoyos, estela de menor frecuencia y parada en el borde. Sin nuevo movimiento involuntario al pulsar U.
- Storyboard U más lento y calmado, símbolos de sueño y lluvia de luz circular; nombre y copy de poderes adaptados.
- Tests Node reales de física K, L por formas 0–4, sueño gradual, inmunidad absoluta del jefe y offscreen; capturas Chromium L/U en una partida real.
- Presupuesto JS de <1.5 MB protegido por compactación de sangría sin cambios semánticos en `game.js`; CI, E2E, multijugador, regresión visual y release gate obligatorios.

## 08/10/2026 · V64 CUERNO · MENSAJE 5/10 · UNICORNIO AURORA

**Caché:** `ohana-263`. **Contrato:** 10 personajes / 5 formas; Dino y la intro de Grok intactos.

- Forma final F4 independiente en Canvas. Adulto de cuerpo largo y musculatura equina, cuello elevado, hocico, orejas, cuatro patas articuladas con pezuñas y cuerno de nácar espiral. Eliminados el cuerpo esférico y las constantes antiguas sin uso.
- Alas translúcidas de aurora, cinco barbas luminosas por ala, plegadas en reposo y abiertas en saltos, hechizos y victoria. Son solo visuales: NO conceden vuelo, no cambian física, daño o colisiones.
- Siete mechones reactivos de melena, seis cintas de cola, galope de cuatro tiempos, recogida en el aire, constelación sobria y gestos de combate. Sin recursos PNG, temporizadores ni partículas persistentes.
- Velocidad 9.6, salto 18.6, cuatro saltos, J/K/L/U y pasiva intactos. Ajuste de contorno visual de retrato F4 sin modificar hitbox.
- Nuevo test Node para anatomía, alas, articulaciones, estados, determinismo, pila Canvas y estadísticas; matriz Chromium con captura exclusiva de Aurora en selector y partida. CI, E2E, multijugador y Release Gate son obligatorios.
- Optimización exclusiva de sangría de abilities.js para cumplir presupuesto real de JavaScript de 1,5 MB. Caché `ohana-263` sincronizada.

## 08/10/2026 · V63 CUERNO · MENSAJE 3/10 RECUPERADO · POTRO IRIS

**Caché:** `ohana-262`. **Contrato:** 10 personajes / 5 formas; Dino e intro de Grok intactos.

- Forma 2 reconstruida desde cero: potro de cuerpo corto, cuello, hocico, orejas y cuatro patas articuladas. No es la bola provisional ni un adulto reducido.
- Trote de cuatro tiempos, salto recogido y gestos independientes; melena de cinco mechones y cola arcoíris, cuerno nacarado, marca de iris y destellos acotados. Sin timers ni alterar hitboxes.
- Velocidad 7.4, salto 16.2 y poderes intactos. Formas 0/1/3/4 conservadas.
- Pruebas Node de anatomía, articulaciones, trote, salto, identidad, stack Canvas y rendimiento; captura F2 y prueba visual Chromium de partida real.
- Caché, HTML, Service Worker, documentación y hardening sincronizados. Continuación: 5/10 Unicornio Aurora.

## 08/10/2026 · V62 CUERNO · MENSAJE 4/10 · UNICORNIO ESTELAR

**Caché:** `ohana-261`. **Contrato:** 10 personajes / 5 formas. Dino e intro de Grok intactos.

### Evolución 3: primera forma adulta de verdad
- Forma 3 reconstruida desde cero en Canvas: lomo largo, grupa alta, pecho, cuello curvo unido al cuerpo, cabeza con hocico y orejas, melena de cinco mechones animados, cola astral, espiral de cuerno y constelación discreta en el flanco.
- Galope de cuatro tiempos: pezuñas, rodillas y patas en fases independientes; animaciones diferentes de carrera, salto, ataque, victoria, idle y florecimiento. Sin PNG, sin timers, sin FX persistentes y sin mover la hitbox.
- Legibilidad sin saturación: reflejos azules, rosas y dorados; tres líneas de velocidad ligadas a carrera, no un montón de partículas.
- **Salto de fases explícito:** las fases 1/10 y 2/10 están fusionadas; la 3/10 Potro Iris no se ha realizado todavía y no se considera terminada. La forma 2 sigue siendo el arte provisional anterior.
- Se conserva la forma 0 (cuerno mágico sin patas), la forma 1 (Destello de dos pezuñas), la velocidad 8.4 y salto 17.4 de la forma estelar, y los mismos poderes J/K/L/U.
- Tests Node instrumentan el dibujo para contar articulaciones y comprobar cuatro fases de carrera, salto, identidad, Canvas balanceado y ausencia de efectos asíncronos.
- Matriz visual Chromium: cinco formas 0-4, captura especial de Unicornio Estelar y prueba de gameplay de forma 3 con errores JS vigilados.
- Optimización solo de sangría/espacios en dos módulos para mantener el presupuesto estricto de JavaScript (1,5 MB). Caché sincronizada `ohana-261`.
- **Siguiente en orden solicitado:** 5/10 · Unicornio Aurora, diseño definitivo. **Pendiente por recuperar:** 3/10 · Potro Iris.

## 08/10/2026 · V60 CUERNO · MENSAJE 2/10 · PRIMERA METAMORFOSIS

**Caché:** `ohana-260`. **Contrato:** diez héroes / cinco formas. Dino y la intro de Grok sin modificaciones.

- **Destello · Naciente** deja de utilizar la antigua bola con cuatro patas. Tiene una silueta exclusiva Canvas: cuerpo de nácar en formación, cuello continuo, hocico, dos orejas, melena naciente, dos pezuñas animadas y cola arcoíris que aún es luz.
- El cuerno de la forma 0 sigue siendo el núcleo anatómico, ahora arraigado en la frente. La forma 1 es un ser incompleto y expresivo, no un unicornio adulto reducido de tamaño.
- Gestos propios: impulso al correr, pezuñas independientes, recogimiento en el aire, timidez al florecer y gesto de orgullo cuando descubre la punta del cuerno.
- El texto evolutivo explica exactamente lo que nace, sin adornos genéricos.
- Tests Node ejecutan `draw()` en las formas 0, 1 y 2 con un rig instrumentado. Verifican 0/2/4 patas, rostro visible, pila Canvas equilibrada y animaciones sin temporizadores ni aleatoriedad.
- Capturas Chromium para formas 0, 1, 2 y 4; nueva captura exclusiva de Destello y prueba real de juego con evolución 1, vigilando errores JS.
- No se modifican las velocidades, saltos ni ataques de V59; sigue siendo el héroe más rápido y con salto más alto.
- JavaScript optimizado exclusivamente quitando sangría redundante en dos módulos para conservar el límite de 1,5 MB sin quitar efectos.
- Siguiente: **3/10 Potro Iris**, su primera anatomía completa de cuatro patas, con galope físico legible.

## 08/10/2026 · V59 CUERNO ORIGIN · MENSAJE 1/10 · PROPOSED

**Caché:** `ohana-259`. **Contrato:** diez héroes / cinco formas. **Intro de Grok y Dino:** no modificados.

### Nueva fantasía
Cuerno comienza siendo un **cuerno viviente de unicornio**, con mirada, espiral y base de perla, SIN caballo ni piernas. Con cada etapa nace un cuerpo real hasta llegar a Unicornio Aurora. Su nacimiento es mágico, la velocidad y el salto son naturales, no un poder dependiente de K.

### Fase 1 implementada
- Nueva ilustración Canvas exclusiva de Forma 0; silueta de cuerno de nácar, no bola cuadrúpeda.
- El modo pintado también muestra el Cuerno vectorial nuevo, sin que un SVG antiguo tape el rediseño.
- Estadísticas reales por forma: velocidad [6, 6.7, 7.4, 8.4, 9.6] y salto [14.6, 15.4, 16.2, 17.4, 18.6], en todos los niveles superiores a sus compañeros.
- Pasiva `punta` conservada por compatibilidad, renombrada `Impulso innato`: velocidad y salto permanentes con estela ligera; mantiene el rebote y el puente aurora.
- Rig de movimiento con frecuencia y respuesta de carrera rápida. Historia evolutiva y cinco nombres nuevos: Semilla → Naciente → Potro Iris → Unicornio Estelar → Unicornio Aurora.
- Nuevas comprobaciones Node de velocidades y saltos, no cuatro patas en la forma inicial, y Chrome screenshot de Forma 0 y 4.
- Caché coherente `ohana-259`; no se alteran ataques J/K/L/U ni físicos de otros héroes.

### Roadmap de diez mensajes
1. **V59 Origen:** cuerno viviente, velocidad y salto innatos, base gráfica y contrato ✅
2. **V60 Naciente:** aparición orgánica del cuerpo y patas sin romper la identidad del cuerno
3. **V61 Potro Iris:** anatomía y cuatro patas legibles, locomoción expresiva
4. **V62 Unicornio Estelar:** melena, silueta, galope y carácter propio
5. **V63 Unicornio Aurora:** criatura final, majestuosa y cinematográfica, sin crecer por crecer
6. **V64 J:** disparos del cuerno con trayectorias mágicas e impactos distintos
7. **V65 K:** embestida fantasía supersónica, controlable, sin salirse de pantalla
8. **V66 L:** siete artes de luz y magia de área reconocible
9. **V67 U:** secuencia suprema original, larga, legible y espectacular
10. **V68 Cierre:** cinco formas, controles, rendimiento, navegador, balance, CI y release gate.

**Dino permanece reservado para el proyecto sorpresa final.**

## 08/10/2026 · V58 YOMI FINAL · FASE 3/3 · JUEZ DEL UMBRAL

**Caché:** `ohana-258`. **Contrato:** 10 personajes · 5 formas · 10 salas. **Dino último. Grok intro intacta.**

- **J · Sello guardián** sigue siendo un proyectil horizontal con cuenta atrás y explosión; ahora deja una marca ritual temporal en enemigos impactados.
- **K · Campanada del Umbral:** onda audiovisual circular de escenario completo que golpea y marca a todos los enemigos vivos, con daño moderado (incluidos jefes con reducción).
- **L · Mordida lunar:** anticipación frontal y cierre sincronizado; sobre un enemigo marcado inflige 1,9x y consume la marca.
- **U · Juicio del Umbral:** Cuerno entra en escena y realiza una embestida aurora que alcanza a TODOS los enemigos; daño masivo con bonus por marca y ejecución de enemigos normales debilitados. Los jefes tienen una cantidad limitada de daño y no son ejecutados automáticamente.
- Las cinco formas han dejado de ser cinco escalas del mismo farol: semilla, peregrino, guardián alado, caballero nocturno y juez de doble creciente. La expresión y el toque de campana son propios.
- Cine Yomi + Cuerno: entrada temprana, sello de luz, carga real visible y cierre del juicio. Sigue durando 3,9 s y respeta movimiento reducido.
- Pruebas de combate verifican J/K/L/U, daños en ambos lados, marcas, remates y protección de jefes; Chromium verifica el recorrido y errores de ejecución.
- Mantener presupuesto estricto de JavaScript y cache `ohana-258`.

## 08/10/2026 · V57 YOMI REBORN · FASE 2/3 · PROPOSED

**Caché:** `ohana-257`. **Contrato:** 10 personajes · 5 formas · 10 salas. Dino reservado para el último pase. Intro de Grok sin cambios.

- K **Mangas imán**: succión física solo en el abanico frontal de 210 unidades, conexión visible a cada objetivo afectado, fuerza controlada y respeto al combate de jefes.
- L **Mordida lunar**: zona de impacto frontal 120×108 visible antes de golpear, anticipación y cierre de fauces sincronizados con el daño; brazos y rostro reaccionan al golpe.
- Yomi adquiere cinco siluetas realmente diferentes: semilla de farol, caminante, guardián alado, caballero nocturno y guardián lunar de doble creciente. No son escalados del mismo cuerpo.
- U de Yomi reconstruida como **Farol → Cuerno → sello de luz → rescate**, con Cuerno realmente presente desde el primer tercio de la película y en el combate, cinco impactos como máximo y duración de 3,9 segundos.
- Todas las U normales tienen mínimo 2,65 segundos para legibilidad; `prefers-reduced-motion` conserva el modo reducido de 0,78 s. Cuerno conserva una aparición más temprana y una escala mayor en el cine.
- QA de navegador activa K/L reales, prueba el diálogo de Cuerno, valida las cinco siluetas, conserva J y revisa el presupuesto máximo de 1,5 MB de JS.
- Reducción de comentarios no ejecutables para respetar los presupuestos sin recortar habilidades. Caché `ohana-257` coordinada.

**Fase 3:** perfeccionar toda la puesta en escena de U, fidelidad visual, móvil, asistencia y cierre de Yomi.

## 08/10/2026 · V56 YOMI REBORN · FASE 1/3

**Caché:** `ohana-256`. **Contrato:** 10 personajes · 5 formas · 10 salas. **Dino:** último personaje. **Intro de Grok:** no modificada.

- Reconstrucción completa de Yomi como guardián-farol: silueta reconocible, rostro OHANA expresivo, cuerpo de papel iluminado y mangas animadas.
- Las cinco formas tienen proporciones, tocado, hombros, mangas, grietas y corona lunar progresivas. Se conserva su identidad de espíritu, ahora cálida y legible.
- Ataque **J · Sello guardián**: el talismán sale horizontalmente en dirección al enemigo, se fija y revela una cuenta atrás circular de 16 ticks antes de explotar en un radio de 72 unidades. La lógica de daño y enfriamiento se conserva.
- Arte del lanzamiento J directamente en las manos de Yomi; el ataque ya no parece una carta que sube sin propósito.
- Nueva historia evolutiva: Yomi aprende a alumbrar y proteger, no a convertirse en un monstruo desconectado del elenco.
- Tests automatizados de rig, arte, J real en navegador, cinco capturas de evolución y límites de transferencias JS.
- `ohana-256` sincronizada en Service Worker, HTML, regresiones y documentación.
- **Siguiente fase:** rediseñar habilidades K (manga de succión), L (fauces) y retroalimentación de impacto. **Fase final:** cinematografía U y auditoría integral.

## 08/10/2026 · V55 PIZZA MOLTEN SOUL PASS · PROPOSED

**Caché:** `ohana-255`. **Contrato:** 10 personajes · 5 formas · 10 salas. **Dino:** reservado para el último pase.

- Pizza: cuarta animación idle con lanzamiento y rescate de pepperoni mediante un hilo de queso, ligada a su silueta real.
- Rebote elástico: hilos de queso y anillo de impacto localizado; se mantienen físicas, colisiones y controles.
- Forma final: pulso de horno solo durante el poder L, sin ocultar el personaje.
- Suprema U HORNO REAL: bostezo → calentamiento del horno → retroceso por exceso de calor → erupción volcánica. Identificador `oven-too-hot` y duración original intactos.
- Historia evolutiva nueva hasta Pizza Volcánica, con personalidad y responsabilidad propia.
- Cinco nuevas capturas Chromium y regresiones de personalidad, rebote, cinematografía y caché.
- `ohana-255` coordinado en index.html, SW, pruebas y PROGRESS. JavaScript de Pizza optimizado antes del release.
- No se modifica intro/Atrium de Grok ni habilidades o estructuras de Dino.

## 08/10/2026 · V54 FRITA CRISPY SOUL PASS · PROPOSED

**Caché:** `ohana-254`. **Contrato:** 10 personajes · 5 formas · 10 salas. **Dino:** reservado para el último personaje.

- La cuarta microescena de espera hace malabares con sal: lanza un cristal, casi falla y lo atrapa; el efecto sigue su espina flexible.
- El resbalón lleva estela propia de kétchup y oro, sin mover hitboxes ni duplicar sprites.
- La U de Frita se organiza en cuatro escenas: patata fugitiva → captura en tenedor → remolino de kétchup → estallido crujiente.
- Evoluciones con identidad: Palito tímido, Frita surfista, Capitán Kétchup, Extra Crujiente y Frita Centella.
- Pruebas Unit y Browser/Visual capturan las cinco siluetas con comprobaciones reales de píxeles y escala.
- Se preserva el identificador `potato-catch`, la intro/Atrium coral y el comportamiento del resto de personajes.
- Contrato de assets `ohana-254` aplicado a index.html, Service Worker, tests y PROGRESS.
- QA de cierre: `node tests/browser/e2e.mjs`, `node tests/browser/visual-regression.mjs`, `release:check`.

## 08/10/2026 · V53 DRAGÓN SOLAR SOUL PASS · PROPOSED

**Caché:** `ohana-253`. **Contrato:** 10 personajes · 5 formas · 10 salas.

- Dragón es el siguiente personaje tras Michi; Dino permanece reservado para el último pase.
- Cuatro gestos de espera, incluido el estornudo que se convierte en una brasa fugitiva y el gesto de recuperar la compostura.
- Aleteo reactivo al ascenso y descenso; estelas y espiral de brasas diferentes por forma.
- Gust K, Roar L, pisadas cálidas y corona solar de Forma 5 tienen lenguaje visual propio sin alterar colisiones o daño.
- Supernova Celeste: persecución de la chispa, despegue, corona y explosión final; se conserva el identificador `tiny-sneeze`.
- La matriz visual de Chromium verifica y captura las cinco formas de Dragón además del resto del juego.
- Actualización coherente de Service Worker, index.html y pruebas a `ohana-253` para no servir arte antiguo.
- Control de release: `node tests/browser/e2e.mjs`, `node tests/browser/visual-regression.mjs` y `release:check`.

## 08/10/2026 · V52 MICHI + CACHE HARDENING

**Caché:** `ohana-252`. **Contrato:** 10 personajes · 5 formas por personaje · 10 salas.

- V50 y V51 están integradas; V52 invalida correctamente versiones antiguas en index.html y Service Worker.
- Precaché offline completo, incluido Atrium; portada coral de diez personajes mantenida sin alterar su lógica.
- Michi: zarpazos lunares, remate de victoria, Paso Sombra y Eclipse de Nueve Vidas conservados.
- Optimización de transferencia JavaScript mediante reducción de comentarios no ejecutables, sin modificar la mecánica.
- QA automatizada: `node tests/browser/e2e.mjs`, `node tests/browser/visual-regression.mjs`, `release:check`.
- Registro de propuestas PR #175 (cerrada) y PR #178 (rama limpia reconstruida sobre main).

## 08/10/2026 · V50 CHISPÍN SOUL PASS · PROPOSED

- Chispín conserva su identidad de ajolote-hurón eléctrico: branquias, cola de muelle, saltitos y sonrisa.
- Nueva cuarta microescena en idle: intenta atrapar el relámpago, recibe un calambre y transforma la descarga en un pequeño baile.
- Efectos SVG-free Canvas 2D según forma y estado: trazos violeta, huella eléctrica, Cloudstep en Trueno Gordo y corona aurora final.
- Efectos contenidos alrededor del personaje, sin temporizadores ni sistemas de partículas persistentes.
- Selector con pose de canalización y evolución con trayectoria narrativa individual.
- Escena de U: movimiento vertical más legible y evolución narrativa hacia conductor de tormentas.
- Pendiente: validación CI/browser/visual regression antes de considerar release.

## 08/10/2026 · V49 STITCHO SOUL PASS

**Caché:** `ohana-241`.

V49 inicia el pase personaje-a-personaje con Stitcho, usando a Kilo como referencia de calidad emocional pero conservando una identidad completamente distinta.

- **Personalidad:** travieso, acrobático, espacial y descarado. Su lenguaje gira alrededor de costuras, cremalleras, grietas y caos controlado.
- **Idle / flourish:** nueva cuarta microescena en la que abre una pequeña grieta, algo mira desde dentro y Stitcho reacciona con una sonrisa de pillo.
- **Selector:** coreografía propia `smirk → wall-peek → plasma-roll → claw-swipe → nebula-laugh`; Visual Regression fuerza y captura `01d-stitcho-plasma-roll`.
- **Wall-vault:** trepar y salir de pared deja una costura cian/violeta visible y el vault remata con **ZIP!**.
- **Plasma / Bola / Caos:** los FX comparten ahora puntadas y costuras, de modo que sus tres habilidades parecen parte del mismo personaje.
- **Evolución:** el motivo `seam` crece hasta una verdadera grieta/capa Nébula en Forma 5, con puntadas y apertura espacial.
- Copy de evolución reescrito para contar la progresión de Stitcho hacia Nébula.
- **U · SINGULARIDAD COSIDA:** abre una grieta, algo le devuelve la mirada, aparece un **NO.**, la cierra y convierte esa misma costura en el ataque.
- Se preservan sus mecánicas existentes: Plasma, Bola rodante, Modo caos, trepa/vault, Costura fantasma y la Suprema de atracción.
- Contrato preservado: **10 personajes · 5 formas · 10 salas**.
- Próximo personaje: **Chispín Soul Pass**.

## 08/10/2026 · V48 SUPREME CINEMA REBORN

**Caché:** `ohana-240`.

V48 dedica el sprint completo a la tecla U.

- **Diez U, diez storyboards:** la vieja plantilla compartida `idle → attack → victory` desaparece.
- **Kilo · pollen-bonk:** una mota lo golpea, la escena florece y termina en OHANA SOLAR.
- **Stitcho · rift-zipper:** abre una grieta como cremallera, reacciona y cose el espacio.
- **Chispín · overcharge:** se sobrecarga, recibe un calambre y descarga la tormenta.
- **Michi · deadpan-eclipse:** espera impasible, entra el eclipse y desaparece en sombra.
- **Dragón · tiny-sneeze:** una mini llamarada/estornudo rompe la pose solemne antes de la NOVA.
- **Dino · double-stomp:** primera pisada casi ridícula, segunda pisada rompe el mundo.
- **Frita · potato-catch:** una patata cruza la escena, la atrapa y detona la fritura.
- **Pizza · oven-too-hot:** abre el horno, hay demasiado fuego, retrocede y termina en volcán.
- **Yomi · void-looks-back:** mira al vacío, el vacío devuelve la mirada y se abre la fauce.
- **Cuerno · tiny-rainbow:** aparece un arcoíris pequeño, lo aparta y libera la aurora completa.
- Cada U tiene **cámara, gag, beat y duración propios** entre 1,5 y 1,8 s.
- **OHANA ASSIST entra físicamente en el mini-film**, no como simple etiqueta.
- El texto pasa a ser puntuación final; el personaje vuelve a ser el sujeto principal.
- `supreme.css` se simplifica: se elimina toda la plantilla obsoleta de motivos CSS.
- Se mantienen intactos daño, cooldown, identidad mecánica, combo y assist.
- Browser E2E lanza las **10 U reales** y exige story/camera/beat únicos.
- Visual Regression captura Kilo + Stitcho assist y Yomi como dos lenguajes cinematográficos distintos.
- Reduced Motion conserva una versión abreviada.
- Contrato preservado: **10 personajes · 5 formas · 10 salas**.

## 08/10/2026 · V47B SUPREME CONTROL + PERFORMANCE PASS

**Caché:** `ohana-239`.

V47B corrige la deriva lateral de algunas Supremas y reduce el coste visual del selector/cinemáticas.

- **U sin auto-movimiento:** lanzar una Suprema ya no aplica impulso horizontal, teletransporte, salto o dash automático por heredar el especial del personaje.
- Chispín y Frita dejan de salir disparados según `facing`; el turbo de Frita solo acelera cuando el jugador marca dirección.
- Supreme Shorts fuerzan `vx=0`, `vy=0` y locomoción neutral en héroe/assist para que el rig no interprete carrera accidental.
- Browser E2E reproduce el bug real con Chispín y Frita en Forma 5 y exige `vx≈0` tras U sin input.
- **Spotlight más pequeño:** Hero Gate y halo de suelo reducidos para que el personaje domine el carrusel.
- **Selector más ligero:** retratos a 24 fps, solo se dibujan las cinco tarjetas visibles, lookup de roster cacheado y DPR limitado por tamaño del canvas.
- **Backdrop más ligero:** 30 fps, 28 motas deterministas, DPR adaptativo y gate más pequeño.
- **Cinemáticas fullscreen:** DPR adaptativo en pantallas grandes para evitar renderizar millones de píxeles sin ganancia perceptible.
- Menos `backdrop-filter` y sombras apiladas en controles del selector.
- Simulación/juego permanece a 60 Hz; las optimizaciones afectan solo a presentación.
- Contrato preservado: **10 personajes · 5 formas · 10 salas**.
- Próximo bloque: **Kilo Soul Pass**.

## 08/10/2026 · V47A CAROUSEL FIT + HOKU HERO GATE

**Caché:** `ohana-238`.

V47A corrige el encuadre de evoluciones en el selector y sustituye el fondo del carrusel por una composición coherente de Isla Hoku.

- **Safe Portrait Fit:** cada forma usa un envelope visual por héroe/evolución que reserva espacio para alas, colas, cuernos, aura y FX.
- Forma 5 deja de usar el mismo supuesto de tamaño que las formas pequeñas; el fit limita ancho y alto antes de dibujar.
- El canvas expone forma, escala y envelope para QA y Visual Regression.
- Visual Regression fuerza Forma 5 y captura `01c-character-select-final-form-fit`.
- **Hoku Hero Gate:** el selector siempre ocurre en Isla Hoku. Detrás del héroe aparece una ventana procedural hacia su afinidad, en vez de cambiar todo el fondo como diez wallpapers inconexos.
- El gate conserva diez identidades: pradera, jungla, laboratorio, luna/cueva, volcán, tierra, costa, horno, vacío y aurora.
- Fondo determinista para evitar ruido entre capturas de regresión.
- Menos viñeta y overlays oscuros; más lectura del héroe central y del escenario.
- Contrato preservado: **10 personajes · 5 formas · 10 salas**.
- Próximo bloque: **V47B · Kilo Soul Pass**, inicio del trabajo personaje a personaje.

## 08/10/2026 · V46 CONTROL FEEL + PLAYER INTERACTION

**Caché:** `ohana-237`.

V46 corrige la interacción base antes de seguir ampliando contenido.

- Eliminado el watchdog temporal de teclado que podía soltar una dirección físicamente mantenida tras ~1,2 s.
- Las teclas solo se liberan con su `keyup`, pérdida real de foco/contexto o salida de página.
- **Última dirección pulsada gana** cuando izquierda y derecha están mantenidas simultáneamente; al soltarla, la otra sigue activa.
- Nuevo `axisX()` en input para representar intención horizontal real sin perder teclas físicas retenidas.
- Nuevo `consumePress()` con latch de pulsación: un toque corto de salto no se pierde aunque ocurra entre dos frames.
- El jump buffer se activa por pulsación y deja de rellenarse cada frame mientras se mantiene `↑ / W / Espacio`.
- Coyote time y jump buffer quedan centralizados en `CONTROL_FEEL`.
- Aceleración de suelo/aire y cambio de dirección tienen perfiles separados para una respuesta más inmediata.
- Multitáctil corregido: levantar un dedo ya no borra visualmente ni libera los demás controles.
- `touchend` global queda como fallback solo cuando Pointer Events no existe.
- Botones táctiles exponen `aria-pressed` real durante la pulsación.
- Los hints muestran WASD + flechas y explican las alternativas de salto.
- Browser E2E reproduce el bug original: mantiene `→` durante más de 1,2 s, pulsa `↑` y exige que dirección, `axisX` y velocidad horizontal sigan activos.
- Contrato preservado: **10 personajes · 5 formas · 10 salas**.

## 08/10/2026 · V45 LIVING HERO SELECT + FINAL ASCENSION

**Caché:** `ohana-236`.

V45 lleva personalidad y transformación al primer plano.

- **Comic Family Welcome:** el bucle inicial pasa a 14 s y añade interacción real entre personajes: Stitcho y Chispín se pican, aparece un accidente eléctrico, Dragón estornuda fuego, Frita y Pizza discuten por una patata, Yomi asusta desde una sombra, Dino provoca otra reacción del grupo y aparecen bocadillos cómic procedurales.
- **Living Hero Select:** selector inspirado en patrones coverflow públicos de GitHub, implementado de forma nativa con CSS 3D: cinco héroes visibles en desktop, profundidad, `translateZ`, `rotateY`, foco central y transición fluida.
- **Hero Worlds:** el fondo del selector deja de ser genérico. Cada héroe activa un ambiente procedural distinto: pradera, jungla, laboratorio, cueva lunar, volcán, tierra quebrada, costa, horno, vacío y aurora.
- **Microacciones:** el héroe central usa secuencias de pose distintas por identidad mientras muestra sus formas.
- **Evolution Camera Language:** los perfiles orbit/spiral/snap/eclipse/sweep/impact/whip/roll/pull/rise pasan a modificar realmente el movimiento de cámara corporal.
- **Final Ascension:** Forma 5 tiene timeline propio de más de 5 s. Las cuatro formas anteriores aparecen como ecos, convergen, forman una columna/capullo de energía y la quinta forma se revela con pose firma.
- Los motivos gráficos de evolución se reducen a atmósfera para que el personaje vuelva a ser el sujeto.
- Visual Regression añade `01b-character-select-stitcho-world` y `04b-final-evolution-ascension`.
- Contrato preservado: **10 personajes · 5 formas · 10 salas**.

## 08/10/2026 · V44 CINEMATIC REBUILD

**Caché:** `ohana-235`.

V44 redefine dónde usa cine Project OHANA y elimina overlays que parecían cinemática sin aportar emoción.

- **Family Welcome:** la apertura ya no muestra logo, Nido ni cuenta atrás. Los diez héroes viven en una escena continua de Isla Hoku y el carrusel no aparece hasta una acción explícita del usuario.
- La escena de bienvenida repite microhistorias: polen de Kilo, descarga Chispín/Stitcho, persecución Frita/Pizza, práctica de Dragón, aparición de Yomi, arcoíris de Cuerno, pisotón de Dino y Michi observando el caos.
- **Supreme Shorts:** cada U monta un canvas fullscreen por encima del gameplay y dibuja al héroe real con una firma distinta por personaje; la forma actual se transmite al cine.
- **Evolution Identity:** las diez firmas de evolución existentes pasan a ser visibles: pétalos, costuras, rayos, eclipse, brasas, cristales, sal, queso, ofuda y aurora. Cada héroe usa además una pose de revelado diferente y su línea narrativa propia.
- **True Ending:** derrotar a la Reina dispara un final en tres actos antes de mostrar resultados: caída/ruptura, llegada de la familia y retrato final al amanecer con el héroe elegido como protagonista.
- Eliminadas las tarjetas fullscreen de capítulos y muerte. Las salas permanecen dentro del mundo/HUD/mensajes y la muerte usa DeathFx.
- El antiguo beat textual de caída de la Reina ya no compite con el final real.
- Contrato preservado: **10 personajes · 5 formas · 10 salas**.
- Próximo bloque: V45 Living Hero Select / Soul pass sobre el carrusel y microacciones.

## 08/10/2026 · V43 OHANA MAGIC

**Caché:** `ohana-234`.

V43 deja de tratar la apertura como un logo animado y presenta a OHANA como una familia antes de presentar el juego.

- La intro usa los **10 héroes reales** del roster con el renderer canónico; no añade siluetas genéricas ni arte externo.
- Primer acto · **FAMILIA:** Kilo juega con polen; Chispín descarga accidentalmente a Stitcho; Michi observa; Frita persigue una patata con Pizza rebotando detrás; Dragón intenta impresionar con una llamarada ridícula; Yomi aparece desde una sombra imposible; Cuerno abre un pequeño arcoíris; Dino aterriza demasiado fuerte.
- Segundo acto · **RUPTURA:** el Nido interrumpe la escena, los gags desaparecen y los diez héroes se alinean mirando la amenaza.
- Tercer acto · **IDENTIDAD:** solo después de conocer a los personajes entra PROJECT OHANA y el iris revela el selector.
- Eliminado el rótulo corporativo temprano `DIEZ HÉROES · CINCO FORMAS · DIEZ SALAS`; la narrativa visual precede al texto.
- Reduced Motion mantiene una versión corta y accesible.
- Visual Regression añade captura `00-opening-family` y exige los diez héroes en la apertura.
- Release contract preservado: **10 personajes · 5 formas · 10 salas**.
- Próximo bloque canónico: **V44 Living Hero Select**.

## 08/10/2026 · V42.1 Single Opening Flow

**Caché:** `ohana-233`.

La apertura deja de mostrar el selector dos veces durante la carga.

- El primer frame arranca en `intro-pending` y oculta todo el contenido de `#char-select` excepto `#ohana-intro`.
- `#ohana-intro` cubre la pantalla desde el HTML inicial, antes de que carguen los módulos.
- La intro cinematográfica elimina `intro-pending` únicamente al revelar la portada definitiva.
- Si el nodo de intro faltase, el flujo falla abierto y muestra el selector en vez de dejar una pantalla negra.
- El selector canónico sigue siendo uno solo: fondo procedural de Isla Hoku + carrusel de héroes.
- Eliminado el pin obsoleto `intro.js?v=ohana-230` desde `systems/title.js`.
- Contrato de release V42.1: **10 personajes · 5 formas · 10 salas**.
- QA final: `node tests/browser/e2e.mjs` · `node tests/browser/visual-regression.mjs` · `npm run release:check`.

## 08/10/2026 · V42 Enemy Species Evolution

**Caché:** `ohana-232`.

V42 convierte cada enemigo en una especie con identidad táctica propia y añade evolución determinista por mundo y relaciones locales entre criaturas.

- 18 identificadores runtime cubiertos por perfiles de especie, incluyendo la pareja Abeja/Avispa.
- Cada especie declara familia, firma, glifo visual, prioridad, rango, sesgo de flanqueo y tres variantes.
- Las variantes son deterministas por especie + sala + índice de aparición y se expresan como **HUNTER, SENTINEL o CATALYST**.
- Una misma especie puede mutar al cambiar de mundo sin introducir RNG de simulación.
- Relaciones emergentes entre vecinos:
  - **PACK** · especies de la misma familia alternan posición.
  - **FLUSH** · ARTILLERY + DIVER coordinan presión y flanqueo.
  - **SCREEN** · BRUISER protege la aproximación de SWARM.
  - **TRAP** · AMBUSHER + SKIRMISHER forman una pinza de engaño.
  - **RELAY** · ARTILLERY + SKIRMISHER mantienen distancia y relevo.
  - **PINCER** · AMBUSHER + BRUISER cierran desde lados opuestos.
- El director V38 y la ecología V41 siguen siendo canónicos; V42 se superpone sin reemplazarlos.
- La capa V42 no modifica HP, daño, hitboxes ni usa `Math.random()`.
- Cada especie tiene un motivo geométrico procedural y las relaciones se leen visualmente sin PNG nuevos.
- Browser E2E exige familia, firma, variante, modo y al menos una relación activa en Lab.
- Visual Regression captura `16-enemy-species-evolution`.
- Contrato de release V42: **10 personajes · 5 formas · 10 salas**.
- QA final: `node tests/browser/e2e.mjs` · `node tests/browser/visual-regression.mjs` · `npm run release:check`.

## 08/10/2026 · V41 Enemy Ecology + Living Encounters

**Caché:** `ohana-231`.

V41 hace que los enemigos pertenezcan al mundo donde viven. Mantiene la inteligencia determinista de V38, pero añade prioridad táctica, formación, espaciado y lectura visual específicos por bioma.

- **Claro · CORO DEL CLARO:** anillo estable que enseña lectura de amenazas sin saturar.
- **Costa · MAREA:** divers y bruisers alternan presión lateral como una ola.
- **Jungla · DOSSEL:** emboscadores y amenazas aéreas ganan prioridad desde el canopy.
- **Cueva · ECO:** emboscadores espacian entradas y cambian flancos por pulso.
- **Lab · CIRCUITO:** artillería toma prioridad, mantiene distancia y dibuja nodos enlazados.
- **Cumbre · VENDAVAL:** skirmishers y divers cambian el vector lateral con el pulso del viento.
- **Órbita · ÓRBITA:** artillería y hostigadores circulan mientras esperan permiso de ataque.
- **Arrecife · CARDUMEN:** enemigos swarm se agrupan y avanzan como banco.
- **Caldera · HORNO:** bruisers y brasas sostienen la presión máxima sin superar tres atacantes comprometidos.
- **Nido · NIDO:** perfil reservado para coherencia del grafo, sin interferir con la Reina.
- La ecología no modifica HP, daño, hitboxes ni usa RNG adicional.
- El director expone `ecology`, `formation`, `biome` y `ecoPressure` para QA.
- Browser E2E valida la formación CIRCUIT de Lab.
- Visual Regression captura `15-enemy-ecology-circuit`.
- Contrato de release V41: **10 personajes · 5 formas · 10 salas**.
- QA final: `node tests/browser/e2e.mjs` · `node tests/browser/visual-regression.mjs` · `npm run release:check`.

## 08/10/2026 · V40 Living Worlds + Traversal Graph

**Caché:** `ohana-230`.

V40 transforma las diez salas de Isla Hoku en un mundo conectado, legible y reactivo, y corrige la antigua falsa seguridad de los pozos.

- Los **pozos son geometría real**: los hazards explícitos se resuelven antes que `nearestBelow/lowestFloor`.
- Costa → Arrecife, Jungla → Caldera, Cumbre → Claro y Órbita → Claro usan volúmenes de transferencia reales.
- Caldera incorpora un **pozo de magma mortal** alineado con un hueco físico del suelo; Dragón dispone de una única Batida de emergencia por caída.
- Catapultas y vórtices comparten una red de traversal con perfiles de ruta: impulso, arco, pull, torsión, color y nombre propios.
- Las catapultas muestran su trayectoria antes del lanzamiento; los vórtices comunican dirección y destino mediante su movimiento.
- **World Graph 2.0** reemplaza la cuadrícula plana del mapa: diez nodos, puertas, caídas, catapultas, vórtices, bloqueos de evolución, rutas principales, atajos y secretos.
- El minimapa usa el mismo grafo canónico que el overlay grande.
- **Living Worlds** añade identidad procedural a cada sala, inspirada en su héroe afín:
  - Claro / Kilo · floración y polen.
  - Costa / Frita · velocidad y líneas de flow.
  - Jungla / Stitcho · lianas y costuras.
  - Cueva / Michi · cristales lunares y sombras felinas.
  - Lab / Chispín · nubes y electricidad.
  - Cumbre / Cuerno · auroras.
  - Órbita / Yomi · vacío y geometría astral.
  - Arrecife / Pizza · coral, burbujas y elasticidad.
  - Caldera / Dragón · térmicas y brasas.
  - Nido / Dino · fracturas sísmicas.
- Entrar con el héroe afín intensifica la respuesta ambiental sin alterar daño ni hitboxes.
- Los fondos bitmap de mundo quedan retirados del runtime y del precache: V40 genera sus mundos en canvas.
- Browser E2E prueba caída real, muerte por magma, rescate de Dragón y World Graph.
- Visual Regression captura las diez combinaciones sala/héroe y el mapa avanzado.
- Release Gate final: `npm run release:check` valida documentación, caché, precache y contratos de publicación.
- Contrato de release V40: **10 personajes · 5 formas · 10 salas**.
- QA final: `node tests/browser/e2e.mjs` · `node tests/browser/visual-regression.mjs` · `npm run release:check`.

## 07/10/2026 · V39 Hero Mastery

**Caché:** `ohana-229`.

V39 convierte los diez héroes en diez maneras distintas de atravesar Isla Hoku, preservando las U, enlaces J→K y OHANA Assist de V37.

- **Kilo · Corriente de Polen:** floraciones del mundo sostienen el aire y recargan su vuelo.
- **Stitcho · Wall Vault:** trepa y convierte paredes/cornisas en impulso vertical.
- **Chispín · Cloudstep:** nubes eléctricas exclusivas funcionan como plataformas y rutas aéreas.
- **Michi · Moon Pounce:** un impulso felino adicional por ciclo aéreo corrige saltos y abre rutas.
- **Dragón · Batida de Alas:** después de sus saltos normales encadena batidas extra; las formas altas ganan más.
- **Dino · Ruptura Sísmica:** el pisotón rompe grietas opcionales y devuelve un rebote colosal.
- **Frita · Carril Crujiente:** el deslizamiento se engancha a carriles y conserva velocidad.
- **Pizza · Rebote de Horno:** respiraderos exclusivos funcionan como trampolines.
- **Yomi · Fase Hueca:** el Paso Hueco vuelve intangible su ventana espectral.
- **Cuerno · Puente Aurora:** aterrizajes fuertes proyectan un puente de luz temporal.

Las superficies de maestría existen únicamente en la colisión del jugador: no modifican la física de enemigos ni bloquean el recorrido para otros héroes. Browser E2E prueba Batida de Alas y Cloudstep con física real, y Visual Regression captura ambos estados.

## 07/10/2026 · V38 Enemy Intelligence & Combat Feel

**Caché:** `ohana-228`.

V38 eleva los enemigos normales al nivel de intención del resto del juego y prepara su arquitectura para multiplayer.

- Director de encuentros determinista: presupuesto de ataques simultáneos por dificultad y población.
- Seis roles legibles: DIVER, SKIRMISHER, ARTILLERY, BRUISER, AMBUSHER y SWARM.
- Intenciones compartidas: STRIKE, PRESS, FLANK, HOLD y RETREAT.
- Los enemigos cercanos comparten alerta sin convertirse en una mente colmena global.
- Artilleros frágiles pueden retirarse; élites y brutos mantienen presión.
- Los ataques ya iniciados nunca se cancelan a mitad, pero los nuevos respetan el presupuesto del encuentro.
- Planta recibe wind-up real; libélula, murciélago, cucaracho y demás especialistas quedan dentro del mismo contrato.
- Telegraphs comunican también el rol mediante forma, no solo color.
- Estado de daño visible y lectura sutil de amenaza/intención integrada en el dibujo.
- E2E expone snapshot del director y Visual Regression captura un encuentro vivo con roles e intenciones.
- Sin RNG nuevo, sin mutaciones de daño/salud y sin cambios de hitbox desde el director.

## 07/10/2026 · V37 Signature Supremes & Combat Flow

**Caché:** `ohana-227`.

V37 convierte la tecla **U** en una Suprema de identidad propia para cada uno de los diez héroes y reconstruye el combate alrededor de cadenas deliberadas.

- Diez U con nombre, mecánica persistente, campo visual e identidad cinematográfica propios.
- Cinemática no bloqueante de activación `U · SUPREMA`, con motivo visual por héroe.
- `H/J/K/L/U` forman Combat Flow: ENLACE → CADENA → FUSIÓN → OHANA FLOW.
- Combinar acciones distintas mejora temporalmente potencia y recuperación de habilidades.
- Cada héroe incorpora un enlace característico J→K con efecto y nombre propios.
- Cadenas avanzadas o combo alto activan **OHANA ASSIST**: entra otro héroe en forma final, ataca y se retira.
- HUD y controles táctiles tratan U como una habilidad real: nombre, bloqueo de Forma 5, cooldown y estado de disponibilidad.
- U deja de depender de nombres literales para su arte: los FX usan identidades semánticas estables.
- Visual QA captura una U real con asistencia y exige su presencia en navegador.

## 07/10/2026 · V36 Cinematic Direction Overhaul

**Caché:** `ohana-226`.

V36 reconstruye la capa de presentación de Mundo 1 como un sistema cinematográfico coherente, no como una colección de overlays aislados.

- Opening de portada real y saltable: Mundo 1 → Isla Hoku → Project Ohana.
- Selector canónico centrado, tres posiciones reales, dossier con fantasía jugable por héroe y controles en una única franja.
- Diez entradas de capítulo numeradas 01/10–10/10 con tratamiento visual específico por mundo.
- Evolución conectada al runtime mediante `ohana-evolve`; la cinemática existente deja de ser código huérfano.
- Director narrativo global para derrota, vacío y caída de la Reina.
- Death FX/fantasma enmarcado por lenguaje cinematográfico común.
- Final reconstruido en cuatro beats: caída, ruptura, liberación y epílogo.
- Contratos E2E de geometría para impedir otra portada con título, héroe, dossier y botones desalineados.
- `prefers-reduced-motion` conserva toda la información sin exigir animación.

## 07/10/2026 · V35.1 Title Composition Fix

**Caché:** `ohana-225`.

Portada reconstruida desde una sola composición: título, héroe, dossier, dificultad y acciones comparten el mismo escenario. Se elimina la cascada histórica de carruseles superpuestos y se limita el selector a anterior / seleccionado / siguiente.

# PROJECT OHANA · Progreso

Última actualización: 05/10/2026

## 07/10/2026 · V35 Cinematic Experience

**Caché:** `ohana-225`.

OHANA incorpora un director cinematográfico para la entrada inicial de cada mundo y una presentación específica del Nido. El final de la Reina pasa a una secuencia en tres actos: ruptura, liberación y epílogo. Todo respeta `prefers-reduced-motion` y queda separado de la simulación jugable.

## 07/10/2026 · Official Multiplayer Integration

**Caché de integración:** `ohana-223` · sincronizada con `index.html` y `sw.js`.

OHANA mantiene `project-ohana` como repositorio canónico y absorbe la línea de desarrollo de `project-ohana-multiplayer`. El mismo motor original soporta ahora juego individual y cooperativo online para 2 jugadores mediante salas, sincronización de pose/acciones/progreso, reconexión y estado compartido de victoria o derrota.

La integración añade `node tests/browser/multiplayer-e2e.mjs` al contrato de navegador y mantiene `release:check` como gate final. La línea visual Character Odyssey y sus diez sectores de personaje pasan también al juego canónico, no quedan encerrados en el prototipo multiplayer.

## Estado actual

### 05/10/2026 · Experience Recovery Block

El sistema de presentación del Mundo 1 ha sido reconstruido en capas separadas:

- **MessageManager 2.0**: una sola salida visual activa, prioridades semánticas y fallback de objetivo.
- **Room Voice**: la entrada a una sala tiene una única narración; el feedback visual de llegada no escribe texto.
- **Tutorial contextual**: pistas disparadas por acciones reales, una vez por sesión, teclado y touch.
- **Objetivos dinámicos**: cada sala tiene ID, destino y requisito; los bloqueos dependen del estado actual.
- **Evolution Flow**: cinemática más corta y visual, narración posterior única, sin letterbox.
- **HUD hierarchy**: objetivo persistente separado de mensajes temporales; boss HUD resumido.
- **Hero Presence**: identidad idle reutilizando firmas existentes, sin marcadores artificiales.
- **Combat Feel**: impacto visual prioritario y números de daño reservados para eventos relevantes.
- **Enemy Readability**: telegraphs con dirección gráfica además del color.
- **Accessibility Contract**: live regions por prioridad y reduced-motion aplicado desde infraestructura.
- **Experience E2E + visual matrix**: validación de contenido, singularidad, geometría y estados clave.

La caché canónica de esta línea de trabajo es `ohana-221`.

### 06/10/2026 · Organic Hero Render Recovery

El renderer vuelve a priorizar los diseños orgánicos completos de `characters/art/`; `characters/definitive.js` queda como fallback. Se preservan hitboxes, poses, combate y el cierre de Mundo 1.

### 06/10/2026 · Hero Identity Recovery

Se restauran las marcas visuales de identidad de los 10 héroes desde el snapshot histórico de `ohana-172`, manteniendo el runtime y el cierre actual de Mundo 1.

### Phase 20 · World 1 Closure Candidate

Existe una rama consolidada de cierre. El mundo **no se declara cerrado todavía**: la decisión depende de que `npm test`, `npm run test:browser`, `npm run test:visual` y `npm run release:check` terminen en PASS en CI.


Project Ohana es una demo jugable en navegador de plataformas 2D sobre Canvas, con:

- **10 personajes activos**
- **5 formas por personaje**
- **10 salas**
- **1 jefe final: la Reina del Nido**
- **3 habilidades por personaje (J / K / L)**
- **guardado v2**
- **simulación fija a 60 Hz**
- **GitHub Pages + CI**

## Hecho

| 04/10 | Infra de release: caché activa alineada en `ohana-96` para forzar la carga de la Phase 11 y evitar artefactos servidos por Service Worker. |
| Fecha | Qué |
|---|---|
| 04/10 | Intro cinematográfica de portada activa, con escena de Isla Hoku, aviso del Nido y salida por iris; eliminada la pantalla de carga básica. |
| 04/10 | Pase de personajes: feedback de giro/frenada; perfiles cinéticos por personaje, squash/stretch, anticipación e impacto de ataques, feedback de aterrizaje/dash y casteo de habilidades con color propio; nueva suite de regresión de animación en CI; caché `ohana-81`. |
| 04/10 | Pase de identidad de personajes: efectos cinéticos propios para los 10 héroes y showcase de sus habilidades en la pantalla de selección; caché `ohana-87`. |
| 04/10 | Firma de combate: 10 ataques básicos y 30 habilidades reciben trazos visuales específicos por personaje/poder; la lectura del impacto deja de depender solo del efecto genérico; caché `ohana-87`. |
| 04/10 | Identidad de evolución: las formas 0 → 4 ahora cambian lenguaje corporal, énfasis de silueta y firma visual por personaje; nueva capa aislada `characters/evolution.js`; 50 combinaciones forma/personaje cubiertas por regresión; caché `ohana-87`. |
| 04/10 | Evolución en combate: H/J/K/L escalan visualmente por etapa y por identidad de personaje; la progresión aumenta impacto, brillo, estela y densidad sin tocar daño, alcance ni hitbox; caché `ohana-87`. |
| 04/10 | Rediseño de evolución: se retira el concepto de forma divina y cada personaje recibe nombre y diseño de forma final propios, con siluetas/ornamentos diferenciados; caché `ohana-87`. |
| 04/10 | Cinemática de evolución 2.0: firmas gráficas específicas por héroe y etapa, medidor visual 0→forma final y reveal reforzado; sin cambios de gameplay; caché `ohana-87`. |
| 04/10 | Auditoría de coherencia del proyecto. Manifest alineado con 10 personajes, 5 formas y 10 salas. Documentación de progreso alineada con la ejecución real del CI. Referencias de caché y pruebas actualizadas. Añadida validación automática de consistencia en GitHub Actions. |
| 03/10 | Simulación fija a 60 Hz; módulos de reloj, entrada y diálogos; guardado periódico y en victoria/menú/pausa; controles táctiles con E; título visible, HUD accesible y foco de diálogos; final y evolución reutilizan sus capas; pruebas de regresión y CI antes de publicar. |
| 24/09 | **Fábrica** `engine/foes.js` (makeFoe fuera de game.js). Hitstop, vibración, cámara de director en el Nido. Rig crawler/flyer/brute. Save v2 (hp, nueve vidas, magia, kills). Ids `kilo` / `stitcho` / `chispin` con migración de saves viejos. XP alineada (`55 → 140 → 260 → 420`). Móvil: botón bajar + layout vertical. |
| 24/09 | Arreglo integral: el juego vuelve a cargar. |
| 24/09 | Personajes vectoriales, música procedural, Reina del Nido. |

## Personajes

Activos:

1. Kilo
2. Stitcho
3. Chispín
4. Michi
5. Dragón
6. Dino
7. Frita
8. Pizza
9. Yomi
10. Cuerno

Aliases heredados compatibles:

- `lilo` → `kilo`
- `stitch` → `stitcho`
- `pikachu` → `chispin`
- `michi` → `cat`

## Mundo

Hay **10 salas** en el mundo publicado:

1. Claro Ohana
2. Costa Hoku
3. Jungla Alta
4. Caldera
5. Nido Final
6. Cueva Azul
7. Alien Lab
8. Cumbre
9. Órbita
10. Arrecife Abismo

El Nido final requiere forma 4. El Arrecife funciona como desvío acuático y la Órbita conecta con él mediante vórtice.

## Evolución

La curva absoluta de XP es:

`0 → 55 → 140 → 260 → 420`

Las cinco formas son:

`0 · bebé` → `1 · base` → `2 · evolución` → `3 · forma alta` → `4 · forma final`

La evolución activa una cinemática y efectos visuales propios. Las cinco etapas culminan en formas finales únicas por personaje. La hitbox y el renderer visual permanecen conceptualmente separados.

## Guardado

Save v2 conserva, entre otros:

- personaje e id canónico
- forma y XP
- salud
- sala actual
- salas visitadas
- puntos y bajas
- estado de victoria
- magia y nueve vidas cuando corresponda

Los datos corruptos o incompatibles se descartan de forma defensiva sin romper la partida.

## Renderizado

El arte vectorial vive en:

`characters/art/`

El registro central es:

`characters/art/index.js`

La ruta vectorial es:

`game.js → characters/draw.js → characters/art/index.js → renderer del personaje`

La ruta pintada es:

`characters/draw.js → characters/sprites.js → assets/sprites/bodies/`

La vista por defecto es **vector**.

## Tests

El CI ejecuta **las ocho suites de regresión Node más un E2E real de navegador y el release gate**:

```bash
npm test
npm run test:browser
npm run release:check
```

El E2E real de navegador ejecuta `node tests/browser/e2e.mjs`.
La matriz visual ejecuta `node tests/browser/visual-regression.mjs`.

Las pruebas cubren, entre otras áreas:

- fábrica y comportamiento de enemigos
- RNG inyectable para enemigos y poses, con escenarios reproducibles
- smoke test de los 10 personajes × 5 formas ejecutando realmente cada renderer vectorial
- XP
- roster y aliases
- guardado
- colisiones
- cerebro de enemigos
- audio sin Web Audio
- magia
- partículas
- entrada teclado/táctil
- reloj fijo
- HUD
- habilidades

El pipeline ejecuta las pruebas antes del despliegue de GitHub Pages.

| 04/10 | **Boss Combat Director · Phase 15**: la Reina encadena rutinas de 2–4 ataques según fase y contexto del jugador, evita repetir patrón, reduce la ventana de reacción en la fase final y abre una ventana de castigo claramente telegráfica tras cada cadena; sin cambiar hitboxes ni daño base; caché `ohana-91`. |
| 04/10 | **Boss Reactive Director · Phase 16**: memoria determinista del jugador (dash, aire y presión), selección reactiva por patrón autorizado, desesperación de fase 3 al 22% de vida y recompensa `PUNISH` única durante cada ventana vulnerable; sin alterar daño base ni hitboxes; caché `ohana-92`. |
| 04/10 | **Boss Counterplay · Phase 17**: defensas limpias por DASH/AIRE/DISTANCIA generan racha de respuesta; tres respuestas consecutivas activan `BREAK` y amplían la recuperación vulnerable. La respuesta fallida reinicia la racha solo cuando el jugador estaba realmente expuesto; sin modificar daño base ni hitboxes; caché `ohana-93`. |

| 04/10 | **Boss Adaptive Encounter · Phase 18**: memoria corta de respuestas defensivas, enfriamiento determinista y adaptación de la siguiente preferencia cuando el jugador repite DASH/AIRE/DISTANCIA; la Reina puede marcar CEBO, pero solo selecciona patrones ya autorizados por fase; sin modificar daño, hitboxes ni física; caché `ohana-94`. |\n\n| 04/10 | **Boss Adaptive Bait · Phase 19**: convierte dos respuestas defensivas iguales en un CEBO de un solo uso; la rutina se elige solo entre patrones existentes de la fase y obliga a volver a observar al jugador antes de rearmarse; sin modificar daño, hitboxes, física ni RNG; caché `ohana-95`. |

| 04/10 | **Boss Bait Feedback · Phase 20**: registra el resultado real del CEBO; un CEBO leído reduce el tempo y uno eficaz lo aumenta dentro de ±2, haciendo la siguiente decisión ligeramente más rápida o lenta sin tocar daño, hitboxes, física ni RNG; feedback visual y HUD; caché `ohana-96`. |
| 04/10 | **Boss Encounter Memory · Phase 21**: memoria acotada de ocho observaciones; las respuestas limpias y CEBO leídos relajan el siguiente patrón, mientras fallos y CEBO eficaces elevan la presión hacia rutinas largas. La selección sigue cerrada al repertorio autorizado y no modifica daño, hitboxes, física ni RNG; caché `ohana-98`. |

| 04/10 | **Ability Fix · Kilo + Pizza**: restaurado el impacto funcional de `Giro hula`; Pizza ya no queda secuestrada por el agarre de queso y sus tres habilidades tienen cobertura de impacto; caché `ohana-98`. |
| 04/10 | **Ability Contract Hardening · Phase 22**: `Giro hula` recupera también la reflexión real de proyectiles hostiles durante el aro activo; el rebote es de un solo uso por proyectil dentro de una ventana corta y queda cubierto por regresión; caché `ohana-99`. |
| 05/10 | **Ability Runtime Hardening · Phase 25**: cooldown a 60 Hz, RNG inyectado, VFX deterministas, limpieza de estados, daño seguro y límite de proyectiles; caché `ohana-100`. |
| 05/10 | **VFX Determinism · Phase 26**: pasivos y partículas dejan de consumir `Math.random()`; partículas reproducibles y acotadas a 72, con sanitización numérica y limpieza explícita entre salas/sesiones; caché `ohana-101`. |
| 05/10 | **Combat Mutation Firewall · Phase 27**: daño de enemigos/jugador, XP, puntuación y bajas pasan por mutaciones numéricas seguras; se eliminan operaciones directas susceptibles de propagar `NaN`; caché `ohana-102`. |
| 05/10 | **Runtime Budget + Portal Determinism · Phase 28**: colecciones transitorias acotadas (enemigos/proyectiles/ghosts/orbs), números flotantes limitados a 96 y VFX de portales sin azar ni reloj de pared; caché `ohana-103`. |
| 05/10 | **Runtime Integrity Guard · Phase 29**: saneamiento preventivo de estado crítico y colecciones antes de cada paso de simulación; límites finitos para HP, XP, score, movimiento, proyectiles, enemigos y FX; recompensa `PUNISH` vuelve al guard de puntuación; caché `ohana-104`. |
| 05/10 | **Runtime Fail-Closed · Phase 30**: el bucle principal contiene errores de simulación o render, registra el contexto, limpia input/reloj y pausa de forma segura sin matar el `requestAnimationFrame`; caché `ohana-105`. |
| 05/10 | **CI Hardening · Phase 31**: GitHub Actions usa `actions/checkout@v7` y `actions/setup-node@v7`, con límites de 10 minutos para test y deploy. |
| 05/10 | **RNG Domain Separation · Phase 32**: VFX de celebración, glide, cámara y overlays usan una fuente determinista separada del RNG de simulación; la IA/combate conserva el RNG compartido exclusivamente; caché `ohana-106`. |
| 05/10 | **Deterministic Gameplay Core · Phase 33**: las decisiones jugables de sorpresas y lluvia consumen RNG inyectable de simulación; la convocatoria del Nido abandona `setTimeout` y usa 132 ticks a 60 Hz, pausables y reproducibles; caché `ohana-107`. |
| 05/10 | **Global Mutation Firewall · Phase 34**: HP, XP, score, combo, bajas y escalados de vida críticos se enrutan por `systems/mutations.js`; los sistemas externos dejan de realizar aritmética directa sobre estado crítico; caché `ohana-108`. |
| 05/10 | **Runtime Budget 2 · Phase 35**: presupuestos y compactación de colecciones pasan a `systems/runtime.js`; se acotan `bolts` y `slashes`, y el guard evita asignaciones de arrays innecesarias en el fast path; caché `ohana-109`. |
| 05/10 | **Browser Gameplay E2E · Phase 36**: el E2E de Chromium ejecuta una secuencia real de inicio, habilidad, dash, evolución, sala, lluvia, forma final y boss; verifica daño real y transición a fase 3 mediante el navegador; caché `ohana-110`. |
| 05/10 | **Test Harness Isolation · Phase 37**: la API `window.__OHANA_E2E` solo se expone en `127.0.0.1` con `?e2e=1`; GitHub Pages no la activa aunque se añada el parámetro; caché `ohana-111`. |
| 05/10 | **Mutation Closure · Phase 38**: el último incremento directo de combo pasa al firewall global `systems/mutations.js`; los contadores críticos de gameplay quedan sin aritmética directa externa; caché `ohana-113`. |

## Publicación y caché

GitHub Pages publica desde `main`.

La versión de caché declarada actualmente en `index.html` es:

`ohana-221`

Las referencias documentales se mantienen alineadas con esta versión.

El tacto (ohana-77): el dash es un sprint corto que puedes cortar, el golpe no se lo come el hitstop, pisas al caer y el roce ya no te lanza en bucle.

## Pendiente técnico

La auditoría y el gate actuales no dejan deuda crítica conocida. El mantenimiento futuro queda limitado a extender la cobertura cuando se incorporen nuevas formas, poses, sistemas o superficies de navegador.

## Regla de mantenimiento

Cuando cambien personajes, salas, formas, caché o suites de tests, actualizar en la misma entrega:

`manifest.json` · `README.md` · `PROGRESS.md` · `IMPROVEMENTS.md` · CI

## Phase 41 - Cuerno Paint Closure

- Cuerno incorpora sprites pintados SVG para `idle`, `run`, `jump` y `atk`.
- `characters/sprites.js` usa esta ruta únicamente para Cuerno y conserva PNG para el resto del catálogo.
- El Service Worker precachea las cuatro variantes pintadas.
- La regresión verifica existencia, estructura y contrato de carga de las cuatro poses.
- Cache: `ohana-115`.

## Phase 40 - Cache Graph Closure

- El Service Worker precachea los módulos JavaScript de runtime con la versión de caché actual.
- El pipeline verifica que `index.html` y `sw.js` compartan la misma versión.
- La regresión de hardening comprueba que ningún `.js` de runtime quede fuera del precache.
- Cache: `ohana-115`.

## Phase 39 - Session Reset Closure

- `start()` limpia el estado transitorio antes de iniciar o resumir una partida.
- `summonDelay` se reinicia a `0`.
- Se reinician `doorWait`, `doorHold`, `finale`, `fading`, `flash`, `hitstop` y cámara.
- Se reinician los contadores de fallos de runtime.
- La progresión persistente continúa restaurándose mediante `saveStore`.
- Cache: `ohana-113`.


## Phase 42 - Offline E2E Closure

- El arranque offline se verifica en Chromium después de instalar y activar el Service Worker.
- La prueba recarga sin red y valida DOM, Canvas, control del SW y ejecución real del juego.
- También comprueba que JavaScript, CSS y un asset pintado se sirven desde caché.
- El contrato de precache rechaza entradas duplicadas además de módulos runtime ausentes.
- Cache: `ohana-116`.


## Phase 43 - ESM Dependency Closure

- El CI audita todas las importaciones locales relativas de los módulos JavaScript de runtime.
- Se comprueban rutas directas, sufijo `.js` y `index.js`, rechazando dependencias locales sin destino.
- Cache: `ohana-117`.


## Phase 44 - Save Transaction Closure

- El guardado escribe primero en un staging `ohana.tmp` y solo lo confirma sobre `ohana` después.
- Un fallo de quota/escritura no destruye el checkpoint previo y el staging puede servir como recuperación defensiva.
- Los saves con una versión explícita desconocida se rechazan; v2 sigue siendo el contrato publicado.
- Cache: `ohana-118`.


## Phase 45 - Input Lifecycle Closure

- El estado de entrada se limpia en `blur`, `focus`, `pagehide` y cualquier cambio de visibilidad.
- La limpieza afecta teclado, watchdog y punteros retenidos, sin depender de `keyup`.
- Se mantiene el watchdog de 1200 ms para teclados que pierden su evento de liberación.
- Cache: `ohana-119`.


## Block B - Quality Closure · Phases 46-49

- Phase 46: contratos de diálogo con Escape, foco, inert y restauración del foco de origen.
- Phase 47: presupuestos runtime explícitos y prueba E2E de tiempo de simulación.
- Phase 48: matriz navegador con desktop, touch y reduced-motion.
- Phase 49: conexiones de puertas verificadas como recíprocas a nivel de grafo.
- Cache: `ohana-120`.


## Block C - Determinism Closure · Phases 50-54

- Phase 50: transición verificable de Reina del Nido por umbrales 1→2→3.
- Phase 51: todos los recursos declarados por el Service Worker deben existir físicamente.
- Phase 53: el harness E2E inyecta corrupción numérica y verifica recuperación fail-closed.
- Phase 54: el harness puede fijar una semilla de simulación y exige dos ejecuciones idénticas.
- Cache: `ohana-121`.

- Release Gate: `node tools/release-gate.mjs` / `release:check` antes de publicar.

## V33 · EXPERIENCE
- Cache: `ohana-122`
- Combat feel, movement feedback, dynamic camera, boss presence y evolution presentation.


## V34.1 · EXPERIENCE CRITICAL CLOSURE

- Cámara de juego centrada en el viewport para evitar deriva lateral de mapa y mensajes.
- Intro de la Reina con caída desde arriba, aterrizaje telegráfico y golpe de entrada.
- La Reina derrotada deja de dibujarse desde el primer frame de muerte y no reaparece durante la finale.
- Pizza L queda validada con teclado real y el VFX de Horno soporta el primer frame antes de la actualización de simulación.
- Ocultar la pestaña pausa la sesión actual sin resetear sala, victoria, finale ni progreso persistente.
- Cache: `ohana-126`


## Mundo 1 · contrato de cierre

- Cada sala muestra un objetivo y lo marca hecho al cumplir la salida.
- El claro (S/A/B/C) y el mejor tiempo se guardan en el save v2, sin cambiar la versión.
- El ending nombra al héroe y a su forma. Vector sigue siendo la cara. Pintura es el piloto de Michi/Kilo, opt-in.
- Cache: `ohana-126`.


## Parada

El criterio está en `WORLD-1.md`. Gameplay congelado salvo bug demostrable. Cache `ohana-126`.



## Polish Stabilization 2026-10-06

- La versión publicada queda sincronizada en `ohana-209` entre `index.html`, módulos de portada y Service Worker.
- El carrusel usa un único modelo estructural de tres columnas, con héroe central y laterales contenidos.
- La evolución mantiene el arte orgánico como fuente visual y reduce rayos, anillos, partículas y flash para preservar la silueta.
- Las notificaciones transitorias se limpian al cambiar de sala para impedir acumulación de mensajes fuera de contexto.
- Lilo ya no recibe el halo dorado legado en su forma final.


## Polish Pass 2026-10-06

Arte orgánico como fuente única del héroe, cinemática de evolución limpia, fondos procedurales por defecto, carrusel contenido, controles visibles y robustos, atajo QA Ctrl+Z, rutas de salto suavizadas y atmósfera procedural específica para las 10 salas. Cache: ohana-209.


## OHANA V305 · Dragón y Dino, U cooperativa

- Dragón puede seguir volando libremente al pulsar U. Dino aparece en la misma sala y presta su L real `quake` en tres golpes con anticipación, daño acotado y salida propia.
- Cinco evoluciones de Dino, 150 escenas Canvas para los seis dúos U, multijugador visual sin autoridad de daño y cancelación segura por sala o muerte.
- Los storyboards originales se conservan en la galería de pruebas; las U no detienen el juego.
- Cache: `ohana-332`.


## OHANA V312 · Diez personalidades cinéticas

- Diez firmas de movimiento y combate auténticas: pétalos de Kilo, costuras de Stitcho, rayos de Chispín, ovillos de Michi, brasas de Dragón, fósiles de Dino, sal de Frita, queso de Pizza, ofuda de Yomi y prisma de Cuerno.
- Señales ligadas a aterrizajes, giros, frenadas, ataques, salto/vuelo y carrera sin modificar daños, físicas, hitboxes ni protocolo cooperativo.
- Integradas en el jugador local y en el dibujo del compañero remoto. Accesibilidad: se congela la oscilación temporal y se limitan ornamentos cuando hay movimiento reducido.
- Verificación de 300 escenas vectoriales (10 héroes × 5 formas × 6 acciones), suite Node de inmovilidad, regresión visual y auditoría multijugador.
- Versión offline: `ohana-333`.


## OHANA V313 · Elección libre de pareja y U EXP

- Diez personajes pueden elegir cualquiera de los otros nueve compañeros: 90 combinaciones verificadas, cada una usando la L real de la pareja seleccionada.
- Las cuatro U originales conservan su coreografía para la pareja histórica. Al elegir otra, usan el mismo dúo jugable con prestada L, tres golpes y arte específico que las otras seis.
- Experiencia de afinidad U EXP: tres niveles, progresión con J/K/L/U, mejora de potencia del ataque prestado, guardado en save v2 sin perder partidas anteriores.
- Selector accesible en el menú para cada héroe, conserva su preferencia en el mismo dispositivo, con información del ataque L elegido y HUD durante la partida.
- Validación: 90 parejas × cinco evoluciones = 450 estados multijugador, autoridad separada, daño a objetivos delimitados y ningún impacto doble; pruebas Chromium y Firefox completas.
- Caché: `ohana-334`.


## OHANA V314 · Química de pareja y EXP de vínculo individual

- Las 90 parejas (diez protagonistas × nueve compañeros) tienen XP guardada independientemente, con tres rangos y retrato Canvas del aliado seleccionado; cambiar compañero no regala progreso.
- Compatibilidad real con V313: restaura el progreso numérico anterior a la pareja seleccionada y combina los nuevos progresos sin pérdidas. Persiste por héroe y pareja en almacenamiento local, además de los saves v2.
- Diez estilos visuales del héroe que ejecuta U se combinan con las diez L prestadas. Doble firma de color, cinco formas evolutivas, tres rangos y ritmos distintos; las cuatro U artesanales anteriores permanecen intactas.
- Bonificaciones de sinergia limitadas y aplicadas solamente en impacto real a partir del rango dos; no se crea un ataque duplicado ni se envía autoridad de daño por red.
- Los impactos prestados con éxito ganan experiencia; los compañeros que curan (Kilo) obtienen EXP por sus tres intervenciones de apoyo.
- QA: 1.350 estados Canvas (90 parejas × cinco evoluciones × tres rangos), seguridad de snapshots en multijugador, test E2E de retrato, partidas y progreso persistente, validación completa del pipeline.
- Versión sin conexión: `ohana-335`.


## OHANA V315 · Diez entradas de compañero y avisos fieles a la L

- Cada uno de los diez compañeros tiene una entrada, gesto de ataque, dirección y despedida propios: vuelo de Dragón, carrera de Dino, salto eléctrico de Chispín, portal de Yomi, etc. Se combinan con el héroe titular, cinco evoluciones y tres rangos de afinidad sin congelar los controles.
- Avisos en Canvas coincidentes con las zonas de daño reales de las diez habilidades L prestadas (círculo, rectángulo o arco), tres golpes y ventanas exactas. Se comparte el mismo descriptor de impacto para la advertencia y el combate.
- Multijugador: sólo se envían datos de postura existentes y rango acotado, no se replican daños; accesibilidad con movimiento reducido determinista, sin oscilaciones de cámara y menos marcas.
- Auditoría Node de 2.700 hitboxes (1+ millones de comprobaciones espaciales frente a las reglas anteriores), 2.700 ilustraciones de invitado, muerte/cambio de sala y cinco formas. Chromium: 1.350 escenas reales Canvas y diez galerías por compañero.
- Se mantienen la U personalizada y la U artesanal histórica de Kilo, Stitcho, Chispín y Michi.
- Versión offline: `ohana-338`.

## Foundation · ohana-421

Diagonal face-time collision checks, revisioned checkpoint recovery, extracted runtime state validation, and full quality workflow required before Pages deployment.

## Performance and control feel - ohana-422

Symmetric camera anticipation, cleared pause action buffers, stable transient collections, offscreen particle culling and change-only experience UI. Multiplayer services remain deferred.

## Play presentation - ohana-423

Illustrated interactive atlas with room details and real outgoing paths. Reworked compact player HUD, touch controls, instructions and contextual messages. Restrained impact effects and motion.


## v428 — Chispa: espiritualidad eléctrica
Cinco anatomías blancas y doradas desde adorable a deidad temible, 40 poses en atlas transparente. La L invoca un sello conductor y descargas blancas/cian. Mantiene hitboxes y estadísticas. Validado: 1210 pruebas Node, 100 tamaños renderizados, 200 poses de Chispa, cuatro cinemáticas y juego offline en escritorio y móvil.


## Personajes 1/10 · Kilo «A compás» · ohana-434

H y J cargan un pétalo por ataque acertado; máximo tres, caducidad de cuatro segundos. K consume la carga para ampliar radio y daño; L para aumentar curación, radio y daño. L ahora usa distancia del mundo (240–455 px), independiente de pantalla. Indicador de tres pétalos; limpieza por muerte, sala y personaje. Gestos corporales de ataque, rasgueo y floración en las cinco formas; giro simplificado con movimiento reducido. U conserva el dúo existente.

Esta entrega inicia el cierre por personaje. Chispa original y la reserva del jefe del mundo 2 siguen en el trabajo previo sin integrar. La ampliación de salas, secretos e interactividad sigue pendiente; no se presenta como completada por esta entrega.


## Kilo · Baile aloha · ohana-435

K sustituye el giro por 96 ticks de hula: cuatro pulsos a los ticks 24/48/72/96, reflejo continuo y un pétalo por defensa durante los primeros 12 ticks. Su círculo visible coincide con el radio real. La coreografía comparte pasos, transferencia de peso y manos articuladas entre las cinco formas, entrada jugable, intro y celebración. Entrada sin bloquear controles; victoria con mano al corazón y reverencia.

Las cuatro evoluciones usan el actor real con altura propia, baile y fundido continuo entre formas, sin parpadeo ni fogonazo de pantalla. Los títulos distinguen ritmo, familia, guardiana y floración. Conserva el dúo U y el sistema de pétalos H/J→K/L.


## Personajes 2–10 · Stitcho y la familia

Stitcho estrena «Bola saltarina 626»: se guía con izquierda/derecha, rebota en paredes y plataformas con impulso y armadura, y las formas avanzadas admiten más rebotes. El rig gira más deprisa durante la bola y dibuja cada rebote; su evolución pasa de una forma a otra con fundido continuo, manteniendo la cápsula y el lenguaje alienígena. Los nueve personajes que faltaban reciben una breve entrada jugable con gestos propios de su kit; el retrato final mantiene las firmas de ataque, carrera y salto de cada héroe en movimiento. Chispín sigue reservado para el jefe del Mundo 2.


## ohana-436 · Ayudas de combate y nuevos poderes

- U se desbloquea desde bebé: compañero invencible durante seis segundos, persigue enemigos y ataca en coordenadas del mundo. Rayos encadenados, láseres, ondas, proyectiles y bumeranes según compañero. Sustituye las antiguas U de estados y coreografías.
- Stitcho L convoca naves según evolución y cura al acertar; Chispín L despliega varias descargas señaladas.
- Cada héroe desbloquea I en forma 4 y P en forma 5, con daño real, enfriamiento y controles táctiles. K y L siguen desbloqueándose en formas 2 y 3.
- Salas de 3360 × 1260: un 50 % más de recorrido horizontal, recompensas elevadas y un guardián élite adicional por sala normal.
- Costa con montañas, cascadas y palmeras en la intro; islote enemigo con acantilado; evolución muestra el nuevo poder; jefe con plumaje y anticipación direccional.
- Se mantiene Chispín redondo y Trueno Gordo. El diseño Kirin sigue reservado para M2.
- Verificación: pruebas específicas de combate y salas, navegador con diez héroes y 160 fotogramas de evolución; comprobación móvil a 320/390 px. La batería histórica completa aún tiene contratos incompatibles con el rediseño de U/Chispín; esta entrega permanece en PR borrador.


## ohana-437 · Retos de isla y personalidad de combate

- Nueve retos opcionales activados con E, separados de los portales: cuatro carreras de anillos y cinco emboscadas de dos oleadas, con aviso antes de aparecer, guardián élite y premio único por personaje/partida. Fallar o morir permite reintentar.
- Los élites preparan un contragolpe al bajar de media vida. La dirección queda fijada durante un aviso de 48 ticks; un golpe que los interrumpa cancela el ataque. Se respetan los límites de proyectiles y no se modifica al jefe.
- I/P tienen anticipación, lanzamiento y recuperación propios para los diez héroes. La animación es visual y respeta movimiento reducido, daño y muerte. Las evoluciones muestran motivos del poder nuevo.
- Yomi P invoca espíritus; Dragón P crea erupciones; Frita P abre freidoras; Cuerno P descarga constelaciones. Se distinguen los proyectiles, campos y momentos de impacto por personaje.
- Corrección de ohana-436: U conserva los efectos personales y su ayuda activa. Las coreografías anteriores ya no dibujan un segundo acompañante sobre el que combate. Se recupera la combinación de marca J y rayos L de Chispín.
- Cuerno U ataca con aurora, incluye al jefe sin ejecutarlo y cura al acertar. Se elimina el sueño de esta habilidad; el sueño sigue siendo la característica del ronroneo de Michi. Se adaptan las comprobaciones históricas a las reglas solicitadas.
- Verificación: contratos de combate, carreras, reintentos, recompensas únicas, élites y animaciones; navegador en las nueve salas y diez héroes. Caché offline actualizada con los nuevos módulos.

Validación final de ohana-437: 1241/1241 pruebas unitarias; puerta de publicación correcta; navegador en nueve retos, diez héroes y 160 fotogramas de evolución; experiencia local con 50 formas en escritorio/móvil y modo offline; mapa y ayuda a 1280/390/320 px.


## ohana-438 · El santuario de la Reina

- Las fases 2 y 3 del Nido incluyen lluvias de dos y tres plumas, con columnas fijas anunciadas y huecos seguros. Las plumas dejan rescoldos que pueden esquivarse saltando.
- H o un disparo devuelve las plumas contra la Reina. Cada devolución causa daño y tres impactos abren una ventana de 78 ticks, cancelando la rutina de ataque. El HUD muestra la cuenta y el jefe adopta una pose de recuperación.
- Arena con un santuario de raíces, relieve de búho y faroles de huevo. La Reina usa la plataforma sólida real como suelo: se corrige el desnivel que la hundía bajo el escenario.
- Flores de salto en las rutas de las nueve salas normales. Impulsan al aterrizar y recuperan los saltos; pasar andando no las activa. Incluyen enfriamiento y efectos compatibles con movimiento reducido.
- Las plumas se cancelan al cambiar de fase, salir, morir o terminar el encuentro. La entrada y la primera fase no generan peligros nuevos.

Revisión móvil: barra de la Reina bajo las tarjetas de vida/XP, contador de plumas legible y avisos separados. Se evita duplicar el anuncio de fase sobre la barra. Verificación de devolución con H real, fases 2/3, flores, escritorio, 390/320 px y movimiento reducido; sin fallos de ejecución.

Validación de ohana-438: 1250/1250 pruebas unitarias; puerta de publicación correcta; navegador con H real, fases 2/3, flores, diez héroes y 160 fotogramas de evolución. HUD del jefe y avisos comprobados sin solapar vida/XP a 390/320 px.

# OHANA · Pizza & Frita
- Tallas estándar 64/82/100/120/140; Pizza tricolor elástica (brazos marrones con manoplas, F5 volcánica) vs Frita superhéroe diner azul marino (F5 Centella eléctrica).
- Cinemáticas propias de 4 actos (Horno de leña / Al punto) enrutadas por presentation.js; fondos Puerto del Horno y Mercado Centella con gradientes cacheados; isla Puerto del banquete con horno, kiosco, guirnaldas y muelle.


## OHANA 636 · Michi Biolumina (10 noviembre 2026)

Release candidate: Luciérnaga Lunar, Hada del Firmamento, Medusa de las Mareas, Estrella de Marea y Capibara Astral. Sustituye Conejornio en el dibujo real manteniendo los diez personajes, sus cinco formas, hitboxes y guardados. Bosque nocturno reactivo y atlas de ayuda; cache offline `ohana-636`. Publicar únicamente después de CI, navegador y release gate.
