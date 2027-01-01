// ohana-837 · Voz hiperactiva de Chispín: bancos puros, selección determinista.
export const CHISPIN_LINES=Object.freeze({
 selector:["¿Yo? ¡YO! ¡Ya estoy corriendo, elige rápido!","Prometo no electrocutar a nadie. Hoy. Quizá.","¡Tres, dos, uno, YA FUI!"],
 combat:["¡Marca, marca, MARCA!","¿Eso era tu plan? ¡El mío hace BZZZT!","¡No parpadees, que me lo pierdo!"],
 overload:["¡SOBRECARGA! ¡TODO A LA VEZ!","¡PIKA-BUM!","¡Conté hasta tres y explotó!"],
 boss:["¡Grande! ¡Perfecto, más sitio para los rayos!","Titán, ¿eh? Yo traigo el enchufe.","¡No te muevas, que te estoy marcando!"],
 idle:["Estoy quieto. Por dentro no.","Cinco segundos de siesta. Cuatro. Tres. ¡YA!","Zzz… bzz… zzz…"],
 rest:["Ovillo modo: activado. Sueño eléctrico: cargando.","No duermo. Recargo con los ojos cerrados.","Si ronco en morse, es BZZZT."],
 hurt:["¡Ay! ¡Eso ha picado!","¡Estoy bien! ¡Estoy eléctrico!","¡Ese golpe cuenta como carga, eh!"],
 victory:["¡Y ni me he despeinado! Bueno, un poco.","¡Conté los rayos y sobró uno!","¡Otra vez! ¡Otra vez! ¿No? Vale."],
 collect:["¡Mío! ¡Brilla! ¡Mío otra vez!","¡Lo he visto primero! ¡Y segundo también!","¡Brillo detectado! ¡Chispín en camino!"],
 camp:["Respira… ya. ¿Ya está? ¡He meditado 0,3 segundos!","¡Contaré ovejas eléctricas! Una, dos, BZZZT.","Puedo partir el cielo. Pero primero, un abrazo."],
 duo:["¡Tú marcas el ritmo, yo pongo el BZZZT!","¡Si te cansas, te empujo con un rayo!","¡Equipo relámpago! Nombre provisional. ¡A correr!"]});
export const chispinLine=(ctx,seed=0)=>{const p=CHISPIN_LINES[ctx]||CHISPIN_LINES.idle;return p[Math.abs(Math.floor(seed))%p.length];};
