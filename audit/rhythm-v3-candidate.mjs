// Research candidate only. No application imports or production changes.
// Units: seconds for timestamps, milliseconds for errors.
export const VERSION='pulse-rhythm-v3-audit';
export const scale=d=>Math.min(65,.5*d,Math.hypot(35,.12*d));
export const weight=(e,d)=>1/(1+(e/scale(d))**2);
const lb=(a,x)=>{let l=0,r=a.length;while(l<r){const m=(l+r)>>>1;if(a[m]<x)l=m+1;else r=m;}return l;};
// Compare gates independently from grading. Maximize count/timing utility, never warp time.
export function align(notes,hits,{gate=.6,offsetMs=0,exclude=null}={}){
 const times=hits.map(h=>h-offsetMs/1000),bit=new Int32Array(times.length+1).fill(-1),states=[],degree=new Uint8Array(times.length),nd=new Uint16Array(notes.length);
 const better=(a,b)=>a>=0&&(b<0||states[a].value>states[b].value+1e-10||Math.abs(states[a].value-states[b].value)<=1e-10&&states[a].count>states[b].count);
 const query=end=>{let b=-1;for(let k=end;k>0;k-=k&-k)if(better(bit[k],b))b=bit[k];return b;};
 const update=(j,id)=>{for(let k=j+1;k<bit.length;k+=k&-k)if(better(id,bit[k]))bit[k]=id;};
 for(let i=0;i<notes.length;i++){
  const n=notes[i],l=i?n.time-notes[i-1].time:n.interval,r=i+1<notes.length?notes[i+1].time-n.time:n.interval,d=1000*Math.min(n.interval,l,r);
  const pending=[];
  for(let j=lb(times,n.time-Math.min(.18,gate*l)-1e-10);j<times.length&&times[j]<=n.time+Math.min(.18,gate*r)+1e-10;j++){
   if(exclude&&exclude[0]===i&&exclude[1]===j)continue;
   const e=(times[j]-n.time)*1000;
   // Fixed association utility, independent of grading scale. Phase matters at fast tempos.
   const utility=1+Math.exp(-.5*(e/Math.min(35,.3*d))**2),prev=query(j),id=states.length;
   states.push({note:i,hit:j,errorMs:e,interval:d/1000,prev,value:(prev<0?0:states[prev].value)+utility,count:(prev<0?0:states[prev].count)+1});
   pending.push(id);degree[j]=Math.min(2,degree[j]+1);nd[i]++;
  }
  for(const id of pending)update(states[id].hit,id);
 }
 const best=query(times.length),pairs=[];for(let k=best;k>=0;k=states[k].prev){const {note,hit,errorMs,interval}=states[k];pairs.push({note,hit,errorMs,interval});}pairs.reverse();
 return {pairs,value:best<0?0:states[best].value,degree,nd,missed:notes.length-pairs.length,extra:hits.length-pairs.length};
}
// Exact leave-one-match-out margin; expensive offline diagnostic, not a live algorithm.
// Includes alternative paths that delete or shift multiple matches, not merely nearby candidates.
export function margins(notes,hits,opts={}){
 const best=align(notes,hits,opts);
 return best.pairs.map(p=>({note:p.note,hit:p.hit,margin:Math.max(0,best.value-align(notes,hits,{...opts,exclude:[p.note,p.hit]}).value)}));
}
export function score(notes,hits,pairs){
 const N=notes.length,K=hits.length,M=pairs.length;
 if(!N)return {score:null,coverage:null,timing:null,bias:null,mae:null,intervalRms:null};
 const q=pairs.reduce((s,p)=>s+weight(p.errorMs,p.interval*1000),0);
 // F1 count factor, bounded and symmetric between insertion and deletion.
 const coverage=100*2*M/(N+K),timing=M?100*q/M:null;
 const e=pairs.map(p=>p.errorMs),r=[];
 for(let i=1;i<M;i++)if(pairs[i].note===pairs[i-1].note+1&&pairs[i].hit===pairs[i-1].hit+1)r.push(e[i]-e[i-1]);
 return {score:100*2*q/(N+K),coverage,timing,bias:M?e.reduce((a,b)=>a+b,0)/M:null,mae:M?e.reduce((a,b)=>a+Math.abs(b),0)/M:null,intervalRms:r.length?Math.sqrt(r.reduce((a,b)=>a+b*b,0)/r.length):null};
}
