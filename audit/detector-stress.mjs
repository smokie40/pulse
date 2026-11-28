// Independent stress matrix: actual PULSE PCM click samples, artificial pad waveforms.
// Fixed profile, not trained to each waveform; this is a robustness test, not a product recall estimate.
export function compareDetectors(source,sampleSource){
 const samples=JSON.parse(sampleSource.slice(sampleSource.indexOf('{',sampleSource.indexOf('export const samples')),sampleSource.lastIndexOf('}')+1));
 const names=['woodblock','rimshot','electronic'];
 const chars='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
 function decode(s){let a=0,b=0;const bytes=[];for(const c of s){if(c==='=')break;const v=chars.indexOf(c);if(v<0)continue;a=(a<<6)|v;b+=6;if(b>=8){b-=8;bytes.push((a>>b)&255);}}return Float32Array.from({length:bytes.length/2},(_,i)=>((bytes[2*i]|bytes[2*i+1]<<8)<<16>>16)/32768);}
 const waves=Object.fromEntries(names.map(n=>[n,decode(samples[n].pcm)]));
 const variants={v2:source,lowerFloor:source.replaceAll('.028*Math.pow','.018*Math.pow'),relaxedRise:source.replace('previous*2.2','previous*1.35').replace('state.attackPeak*.48','state.attackPeak*.30'),combined:source.replaceAll('.028*Math.pow','.018*Math.pow').replace('previous*2.2','previous*1.35').replace('state.attackPeak*.48','state.attackPeak*.30')};
 const totals=Object.fromEntries(Object.keys(variants).map(k=>[k,{expected:0,matched:0,extra:0,negativeExtra:0,negativeSeconds:0,errors:[],quietExpected:0,quietMatched:0,clickExpected:0,clickMatched:0}]));
 let seed=89131;const rnd=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
 let scenarios=0;
 function execute(rate,pcm,truth,negative,amp,click,gap){
  scenarios++;
  for(const [name,code] of Object.entries(variants)){
   let frame=0,P;const out=[];class W{constructor(){this.port={postMessage:m=>{if(m.kind==='hit')out.push(m.time);}}}}
   new Function('AudioWorkletProcessor','sampleRate','registerProcessor','getFrame',code.replaceAll('currentFrame','getFrame()'))(W,rate,(_,C)=>P=C,()=>frame);
   const p=new P();p.port.onmessage({data:{sensitivity:65,padProfile:{weights:[1,.2,0,-.2,0,0],noise:1e-8}}});
   for(frame=0;frame<pcm.length;frame+=128)p.process([[pcm.subarray(frame,frame+128)]]);
   const used=new Set(),r=totals[name];r.expected+=truth.length;
   for(const t of out){let best=-1,dist=Math.min(.025,gap/2000);for(let i=0;i<truth.length;i++){const d=Math.abs(t-truth[i]);if(!used.has(i)&&d<dist){best=i;dist=d;}}if(best>=0){used.add(best);r.errors.push((t-truth[best])*1000);}}
   r.matched+=used.size;r.extra+=out.length-used.size;
   if(negative){r.negativeExtra+=out.length;r.negativeSeconds+=pcm.length/rate;}
   if(amp===.008){r.quietExpected+=truth.length;r.quietMatched+=used.size;}
   if(click&&!negative){r.clickExpected+=truth.length;r.clickMatched+=used.size;}
  }
 }
 function addClick(pcm,rate,start,wave,level){const pos=Math.round(start*rate);for(let i=0;i<Math.ceil(wave.length*rate/32000)&&pos+i<pcm.length;i++){const p=i*32000/rate,j=Math.floor(p),f=p-j;pcm[pos+i]+=level*((wave[j]??0)*(1-f)+(wave[j+1]??0)*f);}}
 for(const rate of [44100,48000])for(const gap of [50,107,150])for(const amp of [.008,.025,.08])for(const freq of [250,500])for(const click of [null,...names]){
  const truth=Array.from({length:10},(_,i)=>.15+i*gap/1000),pcm=new Float32Array(Math.ceil((truth.at(-1)+.15)*rate));
  for(let i=0;i<pcm.length;i++)pcm[i]=(rnd()*2-1)*.001;
  for(let j=0;j<truth.length;j++){
   const pos=Math.round(truth[j]*rate),rise=j%2?.009:.002,level=amp*(j%2?.8:1.2);
   for(let i=0;i<Math.min(rate*.075,pcm.length-pos);i++){const t=i/rate;pcm[pos+i]+=level*Math.min(1,t/rise)*Math.exp(-t/.023)*(Math.sin(2*Math.PI*freq*t)+.25*Math.sin(2*Math.PI*1130*t));}
   if(click&&j%3===0)addClick(pcm,rate,truth[j]+(j%2?.012:0),waves[click],.10);
  }
  execute(rate,pcm,truth,false,amp,click,gap);
 }
 for(const rate of [44100,48000])for(const click of [null,...names])for(const noise of [.0001,.003,.008]){
  const pcm=new Float32Array(rate*2);for(let i=0;i<pcm.length;i++)pcm[i]=(rnd()*2-1)*noise;
  if(click)for(let i=0;i<8;i++)addClick(pcm,rate,.1+i*.2,waves[click],.1);
  execute(rate,pcm,[],true,0,click,200);
 }
 const ratio=(a,b)=>b?+(100*a/b).toFixed(2):null;
 return {scenarios,variants:Object.fromEntries(Object.entries(totals).map(([k,r])=>[k,{expected:r.expected,matched:r.matched,recall:ratio(r.matched,r.expected),precision:ratio(r.matched,r.matched+r.extra),extra:r.extra,negativeExtra:r.negativeExtra,negativeSeconds:r.negativeSeconds,quietRecall:ratio(r.quietMatched,r.quietExpected),mixedRecall:ratio(r.clickMatched,r.clickExpected),bias:r.errors.length?+(r.errors.reduce((a,b)=>a+b,0)/r.errors.length).toFixed(2):null,p95:r.errors.length?+r.errors.map(Math.abs).sort((a,b)=>a-b)[Math.floor(.95*(r.errors.length-1))].toFixed(2):null}]))};
}
