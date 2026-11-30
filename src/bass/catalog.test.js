import {describe,it,expect} from 'vitest';
import {exercises,exercisesFor,transferExercises,tunings,getExercise,groups,isSustain,clickKind,recommendTempo} from './catalog.js';
describe('bass patterns',()=>{
 it('have unique IDs and complete bars in standard tuning',()=>{
  expect(new Set(exercises.map(x=>x.id)).size).toBe(exercises.length);
  for(const e of exercises){expect(groups[e.group]).toBeDefined();expect(e.notes.length%(e.beats*e.sub)).toBe(0);for(const n of e.notes){if(n){expect(Number.isInteger(n.string)&&n.string>=0&&n.string<4).toBe(true);expect(Number.isInteger(n.fret)&&n.fret>=0&&n.fret<=24).toBe(true);}}}
 });
 it('distinguishes sustained gallops from rests',()=>{
  for(const id of ['gallop','reverse-gallop']){const e=exercises.find(x=>x.id===id);expect(e.notes.filter(n=>n!==null)).toHaveLength(12);e.notes.forEach((n,i)=>expect(isSustain(e,i)).toBe(n===null));}
  expect(isSustain(exercises.find(x=>x.id==='staccato'),1)).toBe(false);
 });
 it('accents the meter and bounds subjective tempo recommendations',()=>{
  const e=exercises.find(x=>x.id==='odd-seven');expect(e.notes.map((_,i)=>clickKind(e,i))).toEqual(['accent','beat','accent','beat','accent','beat','beat']);
  expect(recommendTempo(80,'clean')).toBe(85);expect(recommendTempo(80,'okay')).toBe(80);expect(recommendTempo(80,'hard')).toBe(75);expect(recommendTempo(299,'clean')).toBe(300);expect(recommendTempo(31,'hard')).toBe(30);
 });
});
describe('five-string bass',()=>{
 it('keeps original pitches and adds seven five-string exercises',()=>{
  expect(tunings[4]).toEqual(['E','A','D','G']);expect(tunings[5]).toEqual(['B','E','A','D','G']);
  expect(exercisesFor(5)).toHaveLength(30+transferExercises.length);
  for(const original of [...exercises,...transferExercises]){const variant=getExercise(original.id,5);expect(variant.notes).toEqual(original.notes.map(n=>n?{...n,string:n.string+1}:null));}
  for(const e of exercisesFor(5)){expect(e.notes.length%(e.beats*e.sub)).toBe(0);for(const n of e.notes.filter(Boolean)){expect(n.string).toBeGreaterThanOrEqual(0);expect(n.string).toBeLessThan(5);}}
  expect(exercisesFor(4).some(e=>e.id==='low-b-gallop')).toBe(false);
 });
 it('covers all five strings and accents each bar',()=>{
  const e=getExercise('five-chromatic',5);expect(e.notes).toHaveLength(32);expect(new Set(e.notes.map(n=>n.string)).size).toBe(5);
  expect(clickKind(e,0)).toBe('accent');expect(clickKind(e,16)).toBe('accent');expect(clickKind(e,17)).toBe('sub');
  const gallop=getExercise('low-b-gallop',5);expect(isSustain(gallop,1)).toBe(true);expect(gallop.notes.filter(Boolean).every(n=>n.string===0)).toBe(true);
 });
});
