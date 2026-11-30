import {describe,it,expect} from 'vitest';
import {makeLesson,restoreLesson,advanceLesson,lessonDraft,lessonOptions,lessonLengths,techniques,currentApproach,lessonDecision,retryLesson,remainingLessonSeconds,deferLesson} from './lesson.js';
import {groups,exercisesFor} from './catalog.js';
import {supportsMode} from './pedagogy.js';
import {getExercise} from './catalog.js';
import {routeProgress,routeStages} from './routes.js';
import {learningTask} from './curriculum.js';
describe('guided bass lesson journey',()=>{
 it('offers the full instrument catalog rather than four locked exercises',()=>{
  for(const strings of [4,5]){
   const options=Object.keys(groups).flatMap(route=>lessonOptions(route,strings).map(s=>s.exercise));
   expect(exercisesFor(strings).every(e=>options.includes(e.id))).toBe(true);
   for(const route of Object.keys(groups))for(const [focus,option] of lessonOptions(route,strings).entries())for(const minutes of lessonLengths)for(const bank of techniques){
    const plan=makeLesson({route,strings,focus,minutes,bank,bpm:option.bpm});
    expect(plan.items[0].exercise).toBe(option.exercise);
    expect(plan.items.reduce((n,s)=>n+s.seconds,0)).toBeLessThanOrEqual(minutes*60);
    expect(plan.items.every(s=>s.approaches.length<=2&&s.approaches.every(a=>a===learningTask(s.exercise).approachSeconds))).toBe(true);
    expect(plan.items.every(s=>supportsMode(getExercise(s.exercise,strings),s.mode)&&s.seconds>0&&s.seconds%15===0)).toBe(true);
    expect(restoreLesson(JSON.parse(JSON.stringify(plan)),strings)).toEqual(plan);
   }
  }
 });
 it('requires an independent clean attempt; retries do not advance',()=>{
  const plan=makeLesson({...lessonDraft('metal',5,[]),minutes:5,focus:1,bpm:80,version:3}),s=plan.items[0],a=currentApproach(plan);
  const record={lessonId:plan.id,lessonIndex:0,lessonApproach:0,strings:5,technique:plan.bank,exercise:s.exercise,mode:s.mode,seconds:a.seconds,bpm:a.bpm,initialBpm:a.bpm,reference:false,accompaniment:s.accompaniment,completed:true,rating:'clean'};
  for(const changes of [{completed:false},{rating:null},{rating:'hard'},{rating:'okay'},{lessonIndex:1},{lessonApproach:1},{reference:true},{reference:undefined},{paused:true},{audioMuted:true},{bpm:a.bpm+1},{technique:'bass-finger'}])expect(advanceLesson(plan,{...record,...changes})).toBeNull();
  expect(lessonDecision(plan,{...record,rating:'hard'})).toBe('slow');
  const deferred=deferLesson(plan,{...record,rating:'hard'});expect(deferred.index).toBe(1);expect(deferred.results[0].deferred).toBe(true);expect(restoreLesson(deferred,5)).toEqual(deferred);expect(deferLesson(plan,record)).toBeNull();
  const retry=retryLesson(plan,{...record,rating:'hard'});expect(currentApproach(retry).bpm).toBe(a.bpm-5);expect(restoreLesson(retry,5)).toEqual(retry);
  let next=advanceLesson(plan,record);expect(next.index).toBe(0);expect(next.approachIndex).toBe(1);
  expect(remainingLessonSeconds(next)).toBe(300-a.seconds);expect(restoreLesson(next,5)).toEqual(next);
  while(next.index===0){const attempt=currentApproach(next);next=advanceLesson(next,{...record,lessonApproach:attempt.index,seconds:attempt.seconds});}
  expect(next.index).toBe(1);expect(next.results[0].rating).toBe('clean');expect(restoreLesson(next,5)).toEqual(next);expect(restoreLesson(next,4)).toBeNull();
 });
 it('keeps subsequent tempos independent and bounds all new approaches',()=>{
  const plan=makeLesson({...lessonDraft('rhythm',4,[]),bpm:200,minutes:20});
  expect(plan.items[0].bpm).toBe(200);expect(plan.items[1].bpm).toBe(80);
  for(const item of plan.items){expect(item.approaches.reduce((a,b)=>a+b,0)).toBe(item.seconds);expect(item.approaches.every(n=>n===learningTask(item.exercise).approachSeconds)).toBe(true);expect(item.approaches.length).toBeLessThanOrEqual(2);}
  const old=makeLesson({...lessonDraft('rhythm',4,[]),version:2});expect(restoreLesson(old,4)).toEqual(old);
 });
 it('isolates optional focus work instead of adding an unrelated final exercise',()=>{
  const focus=lessonOptions('groove',4).findIndex(s=>s.exercise==='root-fifth-octave');
  const plan=makeLesson({route:'groove',strings:4,focus,bpm:75,minutes:5});
  expect(plan.items.map(s=>s.exercise)).toEqual(['root-fifth-octave','root-motion','groove-qa']);expect(plan.items[0].accompaniment).toBe('groove');
  const legacyFocus=lessonOptions('metal',4,2).findIndex(s=>s.exercise==='bursts');
  const old=makeLesson({route:'metal',strings:4,focus:legacyFocus,bpm:85,minutes:5,version:2});expect(old.items[0].accompaniment).toBe('double-kick');expect(restoreLesson(old,4)).toEqual(old);
 });
 it('can record advanced self-assessed material without claiming earlier stages',()=>{
  const route=routeProgress('metal',5,[]),s=route.stages[2];
  const record={route:'metal',routeStage:s.id,strings:5,exercise:s.exercise,mode:s.mode,seconds:s.seconds,bpm:s.bpm,initialBpm:s.bpm,reference:false,accompaniment:s.accompaniment,completed:true,rating:'clean'};
  const progress=routeProgress('metal',5,[record]);
  expect(progress.done[2]).toBe(true);expect(progress.done.filter(Boolean)).toHaveLength(1);expect(progress.passed).toBe(1);
  expect(routeProgress('metal',5,[{...record,reference:true}]).passed).toBe(0);
 });
});
it('preserves an existing v1 checkpoint with non-rounded durations',()=>{const old=makeLesson({...lessonDraft('groove',5,[]),version:1});expect(old.version).toBe(1);expect(restoreLesson(old,5)).toEqual(old);expect(makeLesson(lessonDraft('groove',5,[])).items.every(s=>s.seconds%15===0)).toBe(true);});

