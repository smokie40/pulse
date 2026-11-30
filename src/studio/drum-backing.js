import {getExercise} from '../bass/catalog.js';
import {ensembleTask,ensembleScore} from '../music/ensemble-tasks.js';
import {bassMaterial} from '../bass/material.js';
import {loadManifest,prepareBank} from '../audio/sample-loader';
import {SamplePlayer} from '../audio/sample-player';
import {ScorePlayback} from '../audio/score-playback';

// Start with the original E pedal riff. This is deliberately a free-practice
// feature, not a measured or guided drill, until microphone leakage is validated.
export function supportsDrumBacking(cfg,context){
 return cfg.beats===4&&[1,2,3,4,6].includes(cfg.sub)&&['steady','ghost','ladder','accent','burst','morph'].includes(cfg.mode)&&!context.planRun&&!context.mic;
}
export function createDrumBacking(){
 let enabled=false,feet=false,volume=65,task=null;
 return {
  get enabled(){return enabled;},set enabled(value){enabled=!!value;if(!enabled){feet=false;task=null;}},
  get volume(){return volume;},set volume(v){volume=Number.isFinite(Number(v))?Math.max(0,Math.min(100,Number(v))):65;},
  get feet(){return feet;},set feet(value){feet=!!value;task=null;if(feet)enabled=true;},
  get task(){return task;},set task(value){task=ensembleTask(value)?.id??null;if(task){feet=false;enabled=true;}},
  get exerciseId(){return ensembleTask(task)?.exercise??'pedal-riff';},
  async prepare(engine,signal){
   await engine.init();signal.throwIfAborted();
   const ctx=engine.ctx,base=new URL('soundbanks/prototype/',document.baseURI);
   const manifest=await loadManifest(new URL('manifest.json',base),signal);
   const bank=manifest.banks.find(b=>b.id==='bass-pick');if(!bank)throw new Error('Missing bass bank');
   const part=task?ensembleScore(task).bass:bassMaterial(getExercise('pedal-riff'),4).part;
   const loaded=await prepareBank(ctx,base,bank,part.events,{signal});
   signal.throwIfAborted();
   const player=new SamplePlayer(ctx,loaded,ctx.destination,.28*volume/100);
   return {layer:new ScorePlayback(player,()=>part),dispose:()=>player.dispose(),setVolume:v=>player.setVolume(.28*v/100)};
  }
 };
}
