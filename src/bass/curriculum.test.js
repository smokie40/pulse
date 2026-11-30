import {test,expect} from 'vitest';
import {curriculum,learningTask} from './curriculum.js';
import {exercisesFor,getExercise,transferExercises,musicalExercises} from './catalog.js';
import {bassMaterial} from './material.js';
import {drumPartFor} from './practice-sound.js';
import {supportsPreview} from './sound-preview.js';
test('every original and new pattern has one explicit objective and valid prerequisites',()=>{
 for(const strings of [4,5]){
  const list=exercisesFor(strings),ids=new Set(list.map(e=>e.id));
  for(const e of list){
   const task=learningTask(e.id);expect(task,e.id).not.toBeNull();expect(task.focus.every(x=>x.length>5)).toBe(true);
   expect(task.prerequisites.every(id=>ids.has(id)&&id!==e.id)).toBe(true);
   if(task.transfer)expect(ids.has(task.transfer)).toBe(true);
   expect(task.approachSeconds).toBeGreaterThanOrEqual(15);
  }
 }
 expect(Object.keys(curriculum).sort()).toEqual(exercisesFor(5).map(e=>e.id).sort());
});
test('new transfer exercises preserve valid pitches, durations and exact bass/drum relationships',()=>{
 for(const strings of [4,5])for(const source of transferExercises){
  const e=getExercise(source.id,strings),part=bassMaterial(e,strings).part;
  expect(supportsPreview(e,strings)).toBe(true);expect(part.events.every(n=>n.tick+n.duration<=part.length)).toBe(true);
 }
 for(const id of ['gallop-pitches','gallop-crossing']){
  const e=getExercise(id),part=bassMaterial(e,4).part;
  expect(part.events.map(n=>n.tick)).toEqual([0,48,72,96,144,168,192,240,264,288,336,360]);
  expect(part.events.map(n=>n.duration)).toEqual([48,24,24,48,24,24,48,24,24,48,24,24]);
 }
 const e=getExercise('kick-complement'),p=bassMaterial(e,4).part,k=drumPartFor(e,4,'steady',0,4,'groove').events.filter(n=>n.voice==='kick').map(n=>n.tick);
 expect(k).toEqual([0,192]);expect(k.every(t=>p.events.some(n=>n.tick===t))).toBe(true);expect(p.events.some(n=>!k.includes(n.tick))).toBe(true);
 const roots=bassMaterial(getExercise('root-motion'),4).part;expect(roots.bars).toBe(4);expect(roots.events.filter((_,i)=>i%4===0).map(n=>n.midi)).toEqual([33,38,40,33]);
});

test('named musical content matches real pitch and duration on both tunings',()=>{
 for(const strings of [4,5]){
  const part=id=>bassMaterial(getExercise(id,strings),strings).part;
  const pitches=id=>part(id).events.map(n=>n.midi);
  expect(pitches('root-fifth-octave')).toEqual([33,40,45,40,33,40,45,33]);
  expect(pitches('octaves')).toEqual([31,43,31,43,36,48,36,48]);
  expect(pitches('minor-pentatonic').every(n=>[9,0,2,4,7].includes(n%12))).toBe(true);
  expect(part('note-length').events.map(n=>n.duration)).toEqual([96,96,48,48]);
  expect(part('staccato').events.map(n=>n.duration)).toEqual([48,48,48,48]);
  expect(part('gallop-riff').events.map(n=>n.tick)).toEqual([0,48,72,96,144,192,240,264,288,336]);
  expect(part('gallop-riff').events.map(n=>n.duration)).toEqual([48,24,24,48,24,48,24,24,48,24]);
  expect(part('tied-syncopation').events.filter(n=>n.tick<96&&n.tick+n.duration>96||n.tick<288&&n.tick+n.duration>288)).toHaveLength(2);
 }
 expect(new Set(pitchesForFive()).size).toBe(1);
 function pitchesForFive(){return bassMaterial(getExercise('low-b-position',5),5).part.events.map(n=>n.midi);}
});

test('RC34 musical phrases encode harmony, approach notes, accents and drum placement',()=>{
 for(const strings of [4,5]){
  const part=id=>bassMaterial(getExercise(id,strings),strings).part;
  const chord=part('chord-tones-am');expect(chord.events.map(n=>n.midi)).toEqual([33,36,40,45,29,33,36,41,36,40,43,48,31,35,38,43]);
  const line=part('chord-bass-line');expect(line.bars).toBe(4);
  for(let bar=0;bar<4;bar++){const ns=line.events.filter(e=>Math.floor(e.tick/384)===bar),next=line.events.find(e=>e.tick===((bar+1)%4)*384);expect(ns[0].midi).toBe([33,29,36,31][bar]);expect(ns.at(-1).midi+1).toBe(next.midi);expect(ns.at(-1).tick%384).toBe(336);}
  for(const id of ['accented-groove','metal-accent-riff']){
   const e=getExercise(id,strings),p=part(id);expect(p.events.filter(n=>n.accent).map(n=>n.tick)).toEqual(e.accents.map(i=>i*96/e.sub));expect(p.events.every(n=>n.velocity===(n.accent?112:76))).toBe(true);
  }
  const e=getExercise('half-time-pocket',strings),p=part(e.id),d=drumPartFor(e,strings,'steady',0,4,'half-time'),k=d.events.filter(n=>n.voice==='kick').map(n=>n.tick);
  expect(p.events.filter(n=>n.tick<384).map(n=>n.tick)).toEqual(k.filter(n=>n<384));
  expect(p.events.filter(n=>n.tick>=384&&!k.includes(n.tick)).map(n=>n.tick)).toEqual([576,672]);
  expect(d.events.filter(n=>n.voice==='snare').map(n=>n.tick)).toEqual([192,576]);
  expect(part('position-phrase-em').events.every(n=>[4,6,7,9,11,0,2].includes(n.midi%12))).toBe(true);
  for(const exercise of musicalExercises){expect(supportsPreview(getExercise(exercise.id,strings),strings)).toBe(true);}
 }
});

test('chord accompaniment contains the prescribed chord tones in a higher register',()=>{
 for(const strings of [4,5])for(const id of ['chord-tones-am','chord-bass-line']){
  const e=getExercise(id,strings),p=bassMaterial(e,strings).part;
  expect(e.chords.map(c=>c.name)).toEqual(['Am','F','C','G']);expect(e.chords.length).toBe(p.bars);
  expect(e.chords.map(c=>c.midi.map(n=>n%12).sort((a,b)=>a-b))).toEqual([[0,4,9],[0,5,9],[0,4,7],[2,7,11]]);
  expect(Math.min(...e.chords.flatMap(c=>c.midi))).toBeGreaterThan(Math.max(...p.events.map(e=>e.midi)));
 }
});
