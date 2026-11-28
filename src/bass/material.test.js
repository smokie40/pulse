import {describe,it,expect} from 'vitest';
import {bassMaterial} from './material.js';
import {getExercise,exercisesFor} from './catalog.js';
import {supportsMode} from './pedagogy.js';
import {referenceTasks} from '../music/reference-tasks.js';
describe('score drives bass tablature',()=>{
 for(const strings of [4,5])it('projects every '+strings+'-string catalog pattern exactly',()=>{
  for(const e of exercisesFor(strings)){
   const {part,slots}=bassMaterial(e,strings);
   expect(slots.length).toBe(e.notes.length);
   expect(slots.map(s=>s.kind==='attack'?{string:s.event.string,fret:s.event.fret}:null)).toEqual(e.notes);
   expect(slots.flatMap((s,i)=>s.kind==='hold'?[i]:[])).toEqual(e.holds);
   expect(part.events).toHaveLength(e.notes.filter(Boolean).length);
   for(const mode of ['steady','ghost','ladder','accent','burst','morph']){
    if(supportsMode(e,mode))expect(bassMaterial(e,strings,{mode,sub:['burst','morph'].includes(mode)?2:e.sub}).part.events.length).toBeGreaterThan(0);
    else expect(()=>bassMaterial(e,strings,{mode})).toThrow();
   }
  }
 });
 it('represents gallop and reverse gallop as actual different lengths',()=>{
  for(const [id,durations] of [['gallop',[48,24,24]],['reverse-gallop',[24,24,48]]]){
   const {part}=bassMaterial(getExercise(id),4);
   expect(part.events.slice(0,3).map(e=>e.duration)).toEqual(durations);
  }
 });
 it('moves sound velocity and visual accent together',()=>{
  for(let bar=0;bar<5;bar++){
   const {part,slots}=bassMaterial(getExercise('sixteenths'),4,{mode:'accent',bar});
   const expected=[0,4,8,12].map(i=>i+bar%4);
   expect(slots.flatMap((s,i)=>s.kind==='attack'&&s.event.accent?[i]:[])).toEqual(expected);
   expect(part.events.flatMap((e,i)=>e.velocity===112?[i]:[])).toEqual(expected);
  }
 });
 it('uses real distinct hold/rest events and changes density without changing bar length',()=>{
  const {slots}=bassMaterial(getExercise('note-length'),4);
  expect(slots.map(s=>s.kind).slice(0,4)).toEqual(['attack','hold','hold','hold']);
  expect(slots.map(s=>s.kind).slice(8,12)).toEqual(['attack','hold','rest','rest']);
  for(const sub of [2,3,4,6]){const {part}=bassMaterial(getExercise('eighths'),4,{mode:'morph',sub});expect(part.events).toHaveLength(4*sub);expect(part.length).toBe(384);}
 });
 it('specifies six tasks with separate target, reference and ensemble roles',()=>{
  for(const strings of [4,5]){
   const tasks=referenceTasks(strings);expect(tasks).toHaveLength(6);
   const matched=tasks.find(t=>t.id==='bass-kick').score;
   expect(matched.target.events.map(e=>e.tick)).toEqual(matched.accompaniment.events.filter(e=>e.voice==='kick').map(e=>e.tick));
   const drummer=tasks.find(t=>t.id==='double-kick').score;
   expect(drummer.target.events.filter(e=>e.voice==='kick')).toHaveLength(16);
   expect(drummer.accompaniment.events.every(e=>e.kind==='bass')).toBe(true);
   expect(drummer.reference.events).not.toBe(drummer.target.events);
  }
 });
});