import {describe,it,expect} from 'vitest';
import {COMMON_TIME,SEVEN_EIGHT,barTicks,subdivisionTicks,ticksToSeconds} from './timing';
import {compileBassGrid,bassPitch,bassSlots,compileDrumGrid,practiceScore} from './score';
describe('musical time and event model',()=>{
 it('uses exact quarter/eighth timing and triplet subdivisions',()=>{
  expect(barTicks(COMMON_TIME)).toBe(384);expect(barTicks(SEVEN_EIGHT)).toBe(336);
  expect(subdivisionTicks(COMMON_TIME,3)).toBe(32);expect(subdivisionTicks(COMMON_TIME,6)).toBe(16);
  expect(ticksToSeconds(48,120,SEVEN_EIGHT)).toBe(.5);expect(ticksToSeconds(96,120,COMMON_TIME)).toBe(.5);
  expect(()=>subdivisionTicks(COMMON_TIME,5)).toThrow();
 });
 it('maps standard low strings and unisons accurately',()=>{
  expect(bassPitch(4,{string:0,fret:0})).toBe(28);
  expect(bassPitch(5,{string:0,fret:0})).toBe(23);
  expect(bassPitch(5,{string:0,fret:5})).toBe(bassPitch(5,{string:1,fret:0}));
  expect(()=>bassPitch(4,{string:4,fret:0})).toThrow();
 });
 it('holds a note across a bar without a second attack',()=>{
  const notes=Array.from({length:8},(_,i)=>i===3?{string:0,fret:0}:null);
  const part=compileBassGrid({meter:COMMON_TIME,sub:1,strings:4,notes,holds:[4,5]});
  expect(part.events).toHaveLength(1);expect(part.events[0].duration).toBe(288);
  expect(bassSlots(part,1).map(s=>s.kind)).toEqual(['rest','rest','rest','attack','hold','hold','rest','rest']);
  expect(()=>compileBassGrid({meter:COMMON_TIME,sub:1,strings:4,notes,holds:[2]})).toThrow();
 });
 it('permits simultaneous different drum voices and rejects duplicate hits',()=>{
  const h={slot:0,voice:'kick' as const,velocity:90};
  const part=compileDrumGrid(COMMON_TIME,4,1,[h,{...h,voice:'closed-hat'}]);
  expect(part.events.map(e=>e.tick)).toEqual([0,0]);expect(()=>compileDrumGrid(COMMON_TIME,4,1,[h,h])).toThrow();
  const score=practiceScore(part);expect(score.reference.events).toEqual(score.target.events);expect(score.reference.events).not.toBe(score.target.events);
 });
});