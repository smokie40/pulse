import type {ScheduledLayer} from './audio/scheduled-layer';
import type {Capture,Frame,Step} from './calibration';
import type {PadProfile} from './pad-profile';
import {frequencies,makeClick,type ClickKind,type ClickSound} from './click-wave';
import {assess,type Stage} from './coach';
import {barSpec,type Config,type Note} from './training';
import {evaluateRange} from './rhythm-engine';
import {summarizeAligned,type RhythmStats} from './rhythm-model-v3.js';
import {makeLatencyProbe,estimateLatency,TRIALS,SPACING,LEAD,MAX_DELAY_MS,type LatencyEstimate} from './latency';
export class PulseEngine{
 private scheduledLayer:ScheduledLayer|null=null;
 layerError:unknown=null;
 private rawHits:number[]=[];private liveCache:RhythmStats|null=null;private liveAt=-Infinity;private finalStats:RhythmStats|null=null;alignmentAmbiguity=0;
 recognitionReady=false;
 private referenceRun=0;private referenceEvents:{id:number;scheduled:number;observed:number|null;correlation:number|null;reason:string}[]=[];
 private referenceScheduled:{id:number;time:number}[]=[];private hitEvidence:{time:number;peak:number;energy:number|null;threshold:number|null;ratio:number|null}[]=[];
 private skippedClicks:number[]=[];private drainUntil:number|null=null;
 get referenceSummary(){
  const scheduled=this.referenceScheduled.filter(r=>r.time<this.stoppedAt),ids=new Set(scheduled.map(r=>r.id));
  const observations=this.referenceEvents.filter(r=>ids.has(r.id)&&r.observed!==null);
  const values=observations.map(r=>(r.observed!-r.scheduled)*1000).sort((a,b)=>a-b),median=values.length?(values[Math.floor((values.length-1)/2)]+values[Math.ceil((values.length-1)/2)])/2:null;
  const spread=values.length>=5?values[Math.floor(.9*(values.length-1))]-values[Math.floor(.1*(values.length-1))]:null;
  const disagreement=median!==null&&spread!==null&&values.length>=5&&values.length>=scheduled.length*.5&&spread<=6&&Math.abs(median-(this.cfg?.offset??0))>8;
  return {scheduled:scheduled.length,observed:values.length,medianMs:median===null?null:Math.round(median*10)/10,spreadMs:spread===null?null:Math.round(spread*10)/10,disagreement,skippedClicks:this.skippedClicks.filter(t=>t<this.stoppedAt).length};
 }
 get measurementTrace(){return {schema:1,model:'pulse-rhythm-v3.0-experimental',sampleRate:this.ctx?.sampleRate??null,offsetMs:this.cfg?.offset??null,startTime:this.startTime,stoppedAt:this.stoppedAt,expected:this.notes.filter(n=>n.time<this.stoppedAt).map(n=>({time:n.time,interval:n.interval,bpm:n.bpm,sub:n.sub,silent:n.silent,matched:n.matched??null})),hits:this.hitEvidence.map(x=>({...x})),references:this.referenceScheduled.map(x=>({...x})),observations:this.referenceEvents.map(x=>({...x})),skippedClicks:[...this.skippedClicks],summary:this.referenceSummary};}

