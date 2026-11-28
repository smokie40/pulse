import type {Note} from '../training';
import {subdivisionTicks,barTicks} from '../music/timing';
import type {Part,BassEvent} from '../music/score';
import {SamplePlayer} from './sample-player';

// The engine owns time. A part never creates its own timer.
// Event releases follow actual scheduled subdivision boundaries, not a BPM
// snapshot at attack time; tempo changes therefore cannot lengthen holds incorrectly.
export type PartProvider=(bar:number,sub:number)=>Part;
export class ScorePlayback{
 get context(){return this.player.context;}
 private heldUntil=-1;
 private silent=false;
 private lastBar=-1;
 private part:Part|null=null;
 private lastTick=-1;
 constructor(private readonly player:SamplePlayer,private readonly getPart:PartProvider){}
 step(note:Note,endTime:number){
  const at=note.time;
  if(at>=endTime)return;
  if(note.silent||at<this.player.context.currentTime){
   this.player.silenceAt(Math.max(at,this.player.context.currentTime));this.heldUntil=-1;this.silent=true;return;
  }
  if(note.bar!==this.lastBar){
   this.part=this.getPart(note.bar,note.sub);this.lastBar=note.bar;
  }
  const part=this.part!;
  const tick=(note.bar%part.bars)*barTicks(part.meter)+note.step*subdivisionTicks(part.meter,note.sub);
  // The previous loop's end is the current loop's tick zero.
  if(tick<this.lastTick&&this.heldUntil>=0){this.player.releaseBass(at);this.heldUntil=-1;}
  this.lastTick=tick;
  const events=part.events.filter(e=>e.tick===tick);
  if(this.silent){this.silent=false;this.heldUntil=-1;}
  if(this.heldUntil>=0&&tick>=this.heldUntil){this.player.releaseBass(at);this.heldUntil=-1;}
  for(const event of events){
   this.player.attack(event,at);
   if(event.kind==='bass')this.heldUntil=tick+(event as BassEvent).duration;
  }
  if(at+note.interval>=endTime)this.player.silenceAt(endTime);
 }
 stop(){this.player.stop();this.heldUntil=-1;this.lastBar=-1;this.lastTick=-1;this.part=null;this.silent=false;}
}
