// Execute the exact production AudioWorklet source with synthetic PCM.
// Ground truth is the sample at which each generated pad transient starts.
export function runDetector(source){
 let seed=723;const rnd=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
 const results={};
 for(const rate of [44100,48000])for(const gap of [25,50,75,107,150,300])for(const amp of [.008,.025,.08])for(const rise of [.001,.004,.012])for(const mix of ['clean','noise','click']){
  let frame=0,P;const emitted=[];
  class Worklet{constructor(){this.port={postMessage:m=>{if(m.kind==='hit')emitted.push(m.time);}}}}
  const make=new Function('AudioWorkletProcessor','sampleRate','registerProcessor','getFrame',source.replaceAll('currentFrame','getFrame()'));
  make(Worklet,rate,(_,C)=>P=C,()=>frame);
  const processor=new P();processor.port.onmessage({data:{sensitivity:65,padProfile:{weights:[1,.2,0,-.2,0,0],noise:1e-8}}});
  const truth=Array.from({length:12},(_,i)=>(.15+i*gap/1000)),pcm=new Float32Array(Math.ceil((truth.at(-1)+.15)*rate));
  for(let i=0;i<pcm.length;i++)pcm[i]=(rnd()*2-1)*(mix==='noise'?.001:.0001);
  for(let j=0;j<truth.length;j++){
   const start=Math.round(truth[j]*rate);
   for(let i=0;i<Math.min(rate*.07,pcm.length-start);i++){
    const t=i/rate,env=Math.min(1,t/rise)*Math.exp(-t/.017);
    pcm[start+i]+=amp*env*(Math.sin(2*Math.PI*250*t)+.35*Math.sin(2*Math.PI*730*t));
   }
   if(mix==='click'&&j%4===0)for(let i=0;i<Math.min(rate*.045,pcm.length-start);i++){const t=i/rate;pcm[start+i]+=.10*Math.min(1,t/.003)*Math.exp(-t/.012)*Math.sin(2*Math.PI*2000*t);}
  }
  for(frame=0;frame<pcm.length;frame+=128)processor.process([[pcm.subarray(frame,frame+128)]]);
  // Unique chronological association by nearest truth, with strict < half-gap cap.
  const used=new Set(),err=[];
  for(const h of emitted){let best=-1,dist=Math.min(.025,gap/2000);for(let i=0;i<truth.length;i++){const x=Math.abs(h-truth[i]);if(!used.has(i)&&x<dist){dist=x;best=i;}}if(best>=0){used.add(best);err.push((h-truth[best])*1000);}}
  const key=mix,r=results[key]??={scenarios:0,expected:0,detected:0,matched:0,errors:[],byGap:{},byAmp:{},byRise:{}};
  for(const [obj,k] of [[r.byGap,gap],[r.byAmp,amp],[r.byRise,rise]]){const v=obj[k]??={expected:0,matched:0,errors:[]};v.expected+=truth.length;v.matched+=used.size;v.errors.push(...err);}
  r.scenarios++;r.expected+=truth.length;r.detected+=emitted.length;r.matched+=used.size;r.errors.push(...err);
 }
 const summarize=r=>({expected:r.expected,matched:r.matched,recall:+(100*r.matched/r.expected).toFixed(2),bias:r.errors.length?+(r.errors.reduce((a,b)=>a+b,0)/r.errors.length).toFixed(2):null,p95:r.errors.length?+r.errors.map(Math.abs).sort((a,b)=>a-b)[Math.floor(.95*(r.errors.length-1))].toFixed(2):null});
 return Object.fromEntries(Object.entries(results).map(([k,r])=>[k,{scenarios:r.scenarios,...summarize(r),falseEvents:r.detected-r.matched,byGap:Object.fromEntries(Object.entries(r.byGap).map(([k,v])=>[k,summarize(v)])),byAmp:Object.fromEntries(Object.entries(r.byAmp).map(([k,v])=>[k,summarize(v)])),byRise:Object.fromEntries(Object.entries(r.byRise).map(([k,v])=>[k,summarize(v)]))}]));
}
