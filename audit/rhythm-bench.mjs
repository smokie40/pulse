import {alignPerformance,assessPerformance,timingWeight} from '../src/rhythm-model-v2.js';
import {align,margins,score,weight} from './rhythm-v3-candidate.mjs';
export function runRhythm(seed=19427){
 let state=seed;const random=()=>{state=(Math.imul(state,1664525)+1013904223)>>>0;return state/4294967296;};
 const normal=()=>Math.sqrt(-2*Math.log(Math.max(random(),1e-12)))*Math.cos(2*Math.PI*random());
 const results={};let count=0,notesTotal=0,eventsTotal=0;
 const cases=['ideal','jitter5','jitter15','jitter30','bias25','alternating20','drift','dropout','duplicates','detectorNoise','latencyError','mixed','tempoChange'];
 for(const bpm of [50,80,100,120,140,180,200,240])for(const sub of [2,3,4,6])for(const kind of cases)for(let trial=0;trial<32;trial++){
  const notes=[];let t=1;
  for(let i=0;i<64;i++){const d=60/(bpm*(kind==='tempoChange'&&i>=32?1.2:1))/((kind==='mixed'&&i>=32)?sub*1.5:sub);notes.push({time:t,interval:d,silent:false});t+=d;}
  const events=[];for(let i=0;i<notes.length;i++){
   const n=notes[i],d=n.interval*1000;let e=0;
   if(kind.startsWith('jitter'))e=normal()*Number(kind.slice(6));
   if(kind==='bias25')e=25;
   if(kind==='alternating20')e=i%2?20:-20;
   if(kind==='drift')e=i*.8;
   if(kind==='mixed'||kind==='tempoChange')e=normal()*12;
   if(kind==='dropout'&&random()<.10||kind==='detectorNoise'&&random()<.05)continue;
   if(kind==='detectorNoise')e=normal()*6;
   if(kind==='latencyError')e=15+normal()*2;
   events.push({time:n.time+e/1000,id:i});
   if(kind==='duplicates'&&random()<.10||kind==='detectorNoise'&&random()<.05)events.push({time:n.time+(e+Math.min(25,d*.35))/1000,id:-1});
  }
  events.sort((a,b)=>a.time-b.time);const hits=events.map(e=>e.time),v2=alignPerformance(notes,hits),a=align(notes,hits),wide=align(notes,hits,{gate:.75});
  const result=results[kind]??={runs:0,truth:0,v2Correct:0,v3Correct:0,wideCorrect:0,v2Wrong:0,v3Wrong:0,wideWrong:0,v2Score:0,v3Score:0,sameAlignmentScore:0,overlap:0};
  const correct=x=>x.pairs.filter(p=>events[p.hit].id===p.note).length;
  const c2=correct(v2),c3=correct(a),cw=correct(wide);
  result.runs++;result.truth+=events.filter(x=>x.id>=0).length;result.v2Correct+=c2;result.v3Correct+=c3;result.wideCorrect+=cw;result.v2Wrong+=v2.pairs.length-c2;result.v3Wrong+=a.pairs.length-c3;result.wideWrong+=wide.pairs.length-cw;
  result.v2Score+=100*v2.pairs.reduce((s,p)=>s+p.q,0)/(notes.length+v2.extra.length);
  result.v3Score+=score(notes,hits,a.pairs).score;result.sameAlignmentScore+=score(notes,hits,v2.pairs).score;result.overlap+=v2.ambiguousHits;
  for(const x of [v2,a,wide]){const p=x.pairs;if(p.some((v,i)=>i&&(v.note<=p[i-1].note||v.hit<=p[i-1].hit)))throw Error('non-monotone');}
  count++;notesTotal+=notes.length;eventsTotal+=events.length;
 }
 const summary=Object.fromEntries(Object.entries(results).map(([k,r])=>[k,{runs:r.runs,truth:r.truth,identityRecall:[r.v2Correct,r.v3Correct,r.wideCorrect].map(v=>+(100*v/r.truth).toFixed(2)),wrongMatches:[r.v2Wrong,r.v3Wrong,r.wideWrong],meanScore:[r.v2Score,r.sameAlignmentScore,r.v3Score].map(v=>+(v/r.runs).toFixed(2)),overlap:r.overlap}]));
 const n=[{time:1,interval:.1},{time:1.1,interval:.1},{time:1.2,interval:.1}],h=[1,1.141,1.2],tie=[1,1.15,1.2];
 return {seed,count,notesTotal,eventsTotal,summary,marginExample:{clearlyPreferred:margins(n,h),midpoint:margins(n,tie)}};
}
