import {PulseEngine} from '../audio';
import {defaults} from '../training';
import {bassMaterial} from './material.js';
import {preparePracticeSound} from './practice-sound.js';

// The verified real-recording bank covers all current catalog pitches.
// Do not expose audition for a pattern with missing recorded pitches.
const prototypePitches=new Set(Array.from({length:26},(_,i)=>i+23));
export function supportsPreview(exercise,strings){
 return bassMaterial(exercise,strings).part.events.every(e=>prototypePitches.has(e.midi));
}
export function createBassPreview(onState,onFrame){
 let run=null;
 function stop(){
  const old=run;if(!old)return;run=null;old.abort.abort();cancelAnimationFrame(old.raf);
  old.engine.stop();old.sound?.dispose();if(old.engine.ctx&&old.engine.ctx.state!=='closed')void old.engine.ctx.close().catch(()=>{});
  onState('idle');
 }
 async function start({exercise,strings,bpm,mode,bankId,volume,sound,drumVolume=0,accompaniment='groove'}){
  stop();
  const selectedMode=['accent','burst','morph'].includes(mode)?mode:'steady';
  const engine=new PulseEngine(),abort=new AbortController(),current={engine,abort,raf:0,sound:null};run=current;
  onState('loading');
  try{
   const sub=selectedMode==='burst'||selectedMode==='morph'?2:exercise.sub;
   const part=bassMaterial(exercise,strings,{mode:selectedMode,bar:0,sub}).part;
   const bars=selectedMode==='accent'?exercise.sub:selectedMode==='burst'?4:selectedMode==='morph'?8:part.bars;
   const prepared=await preparePracticeSound(engine,{exercise,strings,mode:selectedMode,bassBank:bankId,referenceVolume:100,drumVolume,accompaniment,masterVolume:volume},abort.signal);
   if(run!==current){prepared?.dispose();return;}
   current.sound=prepared;
   await engine.start({...defaults,bpm,beats:exercise.beats,sub,mode:selectedMode,countIn:0,minutes:bars*exercise.beats/bpm,volume:0,clickSub:false,sound,accentSteps:exercise.beats===7?[0,2,4]:undefined},prepared.layer);
   if(run!==current){engine.stop();return;}
   onState('playing');
   function frame(){
    if(run!==current)return;
    const state=engine.snapshot();
    if(!state.active){const failed=engine.layerError;stop();if(failed)onState('error');return;}
    const n=state.current;
    if(n)onFrame({bar:n.bar,sub:n.sub,gridStep:selectedMode==='burst'||selectedMode==='morph'?n.step:n.global%exercise.notes.length});
    current.raf=requestAnimationFrame(frame);
   }
   frame();
  }catch(error){if(run===current){console.warn('Bass preview unavailable',error);stop();onState('error');}}
 }
 return {start,stop,get active(){return !!run;}};
}
