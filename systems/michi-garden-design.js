// V654: a spatial chapter, not a row of interchangeable doors.
// Stable passage, farol and memory IDs keep earned saves compatible.
export function authorMichiGarden(room){
 const r=room.michiSanctuary;if(!r)return room;
 // Passage geography, floors and memory placement live in the base
 // authoring (michi-sanctuary.js) — this layer only adds the garden's
 // mechanisms, moments and atmosphere on top of that single source.
 r.garden={version:654,bridge:{x:5010,y:1134,w:240,h:24},
  mechanisms:[
   {id:'rain',kind:'bridge',x:4840,floor:1134,label:'Rueda de la lluvia',action:'E · regar las raíces y tender el puente'},
   {id:'hush',kind:'bell',x:2150,floor:1860,label:'Campana de las raíces',action:'E · calmar la fauna cercana'},
   {id:'wind',kind:'wind',x:6790,floor:620,label:'Flor del viento',action:'E · despertar la corriente ascendente'}
  ],
  moments:[
   {id:'bench',x:4030,floor:1134,title:'UN SITIO PARA TI',text:'La bufanda sigue en el banco. Alguien la dejó aquí porque sabía que volverías.'},
   {id:'roots',x:2600,floor:1860,title:'NO ESTABAS SOLO',text:'Bajo las raíces hay diez marcas pequeñas. La familia también tuvo miedo. Siguieron juntos.'},
   {id:'sky',x:7540,floor:620,title:'LA LUZ QUE DEJAS',text:'Michi no necesita ser enorme para alumbrar el camino de quien viene detrás.'}
  ],wind:{x:6650,y:290,w:250,h:330}};
 room.hint='El jardín responde a tus manos: riega las raíces, calma la cripta y despierta el viento. El balcón guarda la memoria; la Polilla espera al otro lado del laberinto.';
 r.version=654;return room;
}
