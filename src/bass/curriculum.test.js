import {test,expect} from 'vitest';
import {curriculum,learningTask} from './curriculum.js';
import {exercisesFor,getExercise,transferExercises} from './catalog.js';
import {bassMaterial} from './material.js';
import {drumPartFor} from './practice-sound.js';
import {supportsPreview} from './sound-preview.js';
test('every original and new pattern has one explicit objective and valid prerequisites',()=>{
 for(const strings of [4,5]){
  const list=exercisesFor(strings),ids=new Set(list.map(e=>e.id));
  for(const e of list){
   const task=learningTask(e.id);expect(task,e.id).not.toBeNull();expect(task.focus.every(x=>x.length>5)).toBe(true);
   expect(task.prerequisites.every(id=>ids.has(id)&&id!==e.id)).toBe(true);
   if(task.transfer)expect(ids.has(task.transfer)).toBe(true);
   expect(task.approachSeconds).toBeGreaterThanOrEqual(15);
  }
 }
 expect(Object.keys(curriculum).sort()).toEqual(exercisesFor(5).map(e=>e.id).sort());
});
test('new transfer exercises preserve valid pitches, durations and exact bass/drum relationships',()=>{
 for(const strings of [4,5])for(const source of transferExercises){
  const e=getExercise(source.id,strings),part=bassMaterial(e,strings).part;
  expect(supportsPreview(e,strings)).toBe(true);expect(part.events.every(n=>n.tick+n.duration<=part.length)).toBe(true);
 }
 for(const id of ['gallop-pitches','gallop-crossing']){
  const e=getExercise(id),part=bassMaterial(e,4).part;
  expect(part.events.map(n=>n.tick)).toEqual([0,48,72,96,144,168,192,240,264,288,336,360]);
  expect(part.events.map(n=>n.duration)).toEqual([48,24,24,48,24,24,48,24,24,48,24,24]);
 }
 const e=getExercise('kick-complement'),p=bassMaterial(e,4).part,k=drumPartFor(e,4,'steady',0,4,'groove').events.filter(n=>n.voice==='kick').map(n=>n.tick);
 expect(k).toEqual([0,192]);expect(k.every(t=>p.events.some(n=>n.tick===t))).toBe(true);expect(p.events.some(n=>!k.includes(n.tick))).toBe(true);
 const roots=bassMaterial(getExercise('root-motion'),4).part;expect(roots.bars).toBe(4);expect(roots.events.filter((_,i)=>i%4===0).map(n=>n.midi)).toEqual([33,38,40,33]);
});
