import {test,expect} from 'vitest';
import {readFileSync} from 'node:fs';
const source=readFileSync(new URL('../public/hit-detector.js',import.meta.url),'utf8');
function simulate({delay=68,signal=true,pad=false}={}){
 const rate=48000;let frame=0,Processor;const messages=[];
 class Worklet{constructor(){this.port={postMessage:m=>messages.push(m)};}}
 new Function('AudioWorkletProcessor','sampleRate','registerProcessor','getFrame',source.replaceAll('currentFrame','getFrame()'))(Worklet,rate,(_,C)=>Processor=C,()=>frame);
 const proc=new Processor();proc.port.onmessage({data:{referenceRun:1,sensitivity:65,padProfile:{weights:[1,0,0,0,0,0],noise:1e-8}}});
 const wave=Array.from({length:384},(_,i)=>.2*Math.sin(2*Math.PI*(500*i/12000+3000*(i/12000)**2/.064))*Math.min(1,i/16)*Math.exp(-i/180));
 proc.port.onmessage({data:{reference:{run:1,id:0,time:.2,delayMs:68,wave}}});
 const pcm=new Float32Array(rate*.5),pos=Math.round(rate*(.2+delay/1000));
 if(signal)for(let i=0;i<wave.length*4;i++){const k=Math.floor(i/4),f=i/4-k;pcm[pos+i]=(wave[k]??0)*(1-f)+(wave[k+1]??0)*f;}
 if(pad)for(let i=0;i<rate*.025;i++)pcm[pos+i]+=.08*Math.sin(2*Math.PI*250*i/rate)*Math.exp(-i/600);
 for(frame=0;frame<pcm.length;frame+=128)proc.process([[pcm.subarray(frame,frame+128)]]);
 return messages.filter(m=>m.kind==='reference');
}
test('independent reference observation locates a synthetic click on the input sample clock',()=>{const [r]=simulate({delay:73,pad:true});expect(r.reason).toBe('observed');expect(r.observed).toBeCloseTo(.273,3);});
test('silence never invents a reference onset',()=>{const [r]=simulate({signal:false});expect(r.observed).toBeNull();expect(r.reason).toBe('uncertain-correlation');});
