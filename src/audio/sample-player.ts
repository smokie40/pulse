import type {MusicalEvent} from '../music/score';
import {createSampleSelector} from './soundbank';
import type {LoadedBank} from './sample-loader';

type Voice={source:AudioBufferSourceNode;gain:GainNode;end:number;kind:'bass'|'drum';drumVoice?:string;released:boolean};
const RELEASE=.006;
export class SamplePlayer{
 private voices=new Set<Voice>();
 private currentBass:Voice|null=null;
 private readonly select:ReturnType<typeof createSampleSelector>;
 readonly output:GainNode;
 constructor(readonly context:BaseAudioContext,private readonly loaded:LoadedBank,destination:AudioNode,volume=.7){
  this.select=createSampleSelector(loaded.bank);this.output=context.createGain();this.output.gain.value=Math.max(0,Math.min(1,volume));this.output.connect(destination);
 }
 setVolume(volume:number){if(!Number.isFinite(volume))return;this.output.gain.setTargetAtTime(Math.max(0,Math.min(1,volume)),this.context.currentTime,.015);}
 attack(event:MusicalEvent,at:number){
  if(!Number.isFinite(at)||at<this.context.currentTime)throw new Error('Late sample attack');
  const entry=this.select(event),buffer=this.loaded.buffers.get(entry.path);
  if(!buffer)throw new Error('Recording was not preloaded: '+entry.path);
  if(event.kind==='bass')this.releaseBass(at);
  if(event.kind==='drum'&&event.voice==='closed-hat')for(const v of this.voices)if(v.drumVoice==='open-hat')this.release(v,at);
  const source=this.context.createBufferSource(),gain=this.context.createGain();
  source.buffer=buffer;
  // Recorded dynamic layers supply the attack character. Do not normalize them separately.
  gain.gain.value=1;
  source.connect(gain);gain.connect(this.output);
  const voice:Voice={source,gain,end:at+buffer.duration,kind:event.kind,drumVoice:event.kind==='drum'?event.voice:undefined,released:false};
  source.onended=()=>{this.voices.delete(voice);if(this.currentBass===voice)this.currentBass=null;source.disconnect();gain.disconnect();};
  this.voices.add(voice);if(event.kind==='bass')this.currentBass=voice;
  source.start(at);
 }
 private release(v:Voice,at:number){
  if(v.released||at>=v.end)return;
  v.released=true;
  const start=Math.max(this.context.currentTime,at-RELEASE),end=Math.max(start+.001,at);
  v.gain.gain.cancelScheduledValues(start);v.gain.gain.setValueAtTime(1,start);v.gain.gain.linearRampToValueAtTime(0,end);
  try{v.source.stop(end);}catch{}
  v.end=end;
 }
 releaseBass(at:number){if(this.currentBass)this.release(this.currentBass,at);this.currentBass=null;}
 silenceAt(at:number){for(const v of this.voices)this.release(v,at);this.currentBass=null;}
 stop(){
  // Stop even voices with a future start or previously scheduled release.
  for(const v of this.voices){try{v.source.stop();}catch{}}
  this.voices.clear();this.currentBass=null;
 }
 dispose(){this.stop();this.output.disconnect();}
}
