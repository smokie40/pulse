import {describe,it,expect} from 'vitest';
import {exercises,groups,isSustain,clickKind,recommendTempo} from './catalog.js';
describe('bass patterns',()=>{
 it('have unique IDs and a valid complete bar in standard tuning',()=>{
  expect(new Set(exercises.map(x=>x.id)).size).toBe(exercises.length);
  for(const e of exercises){expect(groups[e.group]).toBeDefined();expect(e.notes.length).toBe(e.beats*e.sub);for(const n of e.notes){if(n){expect(Number.isInteger(n.string)&&n.string>=0&&n.string<4).toBe(true);expect(Number.isInteger(n.fret)&&n.fret>=0&&n.fret<=24).toBe(true);}}}
 });
 it('distinguishes sustained gallops from rests',()=>{
  for(const id of ['gallop','reverse-gallop']){const e=exercises.find(x=>x.id===id);expect(e.notes.filter(n=>n!==null)).toHaveLength(12);e.notes.forEach((n,i)=>expect(isSustain(e,i)).toBe(n===null));}
  expect(isSustain(exercises.find(x=>x.id==='staccato'),1)).toBe(false);
 });
 it('accents the meter and bounds subjective tempo recommendations',()=>{
  const e=exercises.find(x=>x.id==='odd-seven');expect(e.notes.map((_,i)=>clickKind(e,i))).toEqual(['accent','beat','accent','beat','accent','beat','beat']);
  expect(recommendTempo(80,'clean')).toBe(85);expect(recommendTempo(80,'okay')).toBe(80);expect(recommendTempo(80,'hard')).toBe(75);expect(recommendTempo(249,'clean')).toBe(250);expect(recommendTempo(31,'hard')).toBe(30);
 });
});