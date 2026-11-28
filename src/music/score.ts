import {barTicks,subdivisionTicks,type Meter} from './timing';

export type BassPosition={string:number;fret:number};
export type BassEvent={kind:'bass';tick:number;duration:number;string:number;fret:number;midi:number;velocity:number;accent:boolean;articulation:'normal'};
export type DrumVoice='kick'|'snare'|'closed-hat'|'open-hat'|'ride'|'crash'|'tom-high'|'tom-mid'|'tom-low';
export type DrumEvent={kind:'drum';tick:number;voice:DrumVoice;velocity:number;accent:boolean;articulation:'normal'};
export type MusicalEvent=BassEvent|DrumEvent;
export type Part<E extends MusicalEvent=MusicalEvent>={meter:Meter;bars:number;length:number;events:readonly E[]};
export type PracticeScore={target:Part;reference:Part;accompaniment?:Part};
export type BassSlot={kind:'attack';event:BassEvent}|{kind:'hold';event:BassEvent}|{kind:'rest'};
const OPEN_MIDI:Record<4|5,readonly number[]>={4:[28,33,38,43],5:[23,28,33,38,43]};
export function bassPitch(strings:4|5,position:BassPosition){
 const open=OPEN_MIDI[strings]?.[position.string];
 if(open===undefined||!Number.isInteger(position.fret)||position.fret<0||position.fret>24)throw new RangeError('Invalid bass position');
 return open+position.fret;
}
export function compileBassGrid({meter,sub,strings,notes,holds=[],accentSlots=[]}:{
 meter:Meter;sub:number;strings:4|5;notes:readonly (BassPosition|null)[];holds?:readonly number[];accentSlots?:readonly number[];
}):Part<BassEvent>{
 const step=subdivisionTicks(meter,sub),length=notes.length*step,bar=barTicks(meter);
 if(!length||length%bar!==0)throw new RangeError('Grid must contain complete bars');
 const hold=new Set(holds),accents=new Set(accentSlots);
 if(hold.size!==holds.length||holds.some(i=>!Number.isInteger(i)||i<1||i>=notes.length||notes[i]!==null))throw new RangeError('Invalid hold slot');
 if(accents.size!==accentSlots.length||accentSlots.some(i=>!Number.isInteger(i)||i<0||i>=notes.length||!notes[i]))throw new RangeError('Invalid accent slot');
 const events:BassEvent[]=[];
 let current:BassEvent|undefined;
 notes.forEach((note,i)=>{
  if(note){const accent=accents.has(i);current={kind:'bass',tick:i*step,duration:step,string:note.string,fret:note.fret,midi:bassPitch(strings,note),velocity:accent?112:76,accent,articulation:'normal'};events.push(current);}
  else if(hold.has(i)){if(!current||current.tick+current.duration!==i*step)throw new RangeError('Hold without preceding note');current.duration+=step;}
  else current=undefined;
 });
 return {meter,bars:length/bar,length,events};
}
// Projection for tablature: rests and continuations are derived from actual note lengths.
export function bassSlots(part:Part<BassEvent>,sub:number):BassSlot[]{
 const step=subdivisionTicks(part.meter,sub);
 if(part.length%step||part.events.some(e=>e.tick%step||e.duration%step||e.tick<0||e.duration<step||e.tick+e.duration>part.length))throw new RangeError('Part is not aligned to the selected grid');
 const slots:BassSlot[]=Array.from({length:part.length/step},()=>({kind:'rest'}));
 for(const event of part.events){
  const start=event.tick/step,end=(event.tick+event.duration)/step;
  for(let i=start;i<end;i++){if(slots[i].kind!=='rest')throw new RangeError('Overlapping bass events');slots[i]={kind:i===start?'attack':'hold',event};}
 }
 return slots;
}
export function compileDrumGrid(meter:Meter,sub:number,bars:number,hits:readonly {slot:number;voice:DrumVoice;velocity:number;accent?:boolean}[]):Part<DrumEvent>{
 if(!Number.isInteger(bars)||bars<1)throw new RangeError('Invalid bar count');
 const step=subdivisionTicks(meter,sub),length=bars*barTicks(meter),seen=new Set<string>();
 const events:DrumEvent[]=hits.map<DrumEvent>(h=>{
  const tick=h.slot*step,key=h.voice+':'+tick;
  if(!Number.isInteger(h.slot)||tick<0||tick>=length||!Number.isInteger(h.velocity)||h.velocity<1||h.velocity>127||seen.has(key))throw new RangeError('Invalid or duplicate drum hit');
  seen.add(key);return {kind:'drum',tick,voice:h.voice,velocity:h.velocity,accent:!!h.accent,articulation:'normal'};
 }).sort((a,b)=>a.tick-b.tick);
 return {meter,bars,length,events};
}
export function practiceScore(target:Part,accompaniment?:Part):PracticeScore{
 if(accompaniment&&(target.length!==accompaniment.length||target.meter.numerator!==accompaniment.meter.numerator||target.meter.denominator!==accompaniment.meter.denominator||target.meter.tempoUnit!==accompaniment.meter.tempoUnit))throw new RangeError('Incompatible accompaniment');
 // Reference is a distinct logical part, even when it plays exactly the target.
 return {target,reference:{...target,events:target.events.map(e=>({...e}))},accompaniment};
}