it('v4 keeps diagnostic retry tempo, records the full tempo range, and respects transfer comparison',()=>{
 const plan=makeLesson({...lessonDraft('metal',4,[]),minutes:20,bpm:80,focus:2});
 expect(plan.items[0].exercise).toBe('gallop');expect(plan.items[1].bpm).toBe(80);expect(plan.items[2].bpm).toBe(80);
 const item=plan.items[0],a=currentApproach(plan),r={lessonId:plan.id,lessonIndex:0,lessonApproach:0,strings:4,technique:plan.bank,exercise:item.exercise,mode:item.mode,accompaniment:item.accompaniment,completed:true,reference:false,bpm:80,initialBpm:80,seconds:a.seconds,rating:'clean'};
 expect(lessonDecision(plan,{...r,rating:'hard'})).toBe('diagnose');expect(currentApproach(retryLesson(plan,{...r,rating:'hard'})).bpm).toBe(80);
 const next=advanceLesson(plan,r);expect(next.approachIndex).toBe(1);
 const finished=advanceLesson(next,{...r,lessonApproach:1,bpm:75,initialBpm:75});expect(finished.results[0].approaches.map(x=>x.bpm)).toEqual([80,75]);expect(currentApproach(finished).bpm).toBe(75);
 expect(restoreLesson(finished,4)).toEqual(finished);
});
it('new plans cover more distinct tasks when the budget grows',()=>{
 const a=makeLesson({...lessonDraft('metal',5,[]),minutes:5}),b=makeLesson({...lessonDraft('metal',5,[]),minutes:20});
 expect(b.items.length).toBeGreaterThan(a.items.length);
 expect(b.items.some(x=>x.exercise==='low-b-riff')).toBe(true);
 expect(a.items.every((x,i)=>x.exercise===b.items[i].exercise)).toBe(true);
});