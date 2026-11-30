import {routeStages,routeProgress} from './routes.js';
import {getExercise,groups,exercisesFor,transferExercises} from './catalog.js';
import {practiceTempo} from './pedagogy.js';
import {learningTask} from './curriculum.js';
import {gallopItems,blockRetryTempo,difficultyAction} from './learning-blocks.js';
export const lessonLengths=[5,10,15,20];
export const techniques=['bass-finger','bass-pick'];
export function lessonOptions(route,strings,version=4){
 const base=routeStages(route,strings,version),ids=new Set(base.map(s=>s.exercise));
 return [...base,...exercisesFor(strings).filter(e=>e.group===route&&!ids.has(e.id)&&(version>=3||!transferExercises.some(t=>t.id===e.id))).map(e=>({id:'focus-'+e.id,exercise:e.id,mode:'steady',seconds:version>=4?learningTask(e.id).approachSeconds:60,bpm:e.bpm,accompaniment:version<3?(route==='groove'?'groove':route==='metal'?'double-kick':null):['pedal-riff','low-b-riff','gallop-riff'].includes(e.id)?'double-kick':['root-fifth-octave','octaves','groove-qa','kick-complement','root-motion'].includes(e.id)?'groove':null}))];
}
// Planned duration counts active playing; rest and unsuccessful retries are extra.
export function splitApproaches(seconds){
 const sets=[];let left=seconds;
 while(left>75){const n=left-60<30?45:60;sets.push(n);left-=n;}
 if(left)sets.push(left);return sets;
}
export function currentApproach(plan){
 const item=plan?.items[plan.index];if(!item)return null;
 const index=plan.approachIndex??0;
 const compared=plan.version>=4&&item.compare?plan.results.find(r=>r.stage===item.compare&&!r.deferred):null;
 return {index,count:item.approaches?.length??1,seconds:item.approaches?.[index]??item.seconds,bpm:plan.retryBpm??compared?.approaches?.at(-1)?.bpm??item.bpm};
}
export function remainingLessonSeconds(plan){
 return plan.items.slice(plan.index).reduce((n,s)=>n+s.seconds,0)-(plan.items[plan.index]?.approaches??[]).slice(0,plan.approachIndex??0).reduce((n,s)=>n+s,0);
}
export function makeLesson({route,strings,minutes=10,focus=0,bpm,bank='bass-pick',version=4,stageTempos,block},history=[]){
 const stages=lessonOptions(route,strings,version),base=routeStages(route,strings,version);
 if(![1,2,3,4].includes(version)||!lessonLengths.includes(minutes)||!techniques.includes(bank)||!Number.isInteger(focus)||focus<0||focus>=stages.length||!Number.isInteger(bpm)||bpm<30||bpm>300)throw new RangeError('Invalid lesson');
 // Start at the chosen skill, then work forward. The final stage can be repeated as a focused lesson.
 const chosen=stages[focus];
 if(block!==undefined){if(version!==4||block!=='gallop'||route!=='metal'||![5,10].includes(minutes)||chosen.exercise!=='gallop')throw new RangeError('Invalid block');const items=gallopItems(strings,bpm,minutes);return {route,strings,minutes,focus,bpm,bank,version,block,id:globalThis.crypto?.randomUUID?.()??String(Date.now()),items,index:0,results:[],stageTempos:Object.fromEntries(items.map(s=>[s.id,s.bpm])),approachIndex:0,approachResults:[],retryBpm:null};}
 if(version===4)return buildCurriculumLesson({route,strings,minutes,focus,bpm,bank,stageTempos},stages,base,history);
 const selected=focus<base.length?base.slice(focus):version===3||getExercise(chosen.exercise,strings).beats===7?[chosen]:[chosen,base.at(-1)].filter((s,i,a)=>i===0||s.exercise!==a[0].exercise);
 const weights=selected.reduce((n,s)=>n+s.seconds,0);
 // Allocate quarter-minute units by largest remainder. Retain the original
 // allocation for saved v1 checkpoints so in-progress lessons remain valid.
 const quotas=selected.map(s=>minutes*4*s.seconds/weights);
 const units=quotas.map(q=>Math.max(1,Math.floor(q)));
 let left=minutes*4-units.reduce((n,v)=>n+v,0);
 const order=quotas.map((q,i)=>i).sort((a,b)=>(quotas[b]-units[b])-(quotas[a]-units[a])||a-b);
 for(let i=0;left>0;i++,left--)units[order[i%order.length]]++;
 let allocated=0;const items=selected.map((s,i)=>{
  const seconds=version>=2?units[i]*15:i===selected.length-1?minutes*60-allocated:Math.round(minutes*60*s.seconds/weights);
  allocated+=seconds;
  const tempo=version===3?(i===0?bpm:stageTempos?.[s.id]??practiceTempo(getExercise(s.exercise,strings),s.mode,strings,bank,s.accompaniment,history)):Math.max(30,Math.min(300,Math.round(bpm*s.bpm/stages[focus].bpm)));
  if(!Number.isInteger(tempo)||tempo<30||tempo>300)throw new RangeError('Invalid stage tempo');
  return {...s,seconds,bpm:tempo,accompaniment:s.accompaniment,...(version===3?{approaches:splitApproaches(seconds)}:{})};
 });
 return {version,id:globalThis.crypto?.randomUUID?.()??String(Date.now()),route,strings,minutes,focus,bpm,bank,items,index:0,results:[],...(version===3?{stageTempos:Object.fromEntries(items.map(s=>[s.id,s.bpm])),approachIndex:0,approachResults:[],retryBpm:null}:{})};
}
// Deliberately bounded session: one pass through related tasks, then at most
// one additional approach each if time remains. Never pad a plan with loops.
function buildCurriculumLesson(draft,stages,base,history){
 const {route,strings,minutes,focus,bpm,bank,stageTempos}=draft;
 const chosen=stages[focus],available=exercisesFor(strings),ids=new Set(available.map(e=>e.id));
 const candidates=focus<base.length?base.slice(focus):[chosen];
 if(focus>=base.length){
  let next=learningTask(chosen.exercise)?.transfer;
  while(next&&ids.has(next)&&candidates.length<3&&!candidates.some(s=>s.exercise===next)){
   const e=getExercise(next,strings),existing=base.find(s=>s.exercise===next&&s.mode==='steady');
   candidates.push(existing??{id:'transfer-'+next,exercise:next,mode:'steady',accompaniment:['gallop-riff','pedal-riff','low-b-riff'].includes(next)?'double-kick':['kick-complement','groove-qa','root-motion','root-fifth-octave'].includes(next)?'groove':null,bpm:e.bpm,seconds:learningTask(next).approachSeconds});
   next=learningTask(next)?.transfer;
  }
 }
 let budget=minutes*60;
 const items=[],tempos={};
 for(const [i,s] of candidates.entries()){
  const target=learningTask(s.exercise).approachSeconds;
  if(target>budget)break;
  const tempo=i===0?bpm:stageTempos?.[s.id]??(s.compare&&tempos[s.compare]!==undefined?tempos[s.compare]:practiceTempo(getExercise(s.exercise,strings),s.mode,strings,bank,s.accompaniment,history));
  if(!Number.isInteger(tempo)||tempo<30||tempo>300)throw new RangeError('Invalid stage tempo');
  tempos[s.id]=tempo;items.push({...s,bpm:tempo,seconds:target,approaches:[target]});budget-=target;
 }
 // Longer sessions reinforce the sequence, but no isolated task is stretched
 // indefinitely just to fill the chosen budget.
 for(const item of items){const target=item.approaches[0];if(target<=budget){item.approaches.push(target);item.seconds+=target;budget-=target;}}
 return {...draft,version:4,id:globalThis.crypto?.randomUUID?.()??String(Date.now()),items,index:0,results:[],stageTempos:tempos,approachIndex:0,approachResults:[],retryBpm:null};
}
export function suggestedPrerequisites(exercise,strings,bank,history){
 return (learningTask(exercise)?.prerequisites??[]).filter(id=>!history.some(r=>r.exercise===id&&r.strings===strings&&r.technique===bank&&r.rating==='clean'&&r.completed&&r.reference===false&&!r.paused&&!r.audioMuted));
}
export function restoreLesson(raw,strings){
 if(!raw||![1,2,3,4].includes(raw.version)||raw.strings!==strings||!Object.hasOwn(groups,raw.route)||typeof raw.id!=='string'||!Array.isArray(raw.results))return null;
 try{
  const expected=makeLesson(raw);
  if(!Array.isArray(raw.items)||JSON.stringify(raw.items)!==JSON.stringify(expected.items)||!Number.isInteger(raw.index)||raw.index<0||raw.index>=expected.items.length||raw.results.length!==raw.index||raw.results.some((r,i)=>r.stage!==expected.items[i].id||!['clean','okay','hard'].includes(r.rating)))return null;
  if(raw.version>=3){const item=raw.items[raw.index];if(!Number.isInteger(raw.approachIndex)||raw.approachIndex<0||raw.approachIndex>=item.approaches.length||!Array.isArray(raw.approachResults)||raw.approachResults.length!==raw.approachIndex||raw.approachResults.some((r,i)=>r.stage!==item.id||r.rating!=='clean'||r.seconds!==item.approaches[i]||!Number.isInteger(r.bpm)||r.bpm<30||r.bpm>300)||raw.retryBpm!==null&&(!Number.isInteger(raw.retryBpm)||raw.retryBpm<30||raw.retryBpm>300))return null;}
  return raw;
 }catch{return null;}
}
export function lessonDecision(plan,record){
 const item=plan?.items[plan.index],approach=currentApproach(plan);
 if(!item||!record||record.lessonId!==plan.id||record.lessonIndex!==plan.index||plan.version>=3&&(record.lessonApproach!==approach.index||record.strings!==plan.strings||record.technique!==plan.bank)||record.exercise!==item.exercise||record.mode!==item.mode||record.accompaniment!==item.accompaniment)return 'mismatch';
 if(!['clean','okay','hard'].includes(record.rating))return 'unrated';
 if(record.rating==='hard')return plan.version>=4?'diagnose':'slow';
 if(!record.completed||record.seconds<approach.seconds)return 'incomplete';
 if(record.rating!=='clean')return 'repeat';
 if(record.reference!==false)return 'unassisted';
 if(record.paused||record.audioMuted||record.initialBpm!==record.bpm||!Number.isFinite(record.bpm)||record.bpm<30||record.bpm>300||record.points?.some(p=>p.bpm!==record.bpm))return 'stable';
 return 'advance';
}
export function retryLesson(plan,record){
 if(!plan||plan.version<3||lessonDecision(plan,record)==='mismatch')return plan;
 const bpm=Number.isInteger(record.initialBpm)?record.initialBpm:currentApproach(plan).bpm;
 const reason=plan.block==='gallop'&&record.rating!=='clean'?difficultyAction(plan.items[plan.index],record.difficulty,'en')?.id:null;
 return {...plan,retryBpm:plan.block==='gallop'?blockRetryTempo(bpm,reason):Math.max(30,Math.min(300,bpm-(plan.version<4&&record.rating==='hard'?5:0)))};
}
export function advanceLesson(plan,record){
 if(lessonDecision(plan,record)!=='advance')return null;
 const item=plan.items[plan.index],approach=currentApproach(plan);
 const result={stage:item.id,rating:'clean',seconds:approach.seconds,bpm:record.bpm};
 if(plan.version>=3){
  const attempts=[...plan.approachResults,result];
  if(approach.index+1<approach.count)return {...plan,approachIndex:approach.index+1,approachResults:attempts,retryBpm:record.bpm};
  const summary={stage:item.id,rating:'clean',seconds:item.seconds,bpm:Math.min(...attempts.map(r=>r.bpm)),approaches:attempts};
  return {...plan,index:plan.index+1,results:[...plan.results,summary],approachIndex:0,approachResults:[],retryBpm:null};
 }
 return {...plan,index:plan.index+1,results:[...plan.results,result]};
}
// Deliberate navigation is not evidence of successful execution.
export function deferLesson(plan,record){
 if(!plan||!['clean','okay','hard'].includes(record?.rating)||lessonDecision(plan,record)==='mismatch'||lessonDecision(plan,record)==='advance')return null;
 const item=plan.items[plan.index],attempts=plan.approachResults??[];
 const result={stage:item.id,rating:record.rating,seconds:attempts.reduce((sum,r)=>sum+r.seconds,0)+Math.min(currentApproach(plan).seconds,Math.max(0,record.seconds)),bpm:record.bpm,deferred:true};
 return {...plan,index:plan.index+1,results:[...plan.results,result],...(plan.version>=3?{approachIndex:0,approachResults:[],retryBpm:null}:{})};
}
export function lessonDraft(route,strings,history,bank='bass-pick'){
 const progress=routeProgress(route,strings,history,{bank});
 return {route,strings,minutes:10,focus:progress.index,bpm:progress.bpm,bank,version:4};
}
export function lessonCriterion(item,lang){
 if(item.exercise==='kick-complement'&&item.accompaniment==='groove')return lang==='ru'?'Совпадение с бочкой на первой и третьей долях, независимые атаки между ними.':'Align with the kick on beats one and three; independent attacks in between.';
 if(item.exercise==='root-motion'&&item.accompaniment==='groove')return lang==='ru'?'Меняй опорную ноту на первой доле такта.':'Change the root on each downbeat.';
 if(item.accompaniment==='lock')return lang==='ru'?'Совпадение каждой атаки с бочкой.':'Match each attack to the kick.';
 if(item.accompaniment==='double-kick')return lang==='ru'?'Сохраняй свой рисунок поверх непрерывной двойной педали.':'Keep your own pattern over continuous double kick.';
 if(item.accompaniment==='groove')return lang==='ru'?'Сохраняй рисунок независимо от ударов бочки.':'Keep the pattern independent of the kick.';
 return '';
}
