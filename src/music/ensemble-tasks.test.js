import {test,expect} from 'vitest';
import {ensembleTasks,ensembleScore,ensembleGrid} from './ensemble-tasks.js';
import {drumPartFor} from '../bass/practice-sound.js';
import {bassMaterial} from '../bass/material.js';
import {getExercise} from '../bass/catalog.js';
import {drumReferencePart,referenceConfig} from '../studio/drum-reference-part.js';
test('both instruments derive the same original musical events',()=>{
 for(const task of ensembleTasks){
  const {bass,drums,exercise}=ensembleScore(task.id);
  expect(bass).toEqual(bassMaterial(getExercise(task.exercise,4),4).part);
  const five=ensembleScore(task.id,5);expect(five.bass.events.map(n=>[n.tick,n.duration,n.midi])).toEqual(bass.events.map(n=>[n.tick,n.duration,n.midi]));expect(five.drums).toEqual(drums);
  expect(drums).toEqual(drumPartFor(exercise,4,'steady',0,exercise.sub,task.backing));
  expect(drums.length).toBe(bass.length);
  expect(drumReferencePart({ensembleTask:task.id},0,4)).toEqual(drums);
  expect(referenceConfig({ensembleTask:task.id,beats:4,sub:4,mode:'steady',bpm:80}).minutes).toBe(drums.bars*4/80);
  expect(ensembleGrid(task.id,'ru').match(/data-voice="kick" data-step="\d+" data-hit="true"/g).length).toBe(drums.events.filter(e=>e.voice==='kick').length);
 }
});
test('shared scores contrast locked and independent kick attacks',()=>{
 const attacks=p=>p.events.filter(e=>e.kind==='bass'||e.voice==='kick').map(e=>e.tick);
 const lock=ensembleScore('syncopated-lock');expect(attacks(lock.bass)).toEqual(attacks(lock.drums));
 const half=ensembleScore('half-time-pocket');expect(attacks(half.bass).filter(x=>!attacks(half.drums).includes(x))).toEqual([576,672]);
 const gallop=ensembleScore('gallop-riff');expect(attacks(gallop.drums)).toHaveLength(16);expect(attacks(gallop.bass)).toHaveLength(10);
});

test('written style patterns give five distinct and musically explicit relationships',()=>{
 const hits=(p,voice)=>p.events.filter(n=>voice==='bass'||n.voice===voice).map(n=>n.tick/24);
 const score=id=>ensembleScore('section-'+id);
 const rock=score('rock'),funk=score('funk'),thrash=score('thrash'),death=score('death'),prog=score('prog');
 expect(hits(rock.drums,'kick')).toEqual([0,6,8,14]);
 expect(hits(rock.drums,'snare')).toEqual([4,12]);
 expect(hits(funk.drums,'kick')).toEqual([0,3,8,11,14]);
 expect(hits(funk.bass,'bass')).toEqual([0,3,6,10,11,14]);
 expect(hits(funk.drums,'closed-hat')).toHaveLength(16);
 expect(hits(thrash.drums,'kick')).toEqual(hits(thrash.bass,'bass'));
 expect(hits(thrash.bass,'bass')).toEqual([0,2,4,6,8,9,10,11,12,14,15]);
 expect(hits(death.drums,'kick')).toEqual([0,2,4,6,8,10,12,14]);
 expect(hits(death.drums,'snare')).toEqual([1,3,5,7,9,11,13,15]);
 expect(hits(prog.drums,'kick')).toEqual([0,6,12]);
 expect(hits(prog.drums,'snare')).toEqual([4,12]);
 expect(prog.bass.events.filter(n=>n.accent).map(n=>n.tick/24)).toEqual([0,6,12]);
 for(const task of ensembleTasks)expect(getExercise(task.exercise).backing??'double-kick').toBe(task.backing);
});

import {phraseMaterial} from './rhythm-section-phrases.js';
import {supportsPreview} from '../bass/sound-preview.js';
test('RC36 preserves all eight original pairs and adds exactly ten multi-bar phrases',()=>{
 expect(ensembleTasks).toHaveLength(18);
 expect(new Set(ensembleTasks.map(e=>e.id)).size).toBe(18);
 expect(phraseMaterial).toHaveLength(10);
 for(const [i,e] of phraseMaterial.entries()){
  const {bass,drums}=ensembleScore(e.id);
  expect(bass.bars,e.id).toBe(i%2?4:2);
  expect(drums.bars).toBe(bass.bars);
  expect(new Set(bass.events.map(n=>n.midi)).size).toBeGreaterThan(2);
  expect(supportsPreview(getExercise(e.id,4),4)).toBe(true);
  expect(supportsPreview(getExercise(e.id,5),5)).toBe(true);
  const a=bass.events.filter(n=>n.tick<384).map(n=>[n.tick,n.midi]);
  const b=bass.events.filter(n=>n.tick>=384&&n.tick<768).map(n=>[n.tick-384,n.midi]);
  expect(a).not.toEqual(b);
  expect(bass.events.every(n=>n.tick+n.duration<=bass.length)).toBe(true);
  for(const bar of Array.from({length:bass.bars},(_,j)=>j)){
   const h=drums.events.filter(n=>n.tick>=bar*384&&n.tick<(bar+1)*384);
   expect(h.some(n=>n.voice==='kick')).toBe(true);
   expect(h.some(n=>n.voice==='snare')).toBe(true);
   expect(h.some(n=>n.voice==='closed-hat')).toBe(true);
  }
 }
});
test('RC36 musical relationships are exact, including the final-bar transitions',()=>{
 const hits=(p,v,b)=>p.events.filter(n=>n.tick>=b*384&&n.tick<(b+1)*384&&(v==='bass'||n.voice===v)).map(n=>(n.tick-b*384)/24);
 const score=id=>ensembleScore('section-'+id);
 const rock=score('rock-turnaround');
 for(let b=0;b<3;b++)expect(hits(rock.drums,'snare',b)).toEqual([4,12]);
 expect(hits(rock.drums,'snare',3)).toEqual([4,12,14,15]);
 expect(hits(rock.drums,'closed-hat',3)).not.toContain(14);
 const funk=score('funk-variation');
 expect(hits(funk.drums,'kick',3)).toEqual([0,2,8,13]);
 expect(hits(funk.bass,'bass',3)).toEqual([0,2,7,10,13,14]);
 for(const id of ['thrash-phrase','thrash-variation']){
  const s=score(id);for(let b=0;b<s.bass.bars;b++)expect(hits(s.drums,'kick',b)).toEqual(hits(s.bass,'bass',b));
 }
 const death=score('death-transition');
 for(let b=0;b<4;b++){
  expect(hits(death.drums,'kick',b)).toHaveLength(b<2?8:16);
  expect(hits(death.drums,'snare',b)).toEqual(b<2?[1,3,5,7,9,11,13,15]:[4,12]);
  expect(hits(death.bass,'bass',b)).toEqual([0,2,4,6,8,10,12,14]);
 }
 const prog=score('prog-shift');
 for(let b=0;b<4;b++){
  const accents=prog.bass.events.filter(n=>n.accent&&n.tick>=b*384&&n.tick<(b+1)*384).map(n=>(n.tick-b*384)/24);
  expect(accents).toEqual(b<2?[0,6,12]:[0,4,10]);
  expect(hits(prog.drums,'kick',b)).toEqual(accents);
  expect(hits(prog.drums,'snare',b)).toEqual([4,12]);
 }
});
