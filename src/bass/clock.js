import {preparePracticeSound} from './practice-sound.js';
import {PulseEngine} from '../audio';
import {defaults} from '../training';
// Bass uses the same audio scheduling, tempo changes and pause clock as drums.
// A separate engine instance never opens the drum microphone.
export function createClock(onFrame,onEnd,onError){
 let engine=null,raf=0,epoch=0,run=null;
 function stop(){epoch++;cancelAnimationFrame(raf);raf=0;const old=engine,previous=run;engine=null;run=null;previous?.abort.abort();if(old){old.stop();previous?.sound?.dispose();if(old.ctx&&old.ctx.state!=='closed')void old.ctx.close().catch(()=>{});}}
 async function start(options,onLoading=()=>{}){
  const {exercise,bpm,seconds,volume,subClick,mode='steady',sound=defaults.sound,countIn=1,audibleBars=2,silentBars=2,ladderStep=5,ladderMax=180}=options;
  const beats=exercise?.beats??options.beats,sub=exercise?.sub??options.sub;
  stop();const token=epoch,e=new PulseEngine();engine=e;const current={exercise,bpm,seconds,clickVolume:volume,masterVolume:options.masterVolume??100,abort:new AbortController(),sound:null};run=current;try{
   if(options.referenceVolume||options.drumVolume||options.referenceEnabled||options.accompanimentEnabled){onLoading(true);const prepared=await preparePracticeSound(e,{...options,mode},current.abort.signal);if(token!==epoch){prepared?.dispose();return false;}current.sound=prepared;}
   onLoading(false);
   await e.start({...defaults,bpm,beats,sub,minutes:seconds/60,volume:Math.round(volume*(options.masterVolume??100)),clickSub:subClick,mode,sound,countIn,audibleBars,silentBars,ladderStep,ladderMax,accentSteps:beats===7?[0,2,4]:undefined},current.sound?.layer);
   if(token!==epoch){e.stop();if(e.ctx&&e.ctx.state!=='closed')void e.ctx.close().catch(()=>{});return false;}
   function frame(){if(engine!==e||!run)return;const s=e.snapshot(),cur=s.current;
    if(!s.active){if(e.layerError){const error=e.layerError;stop();onError(error);return;}const elapsed=Math.min(seconds||Infinity,s.elapsed);stop();onEnd(elapsed,seconds>0&&elapsed>=seconds-.01);return;}
    onFrame({counting:s.counting,count:s.countBeat,step:s.counting||!cur?-1:!exercise||mode==='burst'||mode==='morph'?cur.step:cur.global%exercise.notes.length,sub:cur?.sub??sub,elapsed:s.elapsed,remaining:seconds?Math.ceil(Math.max(0,seconds-s.elapsed)):Math.floor(s.elapsed),bpm:cur?.bpm??bpm,paused:s.paused,silent:!!cur?.silent,accent:!!cur?.accent,bar:cur?.bar??0});
    if(engine===e)raf=requestAnimationFrame(frame);
   }frame();return true;
  }catch(error){if(token===epoch){stop();onError(error);}return false;}
 }
 function finish(){if(!engine||!run){stop();return;}if(!engine.active){stop();onEnd(0,false);return;}const elapsed=engine.snapshot().elapsed;stop();onEnd(elapsed,false);}
 function setTempo(bpm){return !!engine?.setLiveTempo(bpm);}
 function setVolume(volume){if(engine?.cfg)engine.configureSound({...engine.cfg,volume});}
 function setClick(value){if(engine?.cfg&&run){run.clickVolume=value/100;engine.configureSound({...engine.cfg,volume:Math.round(run.clickVolume*run.masterVolume)});}}
 function setReference(value){run?.sound?.setReference(value);}
 function setDrums(value){run?.sound?.setDrums(value);}
 function setMaster(volume){if(engine?.cfg&&run){run.masterVolume=volume;engine.configureSound({...engine.cfg,volume:Math.round(run.clickVolume*volume)});run.sound?.setMaster(volume);}}
 async function togglePause(){return engine?engine.togglePause():false;}
 return {start,finish,stop,setTempo,setVolume,setMaster,setClick,setDrums,setReference,togglePause,get paused(){return !!engine?.paused;}};
}
