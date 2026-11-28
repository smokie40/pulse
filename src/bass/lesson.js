import {routeStages,routeProgress} from './routes.js';
import {getExercise,groups,exercisesFor} from './catalog.js';
export const lessonLengths=[5,10,15,20];
export const techniques=['bass-finger','bass-pick'];
export function lessonOptions(route,strings){
 const base=routeStages(route,strings),ids=new Set(base.map(s=>s.exercise));
 return [...base,...exercisesFor(strings).filter(e=>e.group===route&&!ids.has(e.id)).map(e=>({id:'focus-'+e.id,exercise:e.id,mode:'steady',seconds:60,bpm:e.bpm,accompaniment:route==='groove'?'groove':route==='metal'?'double-kick':null}))];
}
export function makeLesson({route,strings,minutes=10,focus=0,bpm,bank='bass-pick'},history=[]){
 const stages=lessonOptions(route,strings),base=routeStages(route,strings);
 if(!lessonLengths.includes(minutes)||!techniques.includes(bank)||!Number.isInteger(focus)||focus<0||focus>=stages.length||!Number.isInteger(bpm)||bpm<30||bpm>300)throw new RangeError('Invalid lesson');
 // Start at the chosen skill, then work forward. The final stage can be repeated as a focused lesson.
 const chosen=stages[focus];
 const selected=focus<base.length?base.slice(focus):getExercise(chosen.exercise,strings).beats===7?[chosen]:[chosen,base.at(-1)].filter((s,i,a)=>i===0||s.exercise!==a[0].exercise);
 const weights=selected.reduce((n,s)=>n+s.seconds,0);
 let allocated=0;const items=selected.map((s,i)=>{
  const seconds=i===selected.length-1?minutes*60-allocated:Math.round(minutes*60*s.seconds/weights);
  allocated+=seconds;
  const tempo=Math.max(30,Math.min(300,Math.round(bpm*s.bpm/stages[focus].bpm)));
  return {...s,seconds,bpm:tempo,accompaniment:s.accompaniment};
 });
 return {version:1,id:globalThis.crypto?.randomUUID?.()??String(Date.now()),route,strings,minutes,focus,bpm,bank,items,index:0,results:[]};
}
export function restoreLesson(raw,strings){
 if(!raw||raw.version!==1||raw.strings!==strings||!Object.hasOwn(groups,raw.route)||typeof raw.id!=='string'||!Array.isArray(raw.results))return null;
 try{
  const expected=makeLesson(raw);
  if(!Array.isArray(raw.items)||JSON.stringify(raw.items)!==JSON.stringify(expected.items)||!Number.isInteger(raw.index)||raw.index<0||raw.index>=expected.items.length||raw.results.length!==raw.index||raw.results.some((r,i)=>r.stage!==expected.items[i].id||!['clean','okay','hard'].includes(r.rating)))return null;
  return raw;
 }catch{return null;}
}
export function advanceLesson(plan,record){
 if(!plan||record?.lessonId!==plan.id||record.lessonIndex!==plan.index||!record.completed||!['clean','okay','hard'].includes(record.rating))return null;
 const item=plan.items[plan.index];
 if(record.exercise!==item.exercise||record.mode!==item.mode||record.seconds<item.seconds||record.reference!==false||record.accompaniment!==item.accompaniment)return null;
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
