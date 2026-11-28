import type {MusicalEvent,DrumVoice} from '../music/score';

export type SampleEntry={
 path:string;sha256:string;bytes:number;duration:number;channels:number;sampleRate:number;
 minVelocity:number;maxVelocity:number;variant:number;
 rootMidi?:number;voice?:DrumVoice;side?:'left'|'right';
};
export type Bank={id:string;kind:'bass'|'drum';license:string;author:string;attribution:string;source:string;entries:SampleEntry[]};
export type BankManifest={schema:1;format:'flac'|'opus';banks:Bank[]};
const voices=new Set(['kick','snare','closed-hat','open-hat','ride','crash','tom-high','tom-mid','tom-low']);
const integer=(n:unknown,min:number,max:number)=>typeof n==='number'&&Number.isInteger(n)&&n>=min&&n<=max;
function validText(s:unknown){return typeof s==='string'&&s.length>0;}
export function readManifest(raw:unknown):BankManifest{
 if(!raw||typeof raw!=='object')throw new Error('Invalid soundbank manifest');
 const m=raw as BankManifest;
 if(m.schema!==1||!['flac','opus'].includes(m.format)||!Array.isArray(m.banks)||!m.banks.length)throw new Error('Unsupported soundbank manifest');
 const ids=new Set<string>(),paths=new Set<string>();
 for(const b of m.banks){
  if(!b||typeof b.id!=='string'||!/^[a-z0-9-]+$/.test(b.id)||ids.has(b.id)||!['bass','drum'].includes(b.kind)||!['CC0-1.0','CC-BY-4.0'].includes(b.license)||![b.author,b.attribution,b.source].every(validText)||!Array.isArray(b.entries)||!b.entries.length)throw new Error('Invalid bank');
  ids.add(b.id);
  for(const e of b.entries){
   if(!e||typeof e.path!=='string'||!e.path.startsWith(b.id+'/')||!/^[-a-z0-9]+\/[-a-z0-9]+\.(flac|opus)$/.test(e.path)||!e.path.endsWith('.'+m.format)||paths.has(e.path)||!/^[a-f0-9]{64}$/.test(e.sha256)||!integer(e.bytes,1,32*1024*1024)||!Number.isFinite(e.duration)||e.duration<=0||e.duration>120||!integer(e.channels,1,2)||!integer(e.sampleRate,8000,192000)||!integer(e.minVelocity,1,127)||!integer(e.maxVelocity,e.minVelocity,127)||!integer(e.variant,0,127))throw new Error('Invalid sample metadata');
   if(b.kind==='bass'?!integer(e.rootMidi,0,127)||e.voice!==undefined:!voices.has(e.voice??'')||e.rootMidi!==undefined)throw new Error('Invalid sample identity');
   if(e.side!==undefined&&(e.voice!=='kick'||!['left','right'].includes(e.side)))throw new Error('Invalid kick side');
   paths.add(e.path);
  }
 }
 return m;
}
export function matchingSamples(bank:Bank,event:MusicalEvent){
 if(bank.kind!==event.kind)throw new Error('Wrong instrument soundbank');
 const matches=bank.entries.filter(e=>(event.kind==='bass'?e.rootMidi===event.midi:e.voice===event.voice)&&event.velocity>=e.minVelocity&&event.velocity<=e.maxVelocity);
 if(!matches.length)throw new Error('Missing recording for '+(event.kind==='bass'?event.midi:event.voice)+' / '+event.velocity);
 return matches;
}
export function neededSamples(bank:Bank,events:readonly MusicalEvent[]){
 const result=new Map<string,SampleEntry>();
 for(const event of events)for(const sample of matchingSamples(bank,event))result.set(sample.path,sample);
 return [...result.values()];
}
export function createSampleSelector(bank:Bank){
 const counters=new Map<string,number>();
 let kickSide=0;
 return (event:MusicalEvent)=>{
  let pool=matchingSamples(bank,event);
  if(event.kind==='drum'&&event.voice==='kick'&&pool.some(e=>e.side==='left')&&pool.some(e=>e.side==='right')){
   const side=kickSide++%2===0?'left':'right';pool=pool.filter(e=>e.side===side);
  }
  pool=[...pool].sort((a,b)=>a.variant-b.variant||a.path.localeCompare(b.path));
  const key=pool.map(e=>e.path).join('|'),index=counters.get(key)??0;counters.set(key,index+1);
  return pool[index%pool.length];
 };
}
