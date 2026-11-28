import {readManifest,neededSamples,type Bank,type SampleEntry} from './soundbank';
import type {MusicalEvent} from '../music/score';

export type LoadedBank={bank:Bank;buffers:ReadonlyMap<string,AudioBuffer>;decodedBytes:number};
export const DEFAULT_MEMORY_LIMIT=64*1024*1024;
const hex=(buffer:ArrayBuffer)=>Array.from(new Uint8Array(buffer),v=>v.toString(16).padStart(2,'0')).join('');
export async function loadManifest(url:URL,signal?:AbortSignal){
 const response=await fetch(url,{signal,cache:'no-cache'});
 if(!response.ok)throw new Error('Soundbank manifest unavailable: '+response.status);
 return readManifest(await response.json());
}
async function loadSample(ctx:BaseAudioContext,base:URL,entry:SampleEntry,signal?:AbortSignal){
 signal?.throwIfAborted();
 const url=new URL(entry.path,base);
 if(url.origin!==base.origin||!url.pathname.startsWith(base.pathname))throw new Error('Invalid sample URL');
 const response=await fetch(url,{signal,cache:'force-cache'});
 if(!response.ok)throw new Error('Recording unavailable: '+entry.path);
 const bytes=await response.arrayBuffer();
 if(bytes.byteLength!==entry.bytes||hex(await crypto.subtle.digest('SHA-256',bytes))!==entry.sha256)throw new Error('Recording checksum mismatch: '+entry.path);
 signal?.throwIfAborted();
 const buffer=await ctx.decodeAudioData(bytes);
 signal?.throwIfAborted();
 if(buffer.numberOfChannels!==entry.channels||Math.abs(buffer.duration-entry.duration)>.08)throw new Error('Unexpected decoded recording: '+entry.path);
 return buffer;
}
export async function prepareBank(ctx:BaseAudioContext,base:URL,bank:Bank,events:readonly MusicalEvent[],options:{signal?:AbortSignal;maxBytes?:number;onProgress?:(done:number,total:number)=>void}={}):Promise<LoadedBank>{
 if(!base.pathname.endsWith('/'))throw new Error('Soundbank base must be a directory');
 const entries=neededSamples(bank,events),limit=options.maxBytes??DEFAULT_MEMORY_LIMIT;
 const estimate=entries.reduce((n,e)=>n+Math.ceil(e.duration*ctx.sampleRate)*e.channels*4,0);
 if(estimate>limit)throw new Error('Soundbank exceeds decoded memory limit');
 const buffers=new Map<string,AudioBuffer>();let bytes=0;
 options.onProgress?.(0,entries.length);
 // Sequential decode bounds transient memory and simplifies cancellation.
 for(const entry of entries){
  const buffer=await loadSample(ctx,base,entry,options.signal);
  bytes+=buffer.length*buffer.numberOfChannels*4;
  if(bytes>limit)throw new Error('Soundbank exceeds decoded memory limit');
  buffers.set(entry.path,buffer);options.onProgress?.(buffers.size,entries.length);
 }
 return {bank,buffers,decodedBytes:bytes};
}
