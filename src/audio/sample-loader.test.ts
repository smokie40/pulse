import {describe,it,expect,vi,afterEach} from 'vitest';
import {sampleUrl,prepareBank} from './sample-loader';
import type {SampleEntry,Bank} from './soundbank';
import type {BassEvent} from '../music/score';

const sample:SampleEntry={path:'bass/note.flac',sha256:'a'.repeat(64),bytes:3,duration:1,channels:1,sampleRate:44100,minVelocity:1,maxVelocity:127,variant:0,rootMidi:28};
const base=new URL('https://example.test/pulse/soundbanks/prototype/');
const note:BassEvent={kind:'bass',tick:0,duration:96,string:0,fret:0,midi:28,velocity:70,accent:false,articulation:'normal'};
const bank:Bank={id:'bass',kind:'bass',license:'CC0-1.0',author:'A',attribution:'A',source:'test',entries:[sample]};
afterEach(()=>vi.unstubAllGlobals());
describe('sample cache integrity',()=>{
 it('uses distinct cache keys for content revisions',()=>{
  expect(sampleUrl(base,sample).searchParams.get('v')).toBe(sample.sha256);
  expect(sampleUrl(base,{...sample,sha256:'b'.repeat(64)}).href).not.toBe(sampleUrl(base,sample).href);
  expect(()=>sampleUrl(base,{...sample,path:'../../private.flac'})).toThrow();
 });
 it('refetches corrupt cached bytes once, then decodes only verified data',async()=>{
  const fetcher=vi.fn().mockResolvedValueOnce(new Response(new Uint8Array([0]))).mockResolvedValueOnce(new Response(new Uint8Array([1,2,3])));
  vi.stubGlobal('fetch',fetcher);
  vi.stubGlobal('crypto',{subtle:{digest:vi.fn().mockResolvedValue(new Uint8Array(32).fill(170).buffer)}});
  const decodeAudioData=vi.fn().mockResolvedValue({numberOfChannels:1,duration:1,length:44100});
  const ctx={sampleRate:44100,decodeAudioData} as unknown as BaseAudioContext;
  const result=await prepareBank(ctx,base,bank,[note]);
  expect(fetcher.mock.calls.map(c=>c[1].cache)).toEqual(['force-cache','reload']);
  expect(decodeAudioData).toHaveBeenCalledOnce();expect(result.decodedBytes).toBe(176400);
 });
 it('does not decode corrupted bytes',async()=>{
  const fetcher=vi.fn().mockImplementation(()=>Promise.resolve(new Response(new Uint8Array([0]))));
  vi.stubGlobal('fetch',fetcher);const decodeAudioData=vi.fn();
  await expect(prepareBank({sampleRate:44100,decodeAudioData} as unknown as BaseAudioContext,base,bank,[note])).rejects.toThrow('checksum mismatch');
  expect(fetcher).toHaveBeenCalledTimes(2);expect(decodeAudioData).not.toHaveBeenCalled();
 });
});
