// PULSE Rhythm Assessment Model v2.0 experimental. Times in seconds; errors in ms.
// Policy constants are engineering hypotheses, NOT validated population norms.
export const MODEL_VERSION='pulse-rhythm-v2.0-experimental';
export const POLICY=Object.freeze({absoluteMs:25,relative:.14,maxScaleMs:55,scaleFraction:.4,gateFraction:.6,maxGateMs:180,minNotes:40,minPairs:12,maxUncertaintyMs:8});
const mean=a=>a.length?a.reduce((s,v)=>s+v,0)/a.length:null;
const rms=a=>a.length?Math.sqrt(mean(a.map(v=>v*v))):null;
const quantile=(a,p)=>{if(!a.length)return null;const b=[...a].sort((x,y)=>x-y),k=(b.length-1)*p,i=Math.floor(k);return b[i]+(b[Math.min(i+1,b.length-1)]-b[i])*(k-i);};
export function timingScale(intervalSeconds){
 if(!Number.isFinite(intervalSeconds)||intervalSeconds<=0)throw RangeError('invalid interval');
 const d=intervalSeconds*1000;
 return Math.min(POLICY.maxScaleMs,POLICY.scaleFraction*d,Math.hypot(POLICY.absoluteMs,POLICY.relative*d));
}
export function timingWeight(errorMs,intervalSeconds){
 if(!Number.isFinite(errorMs))throw RangeError('invalid error');
 return Math.pow(2,-Math.pow(errorMs/timingScale(intervalSeconds),2));
}
function lowerBound(a,x){let lo=0,hi=a.length;while(lo<hi){const m=(lo+hi)>>>1;if(a[m]<x)lo=m+1;else hi=m;}return lo;}
function validate(notes,events,offset){
 if(!Array.isArray(notes)||!Array.isArray(events)||!Number.isFinite(offset))throw TypeError('invalid input');
 for(let i=0;i<notes.length;i++){const n=notes[i];if(!n||!Number.isFinite(n.time)||!Number.isFinite(n.interval)||n.interval<=0||i>0&&n.time<=notes[i-1].time)throw RangeError('notes must be strictly ordered');}
 for(let j=0;j<events.length;j++)if(!Number.isFinite(events[j])||j>0&&events[j]<events[j-1])throw RangeError('events must be ordered');
}
function geometry(notes,i){
 const n=notes[i],left=n.leftGap??(i?n.time-notes[i-1].time:n.interval),right=n.rightGap??(i+1<notes.length?notes[i+1].time-n.time:n.interval);
 return {left:Math.min(POLICY.maxGateMs/1000,POLICY.gateFraction*left),right:Math.min(POLICY.maxGateMs/1000,POLICY.gateFraction*right),interval:Math.min(n.interval,left,right)};
}
// Sparse dynamic program: highest-weight strictly increasing chain of candidate pairs.
// Each matched pair earns 1+q; unmatched events earn 0. No time warping or fitted phase shift.
// Delay updates for each note so no note can match more than one hit.
export function alignPerformance(notes,rawEvents,offsetMs=0){
 validate(notes,rawEvents,offsetMs);
 const times=rawEvents.map(t=>t-offsetMs/1000),bit=new Int32Array(times.length+1).fill(-1),states=[],degree=new Uint8Array(times.length);
 const better=(a,b)=>a>=0&&(b<0||states[a].value>states[b].value+1e-10||Math.abs(states[a].value-states[b].value)<=1e-10&&states[a].count>states[b].count);
 const query=end=>{let best=-1;for(let k=end;k>0;k-=k&-k)if(better(bit[k],best))best=bit[k];return best;};
 const update=(j,id)=>{for(let k=j+1;k<bit.length;k+=k&-k)if(better(id,bit[k]))bit[k]=id;};
 let overlappingNotes=0;
 for(let i=0;i<notes.length;i++){
  const n=notes[i],g=geometry(notes,i),pending=[];
  for(let j=lowerBound(times,n.time-g.left-1e-10);j<times.length&&times[j]<=n.time+g.right+1e-10;j++){
   const errorMs=(times[j]-n.time)*1000,q=timingWeight(errorMs,g.interval),prev=query(j),id=states.length;
   states.push({note:i,hit:j,errorMs,interval:g.interval,q,prev,value:(prev<0?0:states[prev].value)+1+q,count:(prev<0?0:states[prev].count)+1});
   pending.push(id);degree[j]=Math.min(2,degree[j]+1);
   if(states.length>2000000)throw RangeError('too many candidate pairs; unreliable input');
  }
  if(pending.length>1)overlappingNotes++;
  for(const id of pending)update(states[id].hit,id);
 }
 const pairs=[];for(let id=query(times.length);id>=0;id=states[id].prev){const {note,hit,errorMs,interval,q}=states[id];pairs.push({note,hit,errorMs,interval,q});}pairs.reverse();
 const usedNotes=new Set(pairs.map(p=>p.note)),usedHits=new Set(pairs.map(p=>p.hit));
 return {pairs,missed:notes.map((_,i)=>i).filter(i=>!usedNotes.has(i)),extra:times.map((_,i)=>i).filter(i=>!usedHits.has(i)),ambiguousHits:degree.reduce((s,n)=>s+(n>1?1:0),0),overlappingNotes};
}
function metrics(notes,pairs,extras){
 const N=notes.length,M=pairs.length,X=extras,errors=pairs.map(p=>p.errorMs),abs=errors.map(Math.abs),bias=mean(errors),center=quantile(errors,.5);
 const sumQ=pairs.reduce((s,p)=>s+p.q,0),den=N+X;
 const intervals=[];
 for(let j=1;j<pairs.length;j++){const p=pairs[j-1],q=pairs[j];if(q.note!==p.note+1||q.hit!==p.hit+1||(notes[p.note].global!==undefined&&notes[q.note].global!==notes[p.note].global+1))continue;const target=(notes[q.note].time-notes[p.note].time)*1000;if(target>0)intervals.push({ms:q.errorMs-p.errorMs,relative:(q.errorMs-p.errorMs)/target});}
 const t=pairs.map(p=>notes[p.note].time),tMean=mean(t);
 const xx=t.reduce((s,v)=>s+(v-tMean)**2,0);
 const span=t.length?t[t.length-1]-t[0]:0;
 const drift=span>=8&&M>=12&&xx>0?t.reduce((s,v,i)=>s+(v-tMean)*(errors[i]-bias),0)/xx:null;
 return {expected:N,matched:M,missed:N-M,extra:X,recall:N?M/N:null,precision:M+X?M/(M+X):null,coverage:N?100*M/den:null,
  score:N?100*sumQ/den:null,timing:M?100*sumQ/M:null,strict30:M?100*errors.filter(e=>Math.abs(e)<=30+1e-9).length/M:null,
  legacyWindowRate:N?100*pairs.filter(p=>Math.abs(p.errorMs)<=Math.min(30,p.interval*350)+1e-9).length/den:null,
  biasMs:bias,medianBiasMs:center,maeMs:mean(abs),rmseMs:rms(errors),p90AbsMs:quantile(abs,.9),centeredSdMs:bias===null?null:rms(errors.map(e=>e-bias)),madMs:center===null?null:quantile(errors.map(e=>Math.abs(e-center)),.5),
  phaseRmsPct:M?100*rms(pairs.map(p=>p.errorMs/(1000*p.interval))):null,
  adjacentPairs:intervals.length,pairCoverage:N>1?intervals.length/(N-1):null,
  intervalRmseMs:intervals.length>=Math.min(POLICY.minPairs,Math.max(11,N-1))?rms(intervals.map(x=>x.ms)):null,intervalRmsPct:intervals.length>=Math.min(POLICY.minPairs,Math.max(11,N-1))?100*rms(intervals.map(x=>x.relative)):null,
  phaseDriftMsPerSecond:drift,spanSeconds:span};
}
// uncertaintyMs is an externally established total error bound, not loopback jitter.
// The sensitivity range is conditional on this alignment; it is NOT a confidence interval.
export function assessPerformance(notes,events,measurement={}){
 const offset=measurement.offsetMs??0,u=measurement.uncertaintyMs??null;
 if(u!==null&&(!Number.isFinite(u)||u<0))throw RangeError('invalid uncertainty');
 const alignment=alignPerformance(notes,events,offset),m=metrics(notes,alignment.pairs,alignment.extra.length);
 let conditionalScoreRange=null;
 if(u!==null&&m.expected){let lo=0,hi=0;for(const p of alignment.pairs){const e=Math.abs(p.errorMs);lo+=timingWeight(e+u,p.interval);hi+=timingWeight(Math.max(0,e-u),p.interval);}const den=m.expected+m.extra;conditionalScoreRange=[100*lo/den,100*hi/den];}
 const smallestScale=notes.reduce((s,n,i)=>Math.min(s,timingScale(geometry(notes,i).interval)),Infinity);
 const reasons=[];
 if(!measurement.recognitionVerified)reasons.push('recognition-unverified');
 if(!measurement.timingVerified)reasons.push('timing-unverified');
 if(u===null||u>Math.min(POLICY.maxUncertaintyMs,smallestScale/3))reasons.push('uncertainty-unbounded-or-too-high');
 if(m.expected<POLICY.minNotes)reasons.push('short-sample');
 if(m.matched===0)reasons.push('no-matched-hits');
 // Competing candidate pairs are exposed, not hidden behind a numerical grade.
 if(alignment.ambiguousHits)reasons.push('assignment-ambiguous');
 const groups={};for(const key of ['audible','silent']){const ids=new Set(notes.map((n,i)=>n.silent===(key==='silent')?i:-1).filter(i=>i>=0));if(ids.size){const ns=notes.filter((_,i)=>ids.has(i)),ps=alignment.pairs.filter(p=>ids.has(p.note));groups[key]={expected:ns.length,matched:ps.length,timing:ps.length?100*mean(ps.map(p=>p.q)):null,biasMs:mean(ps.map(p=>p.errorMs)),rmseMs:rms(ps.map(p=>p.errorMs))};}}
 return {version:MODEL_VERSION,measurement:{offsetMs:offset,uncertaintyMs:u,status:reasons.length?'provisional':'eligible-for-validation',reasons},metrics:m,conditionalScoreRange,groups,alignment};
}

