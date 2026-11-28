import {describe,it,expect} from 'vitest';
import {drumPartFor,practiceSubdivisions,bassPartProvider} from './practice-sound.js';
import {getExercise,exercisesFor} from './catalog.js';
import {supportsMode} from './pedagogy.js';
import {subdivisionTicks} from '../music/timing';
describe('purposeful bass accompaniment',()=>{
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