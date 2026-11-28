import {makeClick} from '../click-wave';
import {clickKind} from './catalog.js';
// The audio clock is authoritative. Lookahead only schedules sound, not visual steps.
export function createClock(onFrame,onEnd,onError){
 let ctx=null,gain=null,timer=0,raf=0,run=null,generation=0;
 const buffers=new Map();
 function stop(){generation++;clearInterval(timer);cancelAnimationFrame(raf);timer=raf=0;run=null;const old=ctx;ctx=null;gain=null;buffers.clear();if(old)void old.close().catch(()=>{});}
 function buffer(kind){if(buffers.has(kind))return buffers.get(kind);const samples=makeClick(ctx.sampleRate,kind,'soft');const b=ctx.createBuffer(1,samples.length,ctx.sampleRate);b.getChannelData(0).set(samples);buffers.set(kind,b);return b;}
 function sound(kind,at){const source=ctx.createBufferSource();source.buffer=buffer(kind);source.connect(gain);source.start(at);}
 function schedule(){if(!run||!ctx)return;const r=run;while(r.next<ctx.currentTime+.1&&r.next<r.end){const i=r.index++;const count=i<r.countSteps;const step=(i-r.countSteps)%r.exercise.notes.length;if(r.next>=ctx.currentTime-.015&&(count?i%r.exercise.sub===0:r.subClick||step%r.exercise.sub===0))sound(count?(i===0?'accent':'beat'):clickKind(r.exercise,step),Math.max(r.next,ctx.currentTime));r.next=r.start+r.index*r.interval;}}
 function frame(){if(!run||!ctx)return;const r=run,now=ctx.currentTime,elapsed=Math.max(0,Math.min(r.seconds,now-r.practiceStart));if(now>=r.end){stop();onEnd(r.seconds,true);return;}const counting=now<r.practiceStart;const step=counting?-1:Math.floor(elapsed/r.interval)%r.exercise.notes.length;onFrame({counting,count:Math.min(r.exercise.beats,Math.max(1,Math.ceil((r.practiceStart-now)/(r.interval*r.exercise.sub)))),step,elapsed,remaining:Math.ceil(r.seconds-elapsed)});raf=requestAnimationFrame(frame);}
 async function start({exercise,bpm,seconds,volume,subClick}){stop();const token=generation;try{const Audio=window.AudioContext||window.webkitAudioContext;if(!Audio)throw Error('AudioContext unavailable');ctx=new Audio();await ctx.resume();if(token!==generation)return false;gain=ctx.createGain();gain.gain.value=volume;gain.connect(ctx.destination);const interval=60/bpm/exercise.sub,start=ctx.currentTime+.08,countSteps=exercise.beats*exercise.sub,practiceStart=start+countSteps*interval;run={exercise,seconds,interval,start,countSteps,practiceStart,end:practiceStart+seconds,next:start,index:0,subClick};schedule();timer=setInterval(schedule,25);frame();return true;}catch(error){if(token===generation){stop();onError(error);}return false;}}
 function finish(){if(!run||!ctx){stop();return;}const elapsed=Math.max(0,Math.min(run.seconds,ctx.currentTime-run.practiceStart));stop();onEnd(elapsed,false);}
 return {start,finish,stop};
}
