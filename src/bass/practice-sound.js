import {bassMaterial} from './material.js';
import {compileDrumGrid} from '../music/score';
import {subdivisionTicks} from '../music/timing';
import {loadManifest,prepareBank,DEFAULT_MEMORY_LIMIT} from '../audio/sample-loader';
import {SamplePlayer} from '../audio/sample-player';
import {ScorePlayback} from '../audio/score-playback';
import {LayerGroup} from '../audio/scheduled-layer';

export function bassPartProvider(exercise,strings,mode){
 const cache=new Map();
 return (bar,sub)=>{
  const key=mode==='accent'?sub+':'+bar%sub:String(sub);
  if(!cache.has(key))cache.set(key,bassMaterial(exercise,strings,{mode,bar,sub}).part);
  return cache.get(key);
 };
}
export function drumPartFor(exercise,strings,mode,bar,sub,style='groove'){
 const part=bassMaterial(exercise,strings,{mode,bar,sub}).part;
 const grid=sub%2===0?sub:sub*2;
 const hits=[],step=subdivisionTicks(part.meter,grid),slots=part.length/step;
 const add=(slot,voice,velocity,accent=false)=>hits.push({slot,voice,velocity,accent});
 for(let i=0;i<slots;i+=grid){
  const beat=(i/grid)%exercise.beats;
  const group=exercise.beats===7?[0,2,4].includes(beat):beat===0||beat===2;
  if(style==='groove'&&group)add(i,'kick',100,true);
  if(exercise.beats===7?beat===2||beat===4:beat===1||beat===3)add(i,'snare',110,true);
  add(i,'closed-hat',80);
  add(i+grid/2,'closed-hat',60);
 }
 if(style==='lock')for(const note of part.events)add(note.tick/step,'kick',note.accent?112:95,note.accent);
 return compileDrumGrid(part.meter,grid,part.bars,hits);
}
export function practiceSubdivisions(exercise,mode){
 return mode==='burst'?[2,4]:mode==='morph'?[2,3,4,6]:[exercise.sub];
}
export async function preparePracticeSound(engine,options,signal,onProgress){
 const {exercise,strings,mode,bassBank,referenceVolume=0,drumVolume=0,accompaniment='groove'}=options;
 if(!referenceVolume&&!drumVolume)return null;
 await engine.init();signal.throwIfAborted();
 const ctx=engine.ctx,base=new URL('soundbanks/prototype/',document.baseURI);
 const manifest=await loadManifest(new URL('manifest.json',base),signal);
 const providers=[];
 if(referenceVolume)providers.push({id:bassBank,volume:referenceVolume,provider:bassPartProvider(exercise,strings,mode)});
 if(drumVolume){
  const cache=new Map();
  providers.push({id:'muldjord',volume:drumVolume,provider:(bar,sub)=>{
   const key=mode==='accent'?sub+':'+bar%sub:String(sub);
   if(!cache.has(key))cache.set(key,drumPartFor(exercise,strings,mode,bar,sub,accompaniment));
   return cache.get(key);
  }});
 }
 const players=[],layers=[];
 // Reserve headroom at the output; reference and drums remain independent.
 const master=ctx.createGain();master.gain.value=.48*(options.masterVolume??100)/100;master.connect(ctx.destination);
 let remaining=DEFAULT_MEMORY_LIMIT;
 try{
  for(const entry of providers){
   const bank=manifest.banks.find(b=>b.id===entry.id);if(!bank)throw new Error('Missing instrument bank');
   const events=practiceSubdivisions(exercise,mode).flatMap(sub=>Array.from({length:mode==='accent'?sub:1},(_,bar)=>entry.provider(bar,sub).events).flat());
   const loaded=await prepareBank(ctx,base,bank,events,{signal,maxBytes:remaining,onProgress});
   remaining-=loaded.decodedBytes;signal.throwIfAborted();
   const player=new SamplePlayer(ctx,loaded,master,entry.volume/100);
   players.push(player);layers.push(new ScorePlayback(player,entry.provider));
  }
  return {layer:new LayerGroup(ctx,layers),setMaster(value){master.gain.setTargetAtTime(.48*Math.max(0,Math.min(100,value))/100,ctx.currentTime,.015);},dispose(){for(const p of players)p.dispose();master.disconnect();}};
 }catch(error){for(const p of players)p.dispose();master.disconnect();throw error;}
}
