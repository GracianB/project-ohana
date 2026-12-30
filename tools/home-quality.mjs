// HOME acceptance orchestration. Each lane is independent; a failed prerequisite
// blocks only its dependent tasks. Evidence records exit status, never credentials.
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath,pathToFileURL } from 'node:url';

const root=fileURLToPath(new URL('../',import.meta.url));
const task=(id,script,minutes=8,requires=[])=>({id,args:[script],minutes,requires});
export const LANES={
 core:[
  {id:'unit',unit:true,minutes:12,requires:[]},
  task('release','tools/release-gate.mjs',3)
 ],
 entry:[
  task('startup','tests/browser/v622-startup.mjs'),
  task('constellation','tests/browser/v500-constellation.mjs'),
  task('story','tests/browser/v501-story-experience.mjs'),
  task('public-entry','tests/browser/v635-public-entry.mjs')
 ],
 art:[
  task('atlas','tests/browser/v639-atlas.mjs'),
  task('atlas-layout','tests/browser/home-atlas-layout.mjs',5),
  task('cast','tests/browser/home-cast.mjs'),
  task('touch','tests/browser/v655-touch-layout.mjs'),
  task('visual','tests/browser/visual-regression.mjs',12)
 ],
 worlds:[
  task('michi-journey','tests/browser/v800-michi-journey.mjs',12),
  task('michi-collection','tests/browser/v800-michi-collection.mjs',15,['michi-journey']),
  task('michi-secrets','tests/browser/v800-secrets.mjs',8)
 ],
 campaign:[
  task('continuous-campaign','tests/browser/v513-full-campaign.mjs',30),
  task('earned-release-polish','tests/browser/v623-release-polish.mjs',8,['continuous-campaign']),
  task('all-earned-memories','tests/browser/v513-all-memories.mjs',55,['continuous-campaign']),
  task('reward-replays','tests/browser/v600-reward-replays.mjs',12,['all-earned-memories']),
  task('memory-save','tests/browser/v513-memory-save.mjs',12,['all-earned-memories'])
 ],
 ocean:[
  task('ocean-journey','tests/browser/v801-ocean-journey.mjs',20),
  task('ocean-routes','tests/browser/v804-nacar-routes.mjs',15),
  task('aquarium-return','tests/browser/v800-secrets.mjs',10)
 ],
 combat:[
  task('crests','tests/browser/home-attack-crests.mjs',12),
  task('all-u-protection','tests/browser/all-hero-u-protection.mjs',6),
  task('power-feedback','tests/browser/v501-power-feedback.mjs',12),
  task('pressure','tests/browser/v513-pressure.mjs',10)
 ],
 optical:[
  task('growth','tests/browser/character-size.mjs',8),
  task('motion','tests/browser/v459-motion.mjs',8),
  task('rigs','tests/browser/home-fusion-art.mjs',12)
 ],
 performance:[
  task('performance','tests/browser/v513-performance.mjs',15)
 ],
 together:[
  task('local-room','tests/browser/multiplayer-e2e.mjs',10),
  task('local-adventure','tests/browser/v604-adventure-network.mjs',10),
  task('local-versus','tests/browser/v604-versus-match.mjs',12),
  task('local-finale','tests/browser/v604-finale-network.mjs',12)
 ]
};

export function validatePlan(plan){
 const seen=new Set();
 for(const t of plan){
  if(!t.id||seen.has(t.id))throw Error('Missing/duplicate task id: '+t.id);
  if(!Number.isFinite(t.minutes)||t.minutes<=0)throw Error('Invalid timeout: '+t.id);
  for(const prerequisite of t.requires||[])if(!seen.has(prerequisite))throw Error('Unknown or forward prerequisite: '+prerequisite);
  seen.add(t.id);
 }
}

export function executeTask(t,{cwd=root,env=process.env}={}){
 const safeEnv=Object.fromEntries(Object.entries(env).filter(([k])=>!/^OHANA_/i.test(k)));
 const args=t.unit?['--test',...fs.readdirSync(path.join(cwd,'tests')).filter(f=>f.endsWith('.js')).sort().map(f=>path.join('tests',f))]:t.args;
 if(t.unit&&args.length===1)throw Error('No unit tests found');
 if(!t.unit&&!fs.existsSync(path.join(cwd,args[0])))throw Error('Missing test: '+args[0]);
 return spawnSync(process.execPath,args,{cwd,env:safeEnv,stdio:'inherit',timeout:t.minutes*60_000,killSignal:'SIGTERM'});
}

export function runLane(plan,{execute=executeTask,now=Date.now,onResult=()=>{}}={}){
 validatePlan(plan);
 const results=[];
 for(const t of plan){
  const blocked=(t.requires||[]).filter(id=>results.find(r=>r.id===id)?.status!=='pass');
  if(blocked.length){
   results.push({id:t.id,status:'blocked',blockedBy:blocked,durationMs:0});
  }else{
   const start=now();let result,error;
   try{result=execute(t);}catch(e){error=e;}
   const passed=!error&&!result?.error&&!result?.signal&&result?.status===0;
   results.push({id:t.id,status:passed?'pass':'fail',exitCode:result?.status??null,signal:result?.signal??null,errorCode:result?.error?.code||error?.code||(error?'EXECUTION_ERROR':null),durationMs:Math.max(0,now()-start)});
  }
  onResult(results.map(r=>({...r})));
 }
 return {status:results.length&&results.every(r=>r.status==='pass')?'pass':'fail',results};
}

function main(){
 const lane=process.argv[2];
 if(lane==='--list'){console.log(JSON.stringify(LANES,null,2));return;}
 if(!Object.hasOwn(LANES,lane)){console.error('Choose: '+Object.keys(LANES).join(', '));process.exitCode=2;return;}
 const dir=path.join(root,'test-results','home','reports');fs.mkdirSync(dir,{recursive:true});
 const file=path.join(dir,lane+'.json');
 const revision=spawnSync('git',['rev-parse','HEAD'],{cwd:root,encoding:'utf8'}).stdout?.trim()||null;
 const startedAt=new Date().toISOString();
 const write=(status,results)=>{
  const report={schema:1,lane,status,revision,node:process.version,startedAt,updatedAt:new Date().toISOString(),scope:lane==='together'?'local simulated network; not public two-device acceptance':'automated checks; not human aesthetic or difficulty approval',results};
  fs.writeFileSync(file,JSON.stringify(report,null,2)+'\n');
 };
 write('running',[]);
 const result=runLane(LANES[lane],{onResult:results=>write('running',results)});
 write(result.status,result.results);
 console.log('HOME '+lane+': '+result.status+' · '+result.results.map(r=>r.id+'='+r.status).join(', '));
 if(result.status!=='pass')process.exitCode=1;
}
if(process.argv[1]&&pathToFileURL(path.resolve(process.argv[1])).href===import.meta.url)main();
