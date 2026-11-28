import {describe,it,expect} from 'vitest';
import {readManifest,matchingSamples,neededSamples,createSampleSelector,type Bank,type SampleEntry} from './soundbank';
import type {BassEvent,DrumEvent} from '../music/score';
function entry(path:string,extra:Partial<SampleEntry>):SampleEntry{return {path,sha256:'a'.repeat(64),bytes:100,duration:1,channels:1,sampleRate:44100,minVelocity:1,maxVelocity:95,variant:0,...extra};}
const bass:Bank={id:'bass',kind:'bass',license:'CC0-1.0',author:'Author',attribution:'Author',source:'source',entries:[
 entry('bass/b0.flac',{rootMidi:23}),entry('bass/b1.flac',{rootMidi:23,variant:1}),entry('bass/b2.flac',{rootMidi:23,minVelocity:96,maxVelocity:127})
]};
const note:BassEvent={kind:'bass',tick:0,duration:96,midi:23,string:0,fret:0,velocity:76,accent:false,articulation:'normal'};
describe('real recording manifest',()=>{
 it('validates paths and never substitutes a different pitch',()=>{
  expect(readManifest({schema:1,format:'flac',banks:[bass]}).banks[0].id).toBe('bass');
  expect(()=>readManifest({schema:1,format:'flac',banks:[{...bass,entries:[entry('bass/../x.flac',{rootMidi:23})]}]})).toThrow();
  expect(()=>matchingSamples(bass,{...note,midi:28})).toThrow();
 });
 it('preloads all necessary dynamic variants and alternates them',()=>{
  expect(neededSamples(bass,[note,note,{...note,velocity:112}])).toHaveLength(3);
  const select=createSampleSelector(bass);
  expect([select(note).path,select(note).path,select(note).path,select({...note,velocity:112}).path]).toEqual(['bass/b0.flac','bass/b1.flac','bass/b0.flac','bass/b2.flac']);
 });
 it('alternates actual left and right kick recordings',()=>{
  const bank:Bank={...bass,id:'kit',kind:'drum',entries:['left','right'].flatMap(side=>[0,1].map(variant=>entry('kit/'+side+'-'+variant+'.flac',{voice:'kick',side:side as 'left'|'right',variant})))};
  const kick:DrumEvent={kind:'drum',tick:0,voice:'kick',velocity:76,accent:false,articulation:'normal'};
  const select=createSampleSelector(bank);expect(Array.from({length:4},()=>select(kick).path)).toEqual(['kit/left-0.flac','kit/right-0.flac','kit/left-1.flac','kit/right-1.flac']);
 });
});