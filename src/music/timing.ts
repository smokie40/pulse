// Musical time is independent of BPM. One quarter note has 96 integer ticks.
export const TICKS_PER_QUARTER=96;
export type Meter={numerator:number;denominator:4|8;tempoUnit:4|8;groups?:readonly number[]};
export const COMMON_TIME:Meter={numerator:4,denominator:4,tempoUnit:4};
export const SEVEN_EIGHT:Meter={numerator:7,denominator:8,tempoUnit:8,groups:[2,2,3]};
export function pulseTicks(meter:Meter){return TICKS_PER_QUARTER*4/meter.tempoUnit;}
export function barTicks(meter:Meter){return meter.numerator*TICKS_PER_QUARTER*4/meter.denominator;}
export function subdivisionTicks(meter:Meter,sub:number){
 const ticks=pulseTicks(meter)/sub;
 if(!Number.isInteger(sub)||sub<1||!Number.isInteger(ticks))throw new RangeError('Unsupported subdivision');
 return ticks;
}
export function movingAccent(bar:number,sub:number){return bar%sub;}
export function ticksToSeconds(ticks:number,bpm:number,meter:Meter){
 if(!Number.isFinite(bpm)||bpm<=0)throw new RangeError('Invalid BPM');
 return ticks/pulseTicks(meter)*60/bpm;
}
