import {alignPerformance,summarizeAligned,POLICY,type RhythmStats} from './rhythm-model-v3.js';
import type {Note} from './training';
// Raw events stay on the sample clock. Only the independently measured offset is subtracted.
export function lowerBound<T>(xs:readonly T[],t:number,key:(x:T)=>number){let lo=0,hi=xs.length;while(lo<hi){const m=(lo+hi)>>>1;if(key(xs[m])<t)lo=m+1;else hi=m;}return lo;}
const midpoint=(a:number,b:number)=>(a+b)/2;
export function evaluateRange(notes:readonly Note[],events:readonly number[],offset:number,from:number,to:number,commit=false){
 const first=lowerBound(notes,from,n=>n.time),last=lowerBound(notes,to,n=>n.time);
 if(to<=from)return {stats:summarizeAligned([],0),extraTimes:[],notes:[],ambiguousHits:0};
 // Include context on both sides in live and block analysis. Final analysis excludes unplayed notes.
 const lo=commit?first:Math.max(0,first-2),hi=commit?last:Math.min(notes.length,last+2);
 const selected=notes.slice(lo,hi).map((n,i)=>{const k=lo+i;return {...n,matched:undefined as number|undefined,matchedHit:undefined as number|undefined,modelInterval:undefined as number|undefined,leftGap:k? n.time-notes[k-1].time:n.interval,rightGap:k+1<notes.length&&(!commit||k+1<last)?notes[k+1].time-n.time:n.interval};});
 const corrected=(t:number)=>t-offset/1000;
 const rangeStart=lo>0?notes[lo].time-POLICY.maxGateMs/1000:notes[lo]?.time-Math.min(POLICY.maxGateMs/1000,(notes[lo]?.interval??0)*POLICY.gateFraction);
 const rangeEnd=commit?to:Math.min(to+POLICY.maxGateMs/1000+(notes[hi-1]?.interval??0), (notes[hi-1]?.time??to)+POLICY.maxGateMs/1000);
 const a=lowerBound(events,Number.isFinite(rangeStart)?rangeStart:from,corrected),b=lowerBound(events,Math.max(to,rangeEnd),corrected);
 const alignment=alignPerformance(selected,events.slice(a,b),offset);
 for(const p of alignment.pairs){const n=selected[p.note];n.matched=p.errorMs;n.matchedHit=a+p.hit;n.modelInterval=p.interval;}
 const target=selected.slice(first-lo,last-lo);
 const start=first===0?(notes[0]?.time??from)-Math.min(POLICY.maxGateMs/1000,(notes[0]?.interval??0)*POLICY.gateFraction):midpoint(notes[first-1].time,notes[first]?.time??from);
 const end=commit?to:last>0&&last<notes.length?midpoint(notes[last-1].time,notes[last].time):to;
 const extraTimes=alignment.extra.map(i=>corrected(events[a+i])).filter(t=>t>=start&&t<end);
 if(commit){for(const n of notes){delete n.matched;delete n.matchedHit;delete n.modelInterval;}for(let i=0;i<target.length;i++){const src=target[i],dst=notes[first+i];dst.matched=src.matched;dst.matchedHit=src.matchedHit;dst.modelInterval=src.modelInterval;}}
 const stats:RhythmStats=summarizeAligned(target,extraTimes.length);
 return {stats,extraTimes,notes:target,ambiguousHits:alignment.ambiguousHits};
}
