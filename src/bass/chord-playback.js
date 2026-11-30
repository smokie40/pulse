// A quiet synthesised triad, driven by the same transport as bass and drums.
// No independent timers, external downloads, or additional playback mode.
const AMP=.12,ATTACK=.018,RELEASE=.025;
export class ChordPlayback{
 constructor(context,destination,chords,volume){
  if(!Array.isArray(chords)||!chords.length||chords.some(c=>c.midi.length!==3||c.midi.some(n=>!Number.isInteger(n)||n<48||n>84)))throw new RangeError('Invalid chord progression');
  this.context=context;this.chords=chords;this.output=context.createGain();this.output.gain.value=Math.max(0,Math.min(1,volume));this.output.connect(destination);
  this.voices=new Set();this.current=[];this.bar=-1;
 }
 setVolume(volume){this.output.gain.setTargetAtTime(Math.max(0,Math.min(1,volume)),this.context.currentTime,.015);}
 attack(bar,at){
  this.bar=bar;
  for(const midi of this.chords[bar%this.chords.length].midi){
   const osc=this.context.createOscillator(),gain=this.context.createGain();
   osc.type='triangle';osc.frequency.value=440*2**((midi-69)/12);
   gain.gain.value=0;gain.gain.setValueAtTime(0,at);gain.gain.linearRampToValueAtTime(AMP,at+ATTACK);
   osc.connect(gain);gain.connect(this.output);
   const voice={osc,gain,start:at};
   osc.onended=()=>{this.voices.delete(voice);osc.disconnect();gain.disconnect();};
   this.voices.add(voice);this.current.push(voice);osc.start(at);
  }
 }
 release(at){
  for(const {osc,gain,start} of this.current){
   const end=Math.max(at,this.context.currentTime,start+.001);
   const from=Math.min(end,Math.max(this.context.currentTime,start,end-RELEASE));
   const level=AMP*Math.max(0,Math.min(1,(from-start)/ATTACK));
   gain.gain.cancelScheduledValues(from);gain.gain.setValueAtTime(level,from);gain.gain.linearRampToValueAtTime(0,end);
   osc.stop(end);
  }
  this.current=[];this.bar=-1;
 }
 step(note,endTime){
  const at=note.time,now=this.context.currentTime;
  if(at>=endTime)return;
  if(note.silent||at<now){this.release(Math.max(now,at));return;}
  if(this.bar!==note.bar){this.release(at);this.attack(note.bar,at);}
  if(at+note.interval>=endTime)this.release(endTime);
 }
 stop(){
  for(const voice of this.voices){try{voice.osc.stop();}catch{}}
  this.voices.clear();this.current=[];this.bar=-1;
 }
 dispose(){this.stop();this.output.disconnect();}
}
