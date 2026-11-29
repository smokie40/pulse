import {describe,it,expect} from 'vitest';
import {makeLesson,restoreLesson,advanceLesson,lessonDraft,lessonOptions,lessonLengths,techniques} from './lesson.js';
import {groups,exercisesFor} from './catalog.js';
import {supportsMode} from './pedagogy.js';
import {getExercise} from './catalog.js';
import {routeProgress} from './routes.js';
describe('guided bass lesson journey',()=>{
 it('offers the full instrument catalog rather than four locked exercises',()=>{
  for(const strings of [4,5]){
   const options=Object.keys(groups).flatMap(route=>lessonOptions(route,strings).map(s=>s.exercise));
   expect(exercisesFor(strings).every(e=>options.includes(e.id))).toBe(true);
   for(const route of Object.keys(groups))for(const [focus,option] of lessonOptions(route,strings).entries())for(const minutes of lessonLengths)for(const bank of techniques){
    const plan=makeLesson({route,strings,focus,minutes,bank,bpm:option.bpm});
    expect(plan.items[0].exercise).toBe(option.exercise);
    expect(plan.items.reduce((n,s)=>n+s.seconds,0)).toBe(minutes*60);
    expect(plan.items.every(s=>supportsMode(getExercise(s.exercise,strings),s.mode)&&s.seconds>0&&s.seconds%15===0)).toBe(true);
    expect(restoreLesson(JSON.parse(JSON.stringify(plan)),strings)).toEqual(plan);
   }
  }
 });
 it('advances only after the actual exercise is completed and rated, regardless of mastery',()=>{
  const plan=makeLesson({...lessonDraft('metal',5,[]),minutes:5,focus:1,bpm:80});
  const s=plan.items[0],record={lessonId:plan.id,lessonIndex:0,exercise:s.exercise,mode:s.mode,seconds:s.seconds,bpm:s.bpm,reference:false,accompaniment:s.accompaniment,completed:true,rating:'okay'};
  expect(advanceLesson(plan,{...record,completed:false})).toBeNull();
  expect(advanceLesson(plan,{...record,rating:null})).toBeNull();
  expect(advanceLesson(plan,{...record,lessonIndex:1})).toBeNull();
  expect(advanceLesson(plan,{...record,reference:true}).index).toBe(1);
  expect(advanceLesson(plan,{...record,reference:undefined})).toBeNull();
  const next=advanceLesson(plan,record);
  expect(next.index).toBe(1);expect(next.results[0].rating).toBe('okay');
  expect(restoreLesson(next,5)).toEqual(next);expect(restoreLesson(next,4)).toBeNull();
 });
 it('can record advanced self-assessed material without claiming earlier stages',()=>{
  const route=routeProgress('metal',5,[]),s=route.stages[2];
  const record={route:'metal',routeStage:s.id,strings:5,exercise:s.exercise,mode:s.mode,seconds:s.seconds,bpm:s.bpm,initialBpm:s.bpm,reference:false,accompaniment:s.accompaniment,completed:true,rating:'clean'};
  const progress=routeProgress('metal',5,[record]);
  expect(progress.done).toEqual([false,false,true,false]);expect(progress.passed).toBe(1);
  expect(routeProgress('metal',5,[{...record,reference:true}]).passed).toBe(0);
 });
});
it('preserves an existing v1 checkpoint with non-rounded durations',()=>{const old=makeLesson({...lessonDraft('groove',5,[]),version:1});expect(old.version).toBe(1);expect(restoreLesson(old,5)).toEqual(old);expect(makeLesson(lessonDraft('groove',5,[])).items.every(s=>s.seconds%15===0)).toBe(true);});
