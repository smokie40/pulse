import {PulseEngine} from '../audio';
import {defaults} from '../training';
import {bassMaterial} from './material.js';
import {loadManifest,prepareBank} from '../audio/sample-loader';
import {SamplePlayer} from '../audio/sample-player';
import {ScorePlayback} from '../audio/score-playback';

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
  old.engine.stop();old.player?.dispose();if(old.engine.ctx&&old.engine.ctx.state!=='closed')void old.engine.ctx.close().catch(()=>{});
  onState('idle');
 }
 async function start({exercise,strings,bpm,mode,bankId,volume,sound}){
  stop();
  const selectedMode=['accent','burst','morph'].includes(mode)?mode:'steady';
  const engine=new PulseEngine(),abort=new AbortController(),current={engine,abort,raf:0,player:null};run=current;
  onState('loading');
  try{
   // Resume in the original user gesture, then prepare all samples before scheduling.
   await engine.init();
   const ctx=engine.ctx;
   if(run!==current)return;
   const base=new URL('soundbanks/prototype/',document.baseURI),manifest=await loadManifest(new URL('manifest.json',base),abort.signal);
   const bank=manifest.banks.find(b=>b.id===bankId);if(!bank)throw new Error('Missing bass soundbank');
   const sub=selectedMode==='burst'||selectedMode==='morph'?2:exercise.sub;
   const provider=(bar,subdivision)=>bassMaterial(exercise,strings,{mode:selectedMode,bar,sub:subdivision}).part;
   const part=provider(0,sub);
   const bars=selectedMode==='accent'?exercise.sub:selectedMode==='burst'?4:selectedMode==='morph'?8:part.bars;
   const events=Array.from({length:bars},(_,bar)=>provider(bar,selectedMode==='burst'?(bar<2?2:4):selectedMode==='morph'?[2,3,4,6][Math.floor(bar/2)%4]:sub).events).flat();
   const loaded=await prepareBank(ctx,base,bank,events,{signal:abort.signal});
   if(run!==current)return;
   const player=new SamplePlayer(ctx,loaded,ctx.destination,volume/100);current.player=player;
   const layer=new ScorePlayback(player,provider);
   await engine.start({...defaults,bpm,beats:exercise.beats,sub,mode:selectedMode,countIn:0,minutes:bars*exercise.beats/bpm,volume:0,clickSub:false,sound,accentSteps:exercise.beats===7?[0,2,4]:undefined},layer);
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