// Aggregate already aligned events without rematching a discontinuous subset.
export function summarizeAligned(notes,extra){
 const pairs=[];for(let i=0;i<notes.length;i++){const n=notes[i];if(!Number.isFinite(n.matched))continue;
 const interval=n.modelInterval??n.interval; pairs.push({note:i,hit:n.matchedHit??i,errorMs:n.matched,interval,q:timingWeight(n.matched,interval)});}
 const m=metrics(notes,pairs,extra);
 const round=v=>v===null?null:Math.round(v*10)/10;
 return {expected:m.expected,hits:m.matched,missed:m.missed,extra:m.extra,accuracy:round(m.score)??0,deviation:round(m.rmseMs),bias:round(m.biasMs),rhythm:{version:MODEL_VERSION,coverage:round(m.coverage),timing:round(m.timing),strict30:round(m.strict30),centeredSdMs:round(m.centeredSdMs),maeMs:round(m.maeMs),p90AbsMs:round(m.p90AbsMs),phaseRmsPct:round(m.phaseRmsPct),intervalRmseMs:round(m.intervalRmseMs),intervalRmsPct:round(m.intervalRmsPct),pairCoverage:round(m.pairCoverage===null?null:100*m.pairCoverage),drift:round(m.phaseDriftMsPerSecond),adjacentPairs:m.adjacentPairs}};
}
// Policy for practice guidance, not a validated professional competence norm.
export function rhythmQuality(s,minExpected=40){
 if(!s||s.expected<minExpected||s.hits<s.expected*.5||!s.rhythm||s.rhythm.version!==MODEL_VERSION)return 'unknown';
 const r=s.rhythm;
 if(r.coverage===null||r.timing===null||r.phaseRmsPct===null)return 'unknown';
 if(r.coverage<85||s.accuracy<75||r.phaseRmsPct>30||(r.intervalRmsPct!==null&&r.intervalRmsPct>35))return 'reduce';
 // At least 12 adjacent intervals for a positive decision, or all possible intervals in short blocks.
 const need=Math.min(12,Math.max(0,minExpected-1));
 if(r.coverage>=95&&r.timing>=90&&r.phaseRmsPct<=15&&r.adjacentPairs>=need&&r.pairCoverage>=85&&r.intervalRmsPct!==null&&r.intervalRmsPct<=20)return 'pass';
 return 'repeat';
}