 private micRevision=0;
 private latency:LatencyEstimate|null=null;private latencyTask:AbortController|null=null;private latencyModule:Promise<void>|null=null;
 get micMuted(){return !!this.stream?.getAudioTracks().some(t=>t.muted||t.readyState!=='live');}
 get timingCalibration(){return this.mic&&!this.micMuted?this.latency:null;}
 get calibrationDevice(){const s=this.stream?.getAudioTracks()[0]?.getSettings?.();if(!s?.deviceId||!this.ctx)return null;const ctx=this.ctx as AudioContext&{sinkId?:string};return {input:s.deviceId,rate:this.ctx.sampleRate,output:typeof ctx.sinkId==='string'?ctx.sinkId:'',processing:JSON.stringify([s.sampleRate,s.channelCount,s.echoCancellation,s.noiseSuppression,s.autoGainControl])};}
 invalidateLatency(){this.latency=null;this.latencyTask?.abort();}
 effectiveOffset(manual:number){return this.timingCalibration?.offsetMs??manual;}
 private pausedAt:number|null=null;
 private pauseTask:Promise<boolean>|null=null;
 hadPause=false;
 get paused(){return this.pausedAt!==null;}
 ctx:AudioContext|null=null; gain:GainNode|null=null; stream:MediaStream|null=null; detector:AudioWorkletNode|null=null; source:MediaStreamAudioSourceNode|null=null; sink:GainNode|null=null;
 notes:Note[]=[]; extra=0; extraTimes:number[]=[]; stages:Stage[]=[]; adaptiveBpm=120; active=false; mic=false; measured=false; startTime=0; endTime=0; stoppedAt=0; cfg:Config|null=null;
 private timer:number|undefined; private next=0; private countStart=0; private countNext=0; private countIndex=0; private bar=0; private step=0; private global=0; private voices=new Set<AudioBufferSourceNode>(); private clickBuffers=new Map<ClickKind,AudioBuffer>(); micEvents=0; private testing=false; private testEvents=0; private previewRevision=0; private sound:ClickSound='woodblock'; private levels=[100,100,100]; meterRms=0; meterPeak=0; private captureFrames:Frame[]|null=null; private diagnostic=false; private captureHits=0; diagnosticLiveCount=0; private captureDone:(()=>void)|null=null;
 async init(){if(!this.ctx||this.ctx.state==='closed'){this.invalidateLatency();this.latencyModule=null;this.ctx=new AudioContext({latencyHint:'interactive'});this.ctx.addEventListener('sinkchange',()=>this.invalidateLatency());this.clickBuffers.clear();this.gain=this.ctx.createGain();this.gain.connect(this.ctx.destination);}await this.ctx.resume();}
 async enableMic(sensitivity:number){
  if(this.active&&this.scheduledLayer)throw new Error('Microphone measurement is unavailable with instrument playback');
  if(this.mic)return;const revision=++this.micRevision;await this.init();if(revision!==this.micRevision)throw new Error('Microphone request cancelled');
  if(!navigator.mediaDevices?.getUserMedia||!this.ctx!.audioWorklet)throw new Error('Микрофон требует HTTPS и поддержки AudioWorklet.');
  const stream=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:false,noiseSuppression:false,autoGainControl:false,channelCount:1}});
  try{if(revision!==this.micRevision)throw new Error('Microphone request cancelled');await this.ctx!.audioWorklet.addModule(new URL('hit-detector.js?v=10',document.baseURI).href);
  if(revision!==this.micRevision)throw new Error('Microphone request cancelled');
  this.source=this.ctx!.createMediaStreamSource(stream);this.detector=new AudioWorkletNode(this.ctx!,'pulse-detector');this.sink=this.ctx!.createGain();this.sink.gain.value=0;
  this.detector.port.postMessage({sensitivity,frequencies:[...frequencies(this.sound)]});this.source.connect(this.detector);this.detector.connect(this.sink);this.sink.connect(this.ctx!.destination);
  this.detector.port.onmessage=(e:MessageEvent<{kind:string;time:number;peak:number;rms:number;frames:Frame[];captured?:boolean;run?:number;id?:number;scheduled?:number;observed?:number|null;correlation?:number|null;reason?:string;energy?:number;threshold?:number;ratio?:number}>)=>{if(e.data.kind==='reference'){const d=e.data;if(this.active&&d.run===this.referenceRun&&Number.isInteger(d.id)&&Number.isFinite(d.scheduled)&&(d.observed===null||Number.isFinite(d.observed))){this.referenceEvents.push({id:d.id!,scheduled:d.scheduled!,observed:d.observed??null,correlation:d.correlation??null,reason:d.reason??''});}return;}if(e.data.kind==='capture-end'){this.captureDone?.();return;}if(e.data.kind==='meter'){this.meterRms=e.data.rms;this.meterPeak=e.data.peak;return;}if(e.data.kind==='frames'){this.captureFrames?.push(...e.data.frames);return;}if(e.data.kind!=='hit')return;this.micEvents++;if(e.data.captured&&this.captureFrames!==null){this.captureHits++;this.diagnosticLiveCount=this.captureHits;}if(this.testing){this.testEvents++;return;}if(!this.active||this.paused||!this.cfg||this.micMuted)return;const t=e.data.time-this.cfg.offset/1000;if(t<this.startTime-Math.min(.18,(this.notes[0]?.interval??60/this.cfg.bpm/this.cfg.sub)*.6)||t>=Math.min(this.endTime,this.drainUntil??Infinity))return;const stamp=e.data.time;if(Number.isFinite(stamp)&&stamp>=(this.rawHits.at(-1)??-Infinity)){this.rawHits.push(stamp);const f=(v:number|undefined)=>typeof v==='number'&&Number.isFinite(v)?v:null;this.hitEvidence.push({time:stamp,peak:f(e.data.peak)??0,energy:f(e.data.energy),threshold:f(e.data.threshold),ratio:f(e.data.ratio)});}};
  this.stream=stream;this.mic=true;const track=stream.getAudioTracks()[0];track?.addEventListener('mute',()=>{if(this.stream===stream){this.latencyTask?.abort();if(this.active&&!this.paused)this.recognitionReady=false;}});navigator.mediaDevices?.addEventListener?.('devicechange',this.onDeviceChange);}catch(e){stream.getTracks().forEach(t=>t.stop());if(revision===this.micRevision)this.disableMic();throw e;}
 }
 private onDeviceChange=()=>this.invalidateLatency();
 disableMic(){this.invalidateLatency();if(typeof navigator!=='undefined')navigator.mediaDevices?.removeEventListener?.('devicechange',this.onDeviceChange);this.micRevision++;this.stream?.getTracks().forEach(t=>t.stop());this.source?.disconnect();this.detector?.disconnect();this.sink?.disconnect();if(this.detector)this.detector.port.onmessage=null;this.stream=null;this.source=null;this.detector=null;this.sink=null;this.mic=false;this.testing=false;this.micEvents=0;this.meterRms=0;this.meterPeak=0;}
 setPadProfile(profile:PadProfile|null){this.detector?.port.postMessage(profile?{padProfile:profile,sensitivity:profile.sensitivity}:{padProfile:null});}
 setSensitivity(v:number){this.detector?.port.postMessage({sensitivity:v});}
 configureSound(c:Config){
  if(this.sound!==c.sound){this.sound=c.sound;this.clickBuffers.clear();this.detector?.port.postMessage({frequencies:[...frequencies(this.sound)]});}
  this.levels=[c.accentVolume,c.beatVolume,c.subVolume];if(this.gain)this.gain.gain.value=c.volume/100*.45;
 }
 async preview(c:Config){if(this.active||this.testing||this.diagnostic||this.latencyTask)return;const revision=++this.previewRevision;await this.init();if(revision!==this.previewRevision||this.active||this.testing||this.diagnostic||this.latencyTask)return;this.stop();this.configureSound(c);const start=this.ctx!.currentTime+.04;for(let i=0;i<3;i++)this.click(start+i*.24,i===0,i!==2);}
 async capture(step:Step,seconds:number,expected:number,c:Config):Promise<Capture>{
  if(!this.mic||this.micMuted||this.active||this.testing||this.diagnostic||this.latencyTask||document.hidden)throw new Error('Diagnostic unavailable');
  await this.init();this.stop();this.configureSound(c);this.setSensitivity(c.sensitivity);
  this.diagnostic=true;this.diagnosticLiveCount=0;
  let interrupted=false;const track=this.stream?.getAudioTracks()[0],visibility=()=>{if(document.hidden)interrupted=true;},mute=()=>{interrupted=true;};
  document.addEventListener('visibilitychange',visibility);track?.addEventListener('mute',mute);
  try{
   await new Promise<void>(resolve=>window.setTimeout(resolve,1500));
   if(interrupted||!this.mic||this.micMuted||!this.stream?.getAudioTracks().some(t=>t.readyState==='live')||document.hidden)throw new Error('Diagnostic interrupted');
   this.captureFrames=[];this.captureHits=0;this.diagnosticLiveCount=0;this.detector!.port.postMessage({capture:true});
   const start=this.ctx!.currentTime+.5;
   if(step==='leak'){for(let i=0;i<8;i++)this.click(start+i*.32,i%4===0,i%2===0);const dense=Math.max(.025,Math.min(.12,60/c.bpm/(c.clickSub?c.sub:1)));for(let i=0;i<8;i++)this.click(start+2.8+i*dense,i%4===0,i%2===0);}else if(step==='mixed'){for(let i=0;i<10;i++)this.click(start+i*.67,i%4===0,true);}
   await new Promise<void>(resolve=>window.setTimeout(resolve,seconds*1000));
   await new Promise<void>((resolve,reject)=>{
    const timeout=window.setTimeout(()=>{this.captureDone=null;reject(new Error('Diagnostic capture timed out'));},1000);
    this.captureDone=()=>{clearTimeout(timeout);this.captureDone=null;resolve();};
    this.detector!.port.postMessage({capture:false});
   });
   if(interrupted||!this.mic||this.micMuted||document.hidden)throw new Error('Diagnostic interrupted');
   return {step,expected,frames:[...this.captureFrames!],liveCount:this.captureHits};
  }finally{document.removeEventListener('visibilitychange',visibility);track?.removeEventListener('mute',mute);this.detector?.port.postMessage({capture:false});this.captureFrames=null;this.captureDone=null;this.diagnostic=false;this.stop();}
 }
 // A separate silent capture node receives the same microphone input as the detector.
 async measureLatency(c:Config):Promise<LatencyEstimate|null>{
  if(!this.mic||this.micMuted||this.active||this.testing||this.diagnostic||this.latencyTask||!c.volume)return null;
  this.invalidateLatency();const controller=new AbortController();this.latencyTask=controller;const signal=controller.signal;
  let node:AudioWorkletNode|null=null,source:MediaStreamAudioSourceNode|null=null,ctx:AudioContext|null=null,timeout:number|undefined;
  const voices:AudioBufferSourceNode[]=[];let probeGain:GainNode|null=null;
  const hidden=()=>{if(document.hidden)controller.abort();};
  document.addEventListener('visibilitychange',hidden);
  try{
   this.stop();await this.init();ctx=this.ctx;source=this.source;
   if(!ctx||!source||!this.sink||signal.aborted||document.hidden||ctx.state!=='running')return null;
   if(!this.latencyModule)this.latencyModule=ctx.audioWorklet.addModule(new URL('latency-capture.js?v=1',document.baseURI).href).catch(e=>{this.latencyModule=null;throw e;});await this.latencyModule;
   if(signal.aborted||!this.mic||this.ctx!==ctx||this.source!==source)return null;
   const rate=ctx.sampleRate,probe=makeLatencyProbe(rate),first=Math.ceil((ctx.currentTime+LEAD)*rate);
   const starts=Array.from({length:TRIALS},(_,i)=>first+Math.round(i*SPACING*rate));
   const begin=first-Math.round(.1*rate),end=starts.at(-1)!+Math.ceil((MAX_DELAY_MS/1000+.15)*rate)+probe.length;
   node=new AudioWorkletNode(ctx,'pulse-loopback',{numberOfInputs:1,numberOfOutputs:1,channelCount:1,processorOptions:{startFrame:begin,endFrame:end}});
   const capture= new Promise<Float32Array>((resolve,reject)=>{
    const abort=()=>reject(new Error('Loopback interrupted'));
    signal.addEventListener('abort',abort,{once:true});
    timeout=window.setTimeout(()=>{signal.removeEventListener('abort',abort);reject(new Error('Loopback timed out'));},9000);
    node!.port.onmessage=e=>{signal.removeEventListener('abort',abort);if(e.data.kind==='loopback'&&e.data.startFrame===begin&&e.data.samples instanceof Float32Array&&e.data.samples.length===end-begin)resolve(e.data.samples);else reject(new Error('Invalid loopback capture'));};
   });
   void capture.catch(()=>{}); // a scheduling exception must not leave an unhandled rejection
   source.connect(node);node.connect(this.sink);
   const buffer=ctx.createBuffer(1,probe.length,rate);buffer.getChannelData(0).set(probe);
   probeGain=ctx.createGain();probeGain.gain.value=Math.min(.75,c.volume/100*.65);probeGain.connect(ctx.destination);
   for(const start of starts){const v=ctx.createBufferSource();v.buffer=buffer;v.connect(probeGain);voices.push(v);v.start(start/rate);}
   const samples=await capture;
   if(signal.aborted||document.hidden||!this.mic||this.ctx!==ctx||this.source!==source||ctx.state!=='running'||!this.stream?.getAudioTracks().some(t=>t.readyState==='live'&&!t.muted))return null;
   const measured=estimateLatency(samples,probe,starts.map(s=>s-begin),rate);
   this.latency=measured;return measured;
  }catch{return null;}finally{
   window.clearTimeout(timeout);document.removeEventListener('visibilitychange',hidden);controller.abort();
   if(node){node.port.onmessage=null;try{source?.disconnect(node);}catch{}node.disconnect();}
   for(const v of voices){try{v.stop();}catch{}v.disconnect();}probeGain?.disconnect();
   if(this.latencyTask===controller)this.latencyTask=null;
  }
 }
 private click(t:number,accent:boolean,beat:boolean){
  const ctx=this.ctx!,kind:ClickKind=accent?'accent':beat?'beat':'sub';
  let buffer=this.clickBuffers.get(kind);
  if(!buffer){const wave=makeClick(ctx.sampleRate,kind,this.sound);buffer=ctx.createBuffer(1,wave.length,ctx.sampleRate);buffer.getChannelData(0).set(wave);this.clickBuffers.set(kind,buffer);}
  const source=ctx.createBufferSource();source.buffer=buffer;const level=ctx.createGain();level.gain.value=this.levels[accent?0:beat?1:2]/100;source.connect(level);level.connect(this.gain!);this.voices.add(source);
  source.onended=()=>{this.voices.delete(source);source.disconnect();level.disconnect();};source.start(t);
  if(this.active&&this.measured&&this.timingCalibration&&this.detector&&t>=this.startTime&&this.gain!.gain.value>0&&level.gain.value>0){const id=this.referenceScheduled.length;this.referenceScheduled.push({id,time:t});const stride=Math.max(1,Math.floor(ctx.sampleRate/12000)),data=buffer.getChannelData(0),wave:number[]=[];for(let i=0;i<Math.min(data.length,ctx.sampleRate*.032);i+=stride)wave.push(data[i]);this.detector.port.postMessage({reference:{run:this.referenceRun,id,time:t,delayMs:this.cfg!.offset,wave}});}
 }
 async testLeakage(volume:number,sensitivity:number):Promise<number>{
  if(!this.mic||this.active||this.testing)throw new Error('Microphone test unavailable');
  await this.init();this.setSensitivity(sensitivity);this.gain!.gain.value=volume/100*.45;
  this.testEvents=0;this.testing=true;
  try{
   const start=this.ctx!.currentTime+.25;
   for(let i=0;i<8;i++)this.click(start+i*.45,i%4===0,i%2===0);
   await new Promise<void>(resolve=>window.setTimeout(resolve,4000));
   if(!this.mic)throw new Error('Microphone disconnected');
   return this.testEvents;
  }finally{this.testing=false;}
 }
 async start(c:Config,layer?:ScheduledLayer){if(layer&&(this.mic||this.testing||this.diagnostic||c.mode==='adaptive'))throw new Error('Instrument playback is incompatible with active measurement');if(this.latencyTask)throw new Error('Latency measurement active');if(this.pauseTask)await this.pauseTask;await this.init();if(layer&&(layer.context!==this.ctx||this.mic))throw new Error('Invalid instrument playback context or microphone state');if(layer)this.micRevision++;if(c.mode==='adaptive'&&!this.mic)throw new Error('Adaptive speed требует включённого микрофона.');this.stop();this.scheduledLayer=layer??null;this.layerError=null;this.hadPause=false;this.configureSound(c);this.cfg={...c,offset:this.effectiveOffset(c.offset)};this.notes=[];this.rawHits=[];this.referenceRun++;this.referenceEvents=[];this.referenceScheduled=[];this.hitEvidence=[];this.skippedClicks=[];this.drainUntil=null;this.detector?.port.postMessage({referenceRun:this.referenceRun});this.liveCache=null;this.liveAt=-Infinity;this.finalStats=null;this.alignmentAmbiguity=0;this.extra=0;this.extraTimes=[];this.stages=[];this.adaptiveBpm=c.bpm;this.measured=this.mic;this.bar=0;this.step=0;this.global=0;this.gain!.gain.value=c.volume/100*.45;this.setSensitivity(c.sensitivity);
  this.countStart=this.ctx!.currentTime+.15;this.countNext=this.countStart;this.countIndex=0;this.startTime=this.countStart+c.countIn*c.beats*60/c.bpm;this.next=this.startTime;this.endTime=c.minutes>0?this.startTime+c.minutes*60:Infinity;this.stoppedAt=this.startTime;this.active=true;try{this.schedule();}catch(error){this.layerError=error;this.stop();throw error;}this.timer=window.setInterval(()=>{try{this.schedule();}catch(error){this.layerError=error;this.stop();}},25);}
 // Apply manual tempo to future notes only; already scheduled clicks are never moved.
 setLiveTempo(value:number):boolean{if(!this.active||this.paused||!this.ctx||!this.cfg||this.ctx.currentTime<this.startTime||this.cfg.mode==='adaptive'||this.cfg.mode==='ladder'||!Number.isFinite(value))return false;this.cfg.bpm=Math.max(30,Math.min(300,Math.round(value)));return true;}
 private schedule(){if(!this.active||this.paused||!this.ctx||!this.cfg||this.drainUntil!==null)return;const c=this.cfg;
  while(this.countIndex<c.countIn*c.beats&&this.countNext<this.ctx.currentTime+.15){if(this.countNext>=this.ctx.currentTime)this.click(this.countNext,this.countIndex%c.beats===0,true);this.countIndex++;this.countNext=this.countStart+this.countIndex*60/c.bpm;}
  while(this.next<this.ctx.currentTime+.15&&this.next<this.endTime){if(c.mode==='adaptive'&&this.step===0&&this.bar>0&&this.bar%4===0){
 const sample=this.notes.filter(n=>n.bar>=this.bar-4&&n.bar<this.bar-1);
 const first=sample[0]?.time??0,last=sample[sample.length-1];
 const end=last?last.time+last.interval:0;
 const settled=last&&this.ctx.currentTime>=last.time+.18+Math.max(0,c.offset)/1000+.05;
 const block=settled?evaluateRange(this.notes,this.rawHits,c.offset,first,end):null;
 const stage=this.timingCalibration&&this.recognitionReady&&block&&block.ambiguousHits<=Math.max(1,block.stats.hits*.05)?assess(this.adaptiveBpm,block.notes,block.extraTimes.length,c.ladderStep,c.ladderMax):{bpm:this.adaptiveBpm,accuracy:0,expected:sample.length,extra:0,decision:'check' as const,next:this.adaptiveBpm};this.stages.push(stage);this.adaptiveBpm=stage.next;
 }const b=barSpec(c.mode==='adaptive'?{...c,bpm:this.adaptiveBpm}:c,this.bar),beat=this.step%b.sub===0,accent=this.step%b.sub===b.accent,interval=60/b.bpm/b.sub;
  const n:Note={time:this.next,interval,bar:this.bar,step:this.step,global:this.global++,sub:b.sub,bpm:b.bpm,silent:b.silent,accent};
  this.notes.push(n);this.scheduledLayer?.step(n,this.endTime);if(!b.silent&&(beat||c.clickSub||c.mode==='accent')){if(this.next>=this.ctx.currentTime)this.click(this.next,c.mode==='accent'?accent:(c.accentSteps?.includes(this.step)??this.step===0),beat);else {this.skippedClicks.push(this.next);this.recognitionReady=false;}}
  this.next+=interval;this.step++;if(this.step>=c.beats*b.sub){this.step=0;this.bar++;}}
  if(this.ctx.currentTime>=this.endTime+.23+(this.measured?Math.max(0,c.offset)/1000:0))this.stop();
 }
 // AudioContext time freezes while suspended: no timestamp shifting or synthetic missed notes.
 async togglePause():Promise<boolean>{
  if(!this.active||!this.ctx||this.pauseTask)return false;
  const ctx=this.ctx,wasPaused=this.paused;
  if(!wasPaused){this.pausedAt=ctx.currentTime;}
  const task=(async()=>{
   try{
    if(wasPaused){await ctx.resume();if(!this.active||this.ctx!==ctx)return false;this.pausedAt=null;this.schedule();}
    else{await ctx.suspend();if(!this.active||this.ctx!==ctx)return false;this.pausedAt=ctx.currentTime;if(this.pausedAt>=this.startTime)this.hadPause=true;}
    return true;
   }catch{if(!wasPaused&&this.active)this.pausedAt=null;return false;}
  })();
  this.pauseTask=task;try{return await task;}finally{if(this.pauseTask===task)this.pauseTask=null;}
 }
 async finish(){
  if(!this.active||!this.measured||this.paused||!this.ctx||!this.cfg||this.drainUntil!==null){this.stop();return;}
  const run=this.referenceRun,cutoff=Math.min(this.ctx.currentTime,this.endTime);this.drainUntil=cutoff;window.clearInterval(this.timer);
  for(const o of this.voices){try{o.stop();}catch{}}this.voices.clear();
  await new Promise<void>(resolve=>window.setTimeout(resolve,Math.min(750,Math.max(0,this.cfg!.offset)+120)));
  if(this.active&&this.referenceRun===run)this.stop();
 }
 stop(){this.scheduledLayer?.stop();this.scheduledLayer=null;this.previewRevision++;const wasPaused=this.paused,ctx=this.ctx,pending=this.pauseTask;if(this.active){this.stoppedAt=Math.min(this.pausedAt??ctx!.currentTime,this.endTime,this.drainUntil??Infinity);if(wasPaused&&this.stoppedAt>=this.startTime)this.hadPause=true;}if(this.active&&this.measured&&this.cfg){const final=evaluateRange(this.notes,this.rawHits,this.cfg.offset,this.startTime,this.stoppedAt,true);this.finalStats=final.stats;this.alignmentAmbiguity=final.ambiguousHits;this.extraTimes=final.extraTimes;this.extra=this.extraTimes.length;}this.active=false;this.drainUntil=null;this.detector?.port.postMessage({referenceRun:null});this.pausedAt=null;window.clearInterval(this.timer);for(const o of this.voices){try{o.stop();}catch{}}this.voices.clear();if(wasPaused&&ctx&&this.mic){const resume=()=>{if(!this.active&&this.ctx===ctx&&ctx.state==='suspended')void ctx.resume().catch(()=>{});};if(pending)void pending.then(resume);else resume();}}
 snapshot(){const now=this.active?(this.pausedAt??this.ctx!.currentTime):this.stoppedAt;let index=this.notes.length-1;while(index>=0&&this.notes[index].time>now)index--;const current=this.notes[index];
 const counting=this.active&&now<this.startTime;const countBeat=counting&&this.cfg?Math.max(0,Math.floor((now-this.countStart)*this.cfg.bpm/60))+1:0;
 let nextIndex=index+1;while(current&&nextIndex<this.notes.length&&this.notes[nextIndex].bar===current.bar)nextIndex++;
 const upcoming=current&&this.notes[nextIndex]?.bar===current.bar+1?this.notes[nextIndex]:undefined;
 let recentStart=index+1;while(recentStart>0&&index+1-recentStart<80&&this.notes[recentStart-1].time>=now-4)recentStart--;
 const recent=this.notes.slice(recentStart,index+1);
 const cutoff=Math.max(this.startTime,now-.23-Math.max(0,this.cfg?.offset??0)/1000);
 if(this.active&&this.measured&&this.cfg&&(!this.liveCache||now-this.liveAt>=.5)){this.liveCache=evaluateRange(this.notes,this.rawHits,this.cfg.offset,Math.max(this.startTime,cutoff-30),cutoff).stats;this.liveAt=now;}
 return {active:this.active,paused:this.paused,counting,countBeat,upcoming,elapsed:Math.max(0,Math.min(this.endTime,now)-this.startTime),current,stats:(this.active?this.liveCache:this.finalStats)??summarizeAligned([],0),recent,measured:this.measured,detectedCount:this.rawHits.length,micEvents:this.micEvents,meterRms:this.meterRms,meterPeak:this.meterPeak,stages:[...this.stages]};}
}
