// OHANA V467 · Una sola historia para el Mundo 1.
// Intro → diez salas (entrada + sello) → Quimera (aparición, fases, caída) → final.
// Todas las frases viven aquí para que la narrativa sea coherente de punta a punta.
export const WORLD1_TITLE = "Mundo 1 · La Ruta de los Diez";
export const WORLD1_PREMISE = "El Eco robó la canción de cada héroe y la cosió en la Quimera Ohana. Despierta los diez sellos para recuperarla.";

// Cada sala: lo que dice su héroe al entrar y al despertar su sello.
export const WORLD1_ROOM_STORY = Object.freeze({
 nacar:{enter:'Nácar: «El océano se ha quedado sin voz. Pero las perlas todavía respiran».',seal:'Nácar: «Cinco voces y un hogar. La marea vuelve a escucharnos».'},
  kilo:    { enter: "Kilo: «El arroyo perdió su voz. Despierta la caracola, el bambú y el arpa del dosel. El hibisco me enseñará el remate antes del gran Tambor».",      seal: "Kilo: «¡Ahí está! ¡Cuatro notas y el Tambor en calma! La casa vuelve a sonar»." },
  stitcho: { enter: "Stitcho: «¡Mi nave! El Eco la ha descosido pieza a pieza».",                 seal: "Stitcho: «Cosida y brillando. Ningún experimento se queda atrás»." },
  chispin: { enter: "Chispín: «Sin mi chispa el trueno no tiene voz. Conectemos las antenas para que vuelva a cantar».",    seal: "Chispín: «¡PIKA-BUM! El cielo vuelve a reír»." },
  cat:     { enter: "Michi: «Mis medusas lunares se han dormido. Sin ellas no sé soñar».",        seal: "Michi: «Brillan otra vez. El sueño era nuestro, no del Eco»." },
  cuerno:  { enter: "Cuerno: «La aurora está rota en tres prismas. Hay que ordenarla».",          seal: "Cuerno: «I, II, III… la aurora vuelve a pintar el bosque»." },
  dragon:  { enter: "Dragón: «Mis braseros están fríos. El Eco se bebió el fuego del hogar».",    seal: "Dragón: «Cuatro llamas. Ahora el fuego calienta, no asusta»." },
  dino:    { enter: "Dino: «Los fósiles duermen. Con un buen pisotón se despiertan»." ,           seal: "Dino: «¡BUM! La tierra recuerda quiénes somos»." },
  frita:   { enter: "Frita: «Mis patatas doradas han volado a las nubes. ¡A por ellas!».",         seal: "Frita: «Crujientes y calentitas. El banquete vuelve a estar servido»." },
  pizza:   { enter: "Pizza: «Hay clientes con hambre y el Eco apagó mi horno. ¡Reparto exprés!».", seal: "Pizza: «Tres pizzas, tres sonrisas. Eso es Ohana con queso»." },
  yomi:    { enter: "Yomi: «Detecto la firma del Eco en mi red. Sincronicemos los nodos».",       seal: "Yomi: «Red restaurada. Ya sé dónde se esconde: en el Corazón de Ohana»." }
});

