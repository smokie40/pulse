import {describe,it,expect} from 'vitest';
import {freeDrumPart,drumPartFor,practiceSubdivisions,bassPartProvider,kickPositions,accompanimentStyles} from './practice-sound.js';
import {getExercise,exercisesFor} from './catalog.js';
import {supportsMode} from './pedagogy.js';
import {subdivisionTicks} from '../music/timing';
describe('purposeful bass accompaniment',()=>{
 it('plays independent continuous sixteenth-note double kick and syncopated half-time',()=>{
  const e=getExercise('quarters'),double=drumPartFor(e,4,'steady',0,1,'double-kick');
  expect(double.events.filter(n=>n.voice==='kick').map(n=>n.tick)).toEqual(Array.from({length:16},(_,i)=>24*i));
  expect(kickPositions(double,1)).toEqual(Array.from({length:4},()=>[0,.25,.5,.75]));
  const half=drumPartFor(e,4,'steady',0,1,'half-time');
  expect(half.events.filter(n=>n.voice==='kick').map(n=>n.tick)).toEqual([0,72,144,240,336]);
  expect(half.events.filter(n=>n.voice==='snare').map(n=>n.tick)).toEqual([192]);
 });
 it('keeps every new groove inside each catalog pattern and mode',()=>{
  for(const strings of [4,5])for(const e of exercisesFor(strings))for(const mode of ['steady','ghost','ladder','accent','burst','morph']){
   if(!supportsMode(e,mode))continue;
   for(const sub of practiceSubdivisions(e,mode))for(const style of accompanimentStyles){
    const part=drumPartFor(e,strings,mode,1,sub,style);
    expect(part.events.every(n=>Number.isInteger(n.tick)&&n.tick>=0&&n.tick<part.length)).toBe(true);
    expect(kickPositions(part,sub).flat().length).toBe(part.events.filter(n=>n.voice==='kick').length);
   }
  }
 });
 it('keeps eighth-note hi-hats even with quarter-note and triplet bass patterns',()=>{
  for(const id of ['quarters','triplets']){const e=getExercise(id,4),p=drumPartFor(e,4,'steady',0,e.sub,'groove');expect(p.events.filter(n=>n.voice==='closed-hat').map(n=>n.tick)).toEqual([0,48,96,144,192,240,288,336]);}
 });
 it('locks kick attacks to every bass attack, including pauses and 7/8',()=>{
  for(const strings of [4,5])for(const e of exercisesFor(strings)){
   const bass=bassPartProvider(e,strings,'steady')(0,e.sub);
   const kit=drumPartFor(e,strings,'steady',0,e.sub,'lock');
   expect(kit.events.filter(n=>n.voice==='kick').map(n=>n.tick)).toEqual(bass.events.map(n=>n.tick));
   expect(kit.length).toBe(bass.length);
  }
 });
 it('keeps drum events aligned in every supported mode and subdivision',()=>{
  for(const e of exercisesFor(4))for(const mode of ['steady','ghost','ladder','accent','burst','morph']){
   if(!supportsMode(e,mode))continue;
   for(const sub of practiceSubdivisions(e,mode)){
    const kit=drumPartFor(e,4,mode,1,sub,'groove');
    const step=subdivisionTicks(kit.meter,sub%2===0?sub:sub*2);
    expect(kit.events.every(n=>n.tick%step===0&&n.tick<kit.length)).toBe(true);
   }
  }
 });
});
it('free accompaniment never needs a bass exercise and stays in its meter',()=>{
 for(const beats of [2,3,4,5,6,7])for(const sub of [1,2,3,4,6])for(const style of ['groove','half-time','double-kick']){
  const part=freeDrumPart(beats,sub,style);expect(part.bars).toBe(1);expect(part.events.every(e=>e.kind==='drum'&&e.tick>=0&&e.tick<part.length)).toBe(true);
 }
 expect(freeDrumPart(3,3,'double-kick').events.filter(e=>e.voice==='kick')).toHaveLength(12);
 expect(()=>freeDrumPart(4,4,'lock')).toThrow();
});
