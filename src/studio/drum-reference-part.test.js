import {describe,it,expect} from 'vitest';
import {defaults,barSpec,rudiments} from '../training';
import {drumReferencePart,referenceConfig} from './drum-reference-part.js';
describe('real snare reference material',()=>{
 it('represents the exact existing subdivisions and all six stickings',()=>{
  for(const r of rudiments)for(const beats of [2,3,4,5,6,7])for(const sub of [1,2,3,4,6]){
   const cfg={...defaults,beats,sub,rudiment:r.id};
   const part=drumReferencePart(cfg,0,sub);
   expect(part.events).toHaveLength(beats*sub);
   expect(part.events.every(e=>e.voice==='snare')).toBe(true);
  }
 });
 it('moves accents and uses the actual variable subdivision sequence',()=>{
  const cfg={...defaults,mode:'accent'};
  for(let bar=0;bar<4;bar++)expect(drumReferencePart(cfg,bar,4).events.flatMap((e,i)=>e.accent?[i]:[])).toEqual([0,4,8,12].map(i=>i+bar));
  const morph=referenceConfig({...defaults,mode:'morph'});
  expect(Array.from({length:8},(_,b)=>drumReferencePart(morph,b,barSpec(morph,b).sub).events.length)).toEqual([8,8,12,12,16,16,24,24]);
  expect(referenceConfig({...defaults,mode:'adaptive'})).toBeNull();
 });
});