export const CHAPTER_ARRIVALS = Object.freeze({
  stitcho: {
    title:'La nave descosida', line:'Stitcho reconoce el ruido de la grúa. En el taller queda sitio para una nave, aunque haya llegado en pedazos.',
    task:'Vuelve a montar la nave', guide:'Lleva cada pieza a su módulo. Usa J para disparar plasma. Al crecer, entra en el raíl desde la izquierda con K.',
    pan:255, pose:'crouch'
  },
  chispin: {
    title:'Antes del próximo trueno', line:'Chispín espera el trueno. Por primera vez, el cielo guarda silencio después del relámpago.',
    task:'Conecta las cuatro antenas', guide:'J corta los arcos y K te ayuda a cruzarlos cuando creces. Ataca al Titán cuando abra el núcleo.',
    pan:280, pose:'idle'
  },
  cuerno: {
    title:'El bosque perdió un color', line:'La aurora se rompe al llegar al espejo. Cuerno ve que la luz todavía intenta pasar.',
    task:'Recompón la aurora', guide:'Pulsa J frente al espejo del alba. Sigue los prismas I, II y III para llegar al guardián.',
    pan:280, pose:'glide'
  },
  dragon: {
    title:'Las últimas brasas', line:'Dragón acerca el hocico a los braseros vacíos. Si sopla despacio, quizá quede algo debajo de las cenizas.',
    task:'Enciende cuatro braseros', guide:'Usa J para prenderlos. Salta dentro de las térmicas para ganar altura y alcanzar al Guardián Ígneo.',
    pan:210, pose:'cast'
  },
  dino: {
    title:'Algo late bajo la piedra', line:'Dino apoya la pata sobre el fósil. Aún se siente el paso de quien dejó esa huella.',
    task:'Despierta las cuatro placas', guide:'Aterriza desde la altura indicada. Salta desde las cornisas y pulsa ↓ en el aire para el pisotón; J mantiene lejos a la fauna.',
    pan:210, pose:'crouch'
  },
  frita: {
    title:'El puesto sigue abierto', line:'Hay un cartel torcido en el mercado. Frita lo endereza antes de mirar hacia las patatas que flotan en las nubes.',
    task:'Alcanza las tres patatas', guide:'Pisa un géiser listo y dirige el vuelo hacia el premio. J permite una corrección durante cada lanzamiento.',
    pan:245, pose:'jump'
  },
  pizza: {
    title:'La primera entrega', line:'El horno se apagó. Aun así, alguien dejó la luz encendida para que Pizza encontrara la puerta.',
    task:'Entrega tres pizzas calientes', guide:'Lee el camino antes de recoger la pizza. Cada entrega abre un horno más cerca del siguiente cliente.',
    pan:230, pose:'run'
  },
  yomi: {
    title:'Una luz en el Observatorio', line:'Yomi enciende el farol. Alguien responde desde la red con una voz demasiado parecida a la suya.',
    task:'Sincroniza cuatro terminales', guide:'Actívalos cuando indiquen AHORA. J prolonga la ventana activa y K contiene disparos.',
    pan:235, pose:'cast'
  },
  ia: {
    title:'La señal que falta', line:'IA compara las grabaciones. El Eco puede repetir cada voz, pero siempre olvida dejar un silencio para la siguiente.',
    task:'Sincroniza cuatro terminales', guide:'Actívalos cuando indiquen AHORA. J prolonga la ventana activa y K contiene disparos.',
    pan:235, pose:'cast'
  }
});

export const FUSION_STORY = Object.freeze({
  procession: "Diez núcleos. Diez sellos encendidos. Al fondo late algo que tiene la voz de toda la familia.",
  intro: ["El Eco recoge las diez canciones robadas…", "…y las cose en un solo cuerpo.", "LA QUIMERA OHANA"],
  phases: {
    2: { name: "ECO DE LA FAMILIA", line: "La Quimera imita las voces de los diez. Ninguna suena a hogar." },
    3: { name: "ERUPCIÓN DE LOS DIEZ", line: "Fuego, trueno y marea a la vez. Las costuras empiezan a brillar." },
    4: { name: "OHANA ROTA", line: "Los ecos se separan y cargan uno a uno. ¡Aguanta, ya casi vuelven a casa!" }
  },
  fall: [
    "Las costuras de la Quimera se sueltan.",
    "Diez luces vuelven, cada una a su héroe.",
    "Ohana significa familia. Y la familia nunca se copia: se cuida."
  ]
});

export const WORLD1_ENDING = Object.freeze({
  kicker: "Mundo 1 completado · La Ruta de los Diez",
  act: "LAS DIEZ CANCIONES VUELVEN A CASA",
  title: "NADIE SE QUEDA ATRÁS",
  jun: "LA QUIMERA SE DESCOSE",
  sub: "Diez sellos, diez recuerdos y una sola familia. Todos han vuelto a casa."
});
