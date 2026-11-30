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
