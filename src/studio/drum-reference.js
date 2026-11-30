import {LayerGroup} from '../audio/scheduled-layer';
import {PulseEngine} from '../audio';
import {barSpec} from '../training';
import {loadManifest,prepareBank} from '../audio/sample-loader';
import {SamplePlayer} from '../audio/sample-player';
import {ScorePlayback} from '../audio/score-playback';
import {renderNotation} from '../studio-notation.js';
import {updateEnsembleGrid} from '../music/ensemble-tasks.js';
import {referenceConfig,drumReferencePart} from './drum-reference-part.js';

export function createDrumReference({button,staff,getConfig,getLang,canPreview,onError,drumBacking,canUseBacking=()=>false}){
 let current=null,state='idle';
 const label=(ru,en)=>getLang()==='ru'?ru:en;
 function render(){
  button.hidden=!canPreview()||!referenceConfig(getConfig());
  button.setAttribute('aria-pressed',String(state!=='idle'));
  button.textContent=state==='loading'?label('Загрузка · отменить','Loading · cancel'):state==='playing'?label('Остановить образец','Stop reference'):label('Прослушать','Listen');
 }
 function restoreScore(old){if(old?.originalScore!==undefined)staff.innerHTML=old.originalScore;}
 function stop(){
  const old=current;current=null;state='idle';
  if(old){old.abort.abort();cancelAnimationFrame(old.raf);old.engine.stop();old.player?.dispose();old.backing?.dispose();if(old.engine.ctx&&old.engine.ctx.state!=='closed')void old.engine.ctx.close().catch(()=>{});}
  restoreScore(old);render();
 }
 async function start(){
  if(current){stop();return;}
  const cfg=referenceConfig(getConfig());if(!cfg||!canPreview())return;
  const engine=new PulseEngine(),abort=new AbortController(),run={engine,abort,player:null,backing:null,raf:0,originalScore:staff.innerHTML,lastNote:-1};
  current=run;state='loading';render();
  try{
   await engine.init();abort.signal.throwIfAborted();
   const ctx=engine.ctx,base=new URL('soundbanks/prototype/',document.baseURI);
   const manifest=await loadManifest(new URL('manifest.json',base),abort.signal),bank=manifest.banks.find(b=>b.id==='muldjord');
   if(!bank)throw new Error('Missing drum reference recordings');
   const bars=Math.round(cfg.minutes*cfg.bpm/cfg.beats),parts=Array.from({length:bars},(_,bar)=>drumReferencePart(cfg,bar,barSpec(cfg,bar).sub));
   const loaded=await prepareBank(ctx,base,bank,parts.flatMap(p=>p.events),{signal:abort.signal});
   if(current!==run)return;
   run.player=new SamplePlayer(ctx,loaded,ctx.destination,.42);
   const layers=[new ScorePlayback(run.player,(bar,sub)=>drumReferencePart(cfg,bar,sub))];
   if(drumBacking?.enabled&&canUseBacking()){const backing=await drumBacking.prepare(engine,abort.signal);if(current!==run){backing.dispose();return;}run.backing=backing;layers.push(backing.layer);}
   await engine.start(cfg,new LayerGroup(ctx,layers));
   if(current!==run){engine.stop();return;}
   state='playing';render();
   function frame(){
    if(current!==run)return;
    const snap=engine.snapshot();
    if(!snap.active){const error=engine.layerError;stop();if(error)onError();return;}
    const note=snap.current;
    if(note&&note.global!==run.lastNote){
     run.lastNote=note.global;
     if(cfg.ensembleTask)updateEnsembleGrid(staff,cfg.ensembleTask,getLang(),note.bar,note.step);else staff.innerHTML=renderNotation({beats:cfg.beats,sticking:cfg.rudiment,mode:cfg.mode,width:innerWidth},note.sub,note.step,note.bar,note.global-note.step);
    }
    run.raf=requestAnimationFrame(frame);
   }
   frame();
  }catch(error){if(current===run){console.warn('Drum reference unavailable',error);stop();onError();}}
 }
 button.onclick=()=>void start();
 return {stop,render,get active(){return current!==null;}};
}
