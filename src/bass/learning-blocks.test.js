import {describe,it,expect} from 'vitest';
import {gallopItems,blockStages,difficultyOptions,blockRetryTempo,gallopProgress} from './learning-blocks.js';
import {makeLesson,lessonOptions,restoreLesson,currentApproach,advanceLesson,retryLesson,deferLesson} from './lesson.js';
import {bassMaterial} from './material.js';
import {getExercise} from './catalog.js';
const make=(strings=4,minutes=5)=>makeLesson({route:'metal',strings,minutes,focus:lessonOptions('metal',strings).findIndex(s=>s.exercise==='gallop'),bpm:80,bank:'bass-pick',block:'gallop'});
const result=(p,overrides={})=>{const s=p.items[p.index],a=currentApproach(p);return {lessonId:p.id,lessonIndex:p.index,lessonApproach:a.index,strings:p.strings,technique:p.bank,exercise:s.exercise,mode:s.mode,accompaniment:s.accompaniment,completed:true,reference:false,rating:'clean',seconds:a.seconds,bpm:a.bpm,initialBpm:a.bpm,...overrides};};
describe('gallop learning block',()=>{
 it('preserves complete musical transfer on both instruments without padding',()=>{
  for(const strings of [4,5])for(const minutes of [5,10]){
   const p=make(strings,minutes);
   expect(p.items.map(s=>s.exercise)).toEqual(['gallop','gallop-pitches','gallop-crossing','gallop-riff','gallop-riff']);
   expect(p.items.map(s=>s.accompaniment)).toEqual([null,null,null,null,'double-kick']);
   expect(p.items.reduce((n,s)=>n+s.seconds,0)).toBe(minutes===5?240:480);
   expect(p.items.every(s=>s.approaches.length===(minutes===5?1:2))).toBe(true);
   expect(restoreLesson(JSON.parse(JSON.stringify(p)),strings)).toEqual(p);
   expect(bassMaterial(getExercise(p.items[3].exercise,strings),strings).part).toEqual(bassMaterial(getExercise(p.items[4].exercise,strings),strings).part);
  }
 });
 it('uses chosen diagnostic feedback and keeps the stage pending',()=>{
  const p=make();expect(blockRetryTempo(30,'speed')).toBe(30);
  expect(currentApproach(retryLesson(p,result(p,{rating:'hard',difficulty:'speed'}))).bpm).toBe(75);
  for(const cause of ['pattern','strings','pulse','fatigue','drums',null]){
   const r=result(p,{rating:'hard',difficulty:cause});expect(advanceLesson(p,r)).toBeNull();expect(currentApproach(retryLesson(p,r)).bpm).toBe(80);
  }
  expect(difficultyOptions(p.items[0],'ru').some(s=>s.id==='drums')).toBe(false);
  expect(difficultyOptions(p.items[4],'ru').some(s=>s.id==='drums')).toBe(true);
  const d=deferLesson(p,result(p,{rating:'hard',difficulty:'strings'}));expect(d.results[0].deferred).toBe(true);expect(restoreLesson(d,4)).toEqual(d);
 });
 it('carries comparison tempo through all five tasks and requires independent execution',()=>{
  let p=make();expect(advanceLesson(p,result(p,{reference:true}))).toBeNull();
  p=advanceLesson(p,result(p,{bpm:75,initialBpm:75}));
  while(p.index<p.items.length){expect(currentApproach(p).bpm).toBe(75);expect(restoreLesson(p,4)).toEqual(p);p=advanceLesson(p,result(p));}
  expect(p.results).toHaveLength(5);expect(p.results.every(r=>r.rating==='clean')).toBe(true);
 });
});

it('block progress requires the exact condition, technique and independent completed evidence',()=>{
 const p=make(),r={...result(p),lessonBlock:'gallop',route:'metal',routeStage:'gallop',stageEvidence:{seconds:30,bpm:80}};
 expect(gallopProgress(4,'bass-pick',[r]).passed).toBe(1);
 for(const changes of [{lessonBlock:null},{technique:'bass-finger'},{reference:true},{accompaniment:'groove'},{stageEvidence:null},{rating:'hard'}])expect(gallopProgress(4,'bass-pick',[{...r,...changes}]).passed).toBe(0);
 const solo={...r,routeStage:'gallop-riff-solo',exercise:'gallop-riff',seconds:60,stageEvidence:{seconds:60,bpm:80}};
 expect(gallopProgress(4,'bass-pick',[solo]).done).toEqual([false,false,false,true,false]);
});