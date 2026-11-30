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
