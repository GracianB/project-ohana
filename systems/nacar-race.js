// Route records belong to one complete run. Never combine unrelated sector bests.
export function validRaceSplits(raw,route,best){
 if(!route||!Array.isArray(raw)||raw.length!==route.rings.length||!Number.isInteger(best)||best<1||best>=route.limit)return null;
 let prev=0;
 for(const t of raw){if(!Number.isInteger(t)||t<=prev||t>best)return null;prev=t;}
 return prev===best?[...raw]:null;
}
export function cleanRaceSplits(raw,routes,times){
 const out={};
 for(const route of routes||[]){const splits=validRaceSplits(raw?.[route.id],route,times?.[route.id]);if(splits)out[route.id]=splits;}
 return out;
}
export function raceComparison(run,route,times,splits){
 const best=times?.[route.id],reference=validRaceSplits(splits?.[route.id],route,best);
 const index=run?.ring-1;
 const actual=run?.splits?.[index];
 if(!reference||!Number.isInteger(actual)||index<0||index>=reference.length)return null;
 return {ring:index+1,delta:actual-reference[index],actual,reference:reference[index]};
}
export function formatRaceDelta(ticks){
 if(!Number.isInteger(ticks))return '';
 if(ticks===0)return 'Igual al récord';
 const seconds=(Math.abs(ticks)/60).toFixed(2).replace('.',',');
 return (ticks<0?'−':'+')+seconds+' s vs. récord';
}
export function recordRaceFinish(times,splits,route,elapsed,runSplits){
 const recorded=validRaceSplits(runSplits,route,elapsed);
 if(!recorded)return {accepted:false,best:false};
 const old=times[route.id],validOld=Number.isInteger(old)&&old>0&&old<route.limit;
 const best=!validOld||elapsed<old;
 if(best){times[route.id]=elapsed;splits[route.id]=recorded;}
 else if(elapsed===old&&!validRaceSplits(splits[route.id],route,old))splits[route.id]=recorded;
 return {accepted:true,best};
}
