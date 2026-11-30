import {COMMON_TIME,SEVEN_EIGHT} from '../music/timing';
import {bassMaterial} from './material.js';
import {compileDrumGrid} from '../music/score';
import {subdivisionTicks} from '../music/timing';
import {loadManifest,prepareBank,DEFAULT_MEMORY_LIMIT} from '../audio/sample-loader';
import {SamplePlayer} from '../audio/sample-player';
import {ScorePlayback} from '../audio/score-playback';
import {LayerGroup} from '../audio/scheduled-layer';
import {ChordPlayback} from './chord-playback.js';

export function bassPartProvider(exercise,strings,mode){
 const cache=new Map();
 return (bar,sub)=>{
  const key=mode==='accent'?sub+':'+bar%sub:String(sub);
  if(!cache.has(key))cache.set(key,bassMaterial(exercise,strings,{mode,bar,sub}).part);
  return cache.get(key);
 };
}
export const accompanimentStyles=['groove','lock','half-time','double-kick'];
const gcd=(a,b)=>b?gcd(b,a%b):a;
export function drumPartFor(exercise,strings,mode,bar,sub,style='groove'){
 if(!accompanimentStyles.includes(style))throw new RangeError('Unknown accompaniment');
 const part=bassMaterial(exercise,strings,{mode,bar,sub}).part;
 // The normal groove option uses the exercise's written arrangement when present.
 // Other accompaniment choices still provide the original generic patterns.
 if(style==='groove'&&exercise.kit){
  const hits=[];
  for(const [key,voice] of [['kick','kick'],['snare','snare'],['hat','closed-hat']]){
   for(const slot of exercise.kit[key]){
    const accent=key==='snare'||slot%4===0;
    const velocity=key==='hat'?(accent?80:60):key==='snare'?110:accent?112:95;
    hits.push({slot,voice,velocity,accent});
   }
  }
  return compileDrumGrid(part.meter,4,part.bars,hits);
 }
 return buildDrumPart(part.meter,part.bars,sub,style,part.events);
}
export function freeDrumPart(beats,sub,style){
 if(![2,3,4,5,6,7].includes(beats)||style==='lock')throw new RangeError('Invalid free accompaniment');
 const meter=beats===7?SEVEN_EIGHT:{...COMMON_TIME,numerator:beats};
 return buildDrumPart(meter,1,sub,style,[]);
}
function buildDrumPart(meter,bars,sub,style,events){
 if(!accompanimentStyles.includes(style))throw new RangeError('Unknown accompaniment');
 const beats=meter.numerator;
 const part={meter,bars,length:beats*subdivisionTicks(meter,1)*bars,events};
 // Independent musical grids: in 7/8 the pulse is an eighth, not a quarter.
 const metal=style==='half-time'||style==='double-kick';
 const divisions=metal&&beats!==7?4:2;
 const grid=sub*divisions/gcd(sub,divisions);
 const hits=[],step=subdivisionTicks(part.meter,grid),slots=part.length/step;
 const add=(slot,voice,velocity,accent=false)=>hits.push({slot,voice,velocity,accent});
 const odd=beats===7;
 for(let i=0;i<slots;i+=grid){
  const beat=(i/grid)%beats;
  const group=odd?[0,2,4].includes(beat):beat===0||beats===4&&beat===2||beats===6&&beat===3||beats===5&&beat===3;
  if(style==='groove'&&group)add(i,'kick',100,true);
  if(style==='half-time'?beat===(odd?4:Math.floor(beats/2)):odd?beat===2||beat===4:beat===1||beat===3)add(i,'snare',110,true);
  add(i,'closed-hat',80);
  add(i+grid/2,'closed-hat',60);
 }
 if(style==='lock')for(const note of part.events)add(note.tick/step,'kick',note.accent?112:95,note.accent);
 if(metal){
  const pulses=beats*divisions;
  const kicks=style==='double-kick'?Array.from({length:pulses},(_,i)=>i):odd?[0,3,4,8,12]:beats===4?[0,3,6,10,14]:Array.from({length:beats},(_,i)=>i*divisions).filter((_,i)=>i%2===0);
  for(let b=0;b<part.bars;b++)for(const k of kicks){
   const accent=k%divisions===0;
   add(b*beats*grid+k*grid/divisions,'kick',accent?112:82,accent);
  }
 }
 return compileDrumGrid(part.meter,grid,part.bars,hits);
}
export function drumPositions(part,sub,voice){
 const width=subdivisionTicks(part.meter,sub);
 const positions=part.events.filter(e=>e.voice===voice).map(e=>e.tick/width);
 const count=part.length/width;
 const groups=Array.from({length:count},()=>[]);
 for(const p of positions){const slot=Math.floor(p);groups[slot].push(p-slot);}
 return groups;
}
export const kickPositions=(part,sub)=>drumPositions(part,sub,'kick');
export function practiceSubdivisions(exercise,mode){
 return mode==='burst'?[2,4]:mode==='morph'?[2,3,4,6]:[exercise.sub];
}
export async function preparePracticeSound(engine,options,signal,onProgress){
 const {exercise,strings,mode,bassBank='bass-pick',referenceVolume=0,drumVolume=0,accompaniment='groove'}=options;
 if(!exercise&&referenceVolume)throw new Error('Free practice has no target recording');
 if(!referenceVolume&&!drumVolume&&!options.referenceEnabled&&!options.accompanimentEnabled)return null;
 await engine.init();signal.throwIfAborted();
 const ctx=engine.ctx,base=new URL('soundbanks/prototype/',document.baseURI);
 const manifest=await loadManifest(new URL('manifest.json',base),signal);
 const providers=[];
 if(referenceVolume||options.referenceEnabled)providers.push({id:bassBank,volume:referenceVolume,provider:bassPartProvider(exercise,strings,mode)});
 if(drumVolume||options.accompanimentEnabled){
  const cache=new Map();
  providers.push({id:'muldjord',volume:drumVolume,provider:(bar,sub)=>{
   const key=mode==='accent'?sub+':'+bar%sub:String(sub);
   if(!cache.has(key))cache.set(key,exercise?drumPartFor(exercise,strings,mode,bar,sub,accompaniment):freeDrumPart(options.beats,sub,accompaniment));
   return cache.get(key);
  }});
 }
 const players=[],layers=[],byBank=new Map();
 // Reserve headroom at the output; reference and drums remain independent.
 const master=ctx.createGain();master.gain.value=.48*(options.masterVolume??100)/100;master.connect(ctx.destination);
 let remaining=DEFAULT_MEMORY_LIMIT,harmony=null;
 try{
  for(const entry of providers){
   const bank=manifest.banks.find(b=>b.id===entry.id);if(!bank)throw new Error('Missing instrument bank');
   const events=practiceSubdivisions(exercise??{sub:options.sub},mode).flatMap(sub=>Array.from({length:mode==='accent'?sub:1},(_,bar)=>entry.provider(bar,sub).events).flat());
   const loaded=await prepareBank(ctx,base,bank,events,{signal,maxBytes:remaining,onProgress});
   remaining-=loaded.decodedBytes;signal.throwIfAborted();
   const player=new SamplePlayer(ctx,loaded,master,entry.volume/100);
   players.push(player);byBank.set(entry.id,player);layers.push(new ScorePlayback(player,entry.provider));
  }
  if(exercise?.chords&&(drumVolume||options.accompanimentEnabled)){harmony=new ChordPlayback(ctx,master,exercise.chords,drumVolume/100);layers.push(harmony);}
  return {layer:new LayerGroup(ctx,layers),setReference(value){byBank.get(bassBank)?.setVolume(Math.max(0,Math.min(100,value))/100);},setDrums(value){const level=Math.max(0,Math.min(100,value))/100;byBank.get('muldjord')?.setVolume(level);harmony?.setVolume(level);},setMaster(value){master.gain.setTargetAtTime(.48*Math.max(0,Math.min(100,value))/100,ctx.currentTime,.015);},dispose(){harmony?.dispose();for(const p of players)p.dispose();master.disconnect();}};
 }catch(error){harmony?.dispose();for(const p of players)p.dispose();master.disconnect();throw error;}
}
