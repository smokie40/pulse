import {describe,it,expect} from 'vitest';
import {makeLesson,lessonOptions,restoreLesson,currentApproach,advanceLesson,retryLesson} from './lesson.js';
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
 it('does not restrict navigation according to the rating or use of a guide',()=>{
  const p=make();for(const rating of [null,'clean','okay','hard']){
   const r=result(p,{rating,reference:true,completed:false,seconds:5});
   expect(currentApproach(retryLesson(p,r)).bpm).toBe(80);
   const next=advanceLesson(p,r);expect(next.index).toBe(1);expect(next.results[0].rating).toBe(rating);expect(next.results[0].seconds).toBe(5);expect(restoreLesson(next,4)).toEqual(next);
  }
 });
 it('carries actual comparison tempo through all five tasks',()=>{
  let p=make();p=advanceLesson(p,result(p,{bpm:75,initialBpm:75,rating:null}));
  while(p.index<p.items.length){expect(currentApproach(p).bpm).toBe(75);expect(restoreLesson(p,4)).toEqual(p);p=advanceLesson(p,result(p,{rating:'hard'}));}
  expect(p.results).toHaveLength(5);
 });
});
