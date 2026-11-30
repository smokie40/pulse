import {describe,it,expect} from 'vitest';
import {exercisesFor,getExercise,isSustain} from './catalog.js';
import {supportsMode,preferredPattern,accentIndices,reviewCriteria,nextTempo} from './pedagogy.js';
describe('bass learning contract',()=>{
 for(const strings of [4,5]){const list=exercisesFor(strings);
  it('validates all '+strings+'-string patterns and criteria',()=>{
   expect(new Set(list.map(e=>e.id)).size).toBe(list.length);
   for(const e of list){
    expect(e.notes.length%(e.beats*e.sub)).toBe(0);
    expect(e.holds.every((i,index)=>Number.isInteger(i)&&i>0&&i<e.notes.length&&e.notes[i]===null&&(e.notes[i-1]!==null||e.holds.includes(i-1))&&e.holds.indexOf(i)===index)).toBe(true);
    for(const lang of ['ru','en'])expect(reviewCriteria(e,'steady',lang).length).toBeGreaterThan(10);
    for(const n of e.notes.filter(Boolean)){expect(n.string).toBeGreaterThanOrEqual(0);expect(n.string).toBeLessThan(strings);}
   }
   for(const mode of ['steady','ghost','ladder','accent','burst','morph']){const e=preferredPattern(list,mode,list[0]);expect(supportsMode(e,mode)).toBe(true);}
  });
 }
 it('blocks quarter notes and rests for moving subdivisions',()=>{
  const list=exercisesFor(4);
  for(const id of ['quarters','gallop','offbeats','chromatic','odd-seven'])expect(supportsMode(getExercise(id),'accent')).toBe(false);
  expect(preferredPattern(list,'accent',getExercise('quarters')).id).toBe('sixteenths');
  const e=getExercise('sixteenths');
  expect(accentIndices(e,0)).toEqual([0,4,8,12]);expect(accentIndices(e,1)).toEqual([1,5,9,13]);expect(accentIndices(e,2)).toEqual([2,6,10,14]);expect(accentIndices(e,3)).toEqual([3,7,11,15]);expect(accentIndices(e,4)).toEqual([0,4,8,12]);
  expect(supportsMode(getExercise('groove-qa'),'ghost')).toBe(false);
 });
 it('distinguishes duration from silence',()=>{
  const e=getExercise('note-length');
  expect(e.notes.filter(Boolean)).toHaveLength(4);expect(e.holds).toHaveLength(8);expect(isSustain(e,10)).toBe(false);expect(isSustain(e,9)).toBe(true);
 });
 it('does not award speed on incomplete or variable-tempo attempts',()=>{
  const r={exercise:'sixteenths',reference:false,mode:'steady',initialBpm:80,bpm:80,seconds:60,completed:true,points:[{bpm:80}]};
  expect(nextTempo(r,'clean')).toBe(85);expect(nextTempo({...r,completed:false},'clean')).toBe(80);expect(nextTempo({...r,bpm:95,points:[{bpm:80},{bpm:95}]},'clean')).toBe(80);expect(nextTempo({...r,mode:'ladder'},'clean')).toBe(80);expect(nextTempo(r,'hard')).toBe(75);expect(nextTempo({...r,exercise:'note-length'},'clean')).toBe(80);expect(nextTempo({...r,reference:true},'clean')).toBe(80);expect(nextTempo({...r,paused:true},'clean')).toBe(80);expect(nextTempo({...r,accompaniment:'groove'},'clean')).toBe(80);
 });
});
