// Isolated rehearsal controller. A new connection or focus epoch must see
// neutral controls before it can move the training avatar or pause.
export function practicePadIntent(pad,previous=null){
 const empty={left:false,right:false,jump:false,pause:false,state:null};
 if(!pad?.connected)return empty;
 const pressed=i=>!!pad.buttons?.[i]?.pressed;
 const axis=Number.isFinite(pad.axes?.[0])?pad.axes[0]:0;
 const left=pressed(14)||axis<-.35,right=pressed(15)||axis>.35,jump=pressed(0),pause=pressed(1)||pressed(9);
 const identity=String(pad.index??0)+'|'+String(pad.id??'');
 const same=previous?.identity===identity,neutral=!left&&!right&&!jump&&!pause;
 const armed=!!(same&&previous.armed||neutral);
 const state={identity,armed,pause};
 if(!same||!previous.armed)return {...empty,state};
 return {left:left&&!right,right:right&&!left,jump,pause:pause&&!previous.pause,state};
}

// Extended battle mapping. All six held controls plus pause must be neutral
// on a new identity, otherwise a held X could attack immediately on reconnect.
export function battlePadIntent(pad,previous=null){
 const empty={left:false,right:false,jump:false,attack:false,interact:false,drop:false,pause:false,state:null};
 if(!pad?.connected)return empty;
 const pressed=i=>!!pad.buttons?.[i]?.pressed;
 const axis=Number.isFinite(pad.axes?.[0])?pad.axes[0]:0,vertical=Number.isFinite(pad.axes?.[1])?pad.axes[1]:0;
 const left=pressed(14)||axis<-.35,right=pressed(15)||axis>.35,jump=pressed(0),attack=pressed(2),interact=pressed(3),drop=pressed(13)||vertical>.35,pause=pressed(1)||pressed(9);
 const identity=String(pad.index??0)+'|'+String(pad.id??''),same=previous?.identity===identity,neutral=!left&&!right&&!jump&&!attack&&!interact&&!drop&&!pause;
 const state={identity,armed:!!(same&&previous.armed||neutral),pause};
 if(!same||!previous.armed)return {...empty,state};
 return {left:left&&!right,right:right&&!left,jump,attack,interact,drop,pause:pause&&!previous.pause,state};
}
