import {routeStages,routeProgress} from './routes.js';
import {getExercise,groups,exercisesFor} from './catalog.js';
export const lessonLengths=[5,10,15,20];
export const techniques=['bass-finger','bass-pick'];
export function lessonOptions(route,strings){
 const base=routeStages(route,strings),ids=new Set(base.map(s=>s.exercise));
 return [...base,...exercisesFor(strings).filter(e=>e.group===route&&!ids.has(e.id)).map(e=>({id:'focus-'+e.id,exercise:e.id,mode:'steady',seconds:60,bpm:e.bpm,accompaniment:route==='groove'?'groove':route==='metal'?'double-kick':null}))];
}
export function makeLesson({route,strings,minutes=10,focus=0,bpm,bank='bass-pick',version=2},history=[]){
 const stages=lessonOptions(route,strings),base=routeStages(route,strings);
 if(![1,2].includes(version)||!lessonLengths.includes(minutes)||!techniques.includes(bank)||!Number.isInteger(focus)||focus<0||focus>=stages.length||!Number.isInteger(bpm)||bpm<30||bpm>300)throw new RangeError('Invalid lesson');
 // Start at the chosen skill, then work forward. The final stage can be repeated as a focused lesson.
 const chosen=stages[focus];
 const selected=focus<base.length?base.slice(focus):getExercise(chosen.exercise,strings).beats===7?[chosen]:[chosen,base.at(-1)].filter((s,i,a)=>i===0||s.exercise!==a[0].exercise);
 const weights=selected.reduce((n,s)=>n+s.seconds,0);
 // Allocate quarter-minute units by largest remainder. Retain the original
 // allocation for saved v1 checkpoints so in-progress lessons remain valid.
 const quotas=selected.map(s=>minutes*4*s.seconds/weights);
 const units=quotas.map(q=>Math.max(1,Math.floor(q)));
 let left=minutes*4-units.reduce((n,v)=>n+v,0);
 const order=quotas.map((q,i)=>i).sort((a,b)=>(quotas[b]-units[b])-(quotas[a]-units[a])||a-b);
 for(let i=0;left>0;i++,left--)units[order[i%order.length]]++;
 let allocated=0;const items=selected.map((s,i)=>{
  const seconds=version===2?units[i]*15:i===selected.length-1?minutes*60-allocated:Math.round(minutes*60*s.seconds/weights);
  allocated+=seconds;
  const tempo=Math.max(30,Math.min(300,Math.round(bpm*s.bpm/stages[focus].bpm)));
  return {...s,seconds,bpm:tempo,accompaniment:s.accompaniment};
 });
 return {version,id:globalThis.crypto?.randomUUID?.()??String(Date.now()),route,strings,minutes,focus,bpm,bank,items,index:0,results:[]};
}
export function restoreLesson(raw,strings){
 if(!raw||![1,2].includes(raw.version)||raw.strings!==strings||!Object.hasOwn(groups,raw.route)||typeof raw.id!=='string'||!Array.isArray(raw.results))return null;
 try{
  const expected=makeLesson(raw);
  if(!Array.isArray(raw.items)||JSON.stringify(raw.items)!==JSON.stringify(expected.items)||!Number.isInteger(raw.index)||raw.index<0||raw.index>=expected.items.length||raw.results.length!==raw.index||raw.results.some((r,i)=>r.stage!==expected.items[i].id||!['clean','okay','hard'].includes(r.rating)))return null;
  return raw;
 }catch{return null;}
}
export function advanceLesson(plan,record){
 if(!plan||record?.lessonId!==plan.id||record.lessonIndex!==plan.index||!record.completed||!['clean','okay','hard'].includes(record.rating))return null;
 const item=plan.items[plan.index];
 if(record.exercise!==item.exercise||record.mode!==item.mode||record.seconds<item.seconds||typeof record.reference!=='boolean'||record.accompaniment!==item.accompaniment)return null;
 const results=[...plan.results,{stage:item.id,rating:record.rating,seconds:record.seconds,bpm:record.bpm}];
 return {...plan,index:plan.index+1,results};
}
export function lessonDraft(route,strings,history){
 const progress=routeProgress(route,strings,history);
 return {route,strings,minutes:10,focus:progress.index,bpm:progress.bpm,bank:'bass-pick'};
}
export function lessonCriterion(item,lang){
 if(item.accompaniment==='lock')return lang==='ru'?'Совпадение каждой атаки с бочкой.':'Match each attack to the kick.';
 if(item.accompaniment==='double-kick')return lang==='ru'?'Сохраняй свой рисунок поверх непрерывной двойной педали.':'Keep your own pattern over continuous double kick.';
 if(item.accompaniment==='groove')return lang==='ru'?'Сохраняй рисунок независимо от ударов бочки.':'Keep the pattern independent of the kick.';
 return '';
}
