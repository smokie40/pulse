import {describe,it,expect,vi} from 'vitest';
import {ChordPlayback} from './chord-playback.js';
import {amProgression} from './catalog.js';
function fake(){
 const oscillators=[],gains=[];
 const ctx={currentTime:0,createGain(){const gain={value:0,setValueAtTime:vi.fn(),linearRampToValueAtTime:vi.fn(),cancelScheduledValues:vi.fn(),setTargetAtTime:vi.fn()};const n={gain,connect:vi.fn(),disconnect:vi.fn()};gains.push(n);return n;},createOscillator(){const n={frequency:{value:0},connect:vi.fn(),disconnect:vi.fn(),start:vi.fn(),stop:vi.fn()};oscillators.push(n);return n;}};
 return {ctx,oscillators,gains,layer:new ChordPlayback(ctx,{},amProgression,.65)};
}
const step=(bar,time,interval=.5,silent=false)=>({bar,time,interval,silent});
describe('chord backing uses the existing transport',()=>{
 it('plays one triad per actual bar and wraps, including a changed tempo',()=>{
  const {layer,oscillators}=fake();layer.step(step(0,1),20);layer.step(step(0,1.5,.4),20);
  expect(oscillators).toHaveLength(3);
  layer.step(step(1,2.7,.4),20);expect(oscillators).toHaveLength(6);expect(oscillators.slice(0,3).every(o=>o.stop.mock.calls[0][0]===2.7)).toBe(true);
  layer.step(step(2,4),20);layer.step(step(3,5),20);layer.step(step(4,6),20);
  expect(oscillators.map(o=>Math.round(69+12*Math.log2(o.frequency.value/440)))).toEqual([57,60,64,57,60,65,55,60,64,55,59,62,57,60,64]);
 });
 it('silences during silent steps, clips at the end and disposes pending voices',()=>{
  const {ctx,layer,oscillators,gains}=fake();layer.step(step(0,1),10);layer.step(step(1,3,.5,true),10);
  expect(oscillators).toHaveLength(3);expect(oscillators.every(o=>o.stop.mock.calls[0][0]===3)).toBe(true);
  layer.step(step(2,4,.5),4.2);expect(oscillators.slice(3).every(o=>o.stop.mock.calls[0][0]===4.2)).toBe(true);
  layer.step(step(3,5),4.2);expect(oscillators).toHaveLength(6);
  layer.setVolume(.2);expect(gains[0].gain.setTargetAtTime).toHaveBeenCalledWith(.2,ctx.currentTime,.015);
  layer.dispose();expect(oscillators.every(o=>o.stop.mock.calls.length>=2)).toBe(true);expect(gains[0].disconnect).toHaveBeenCalled();
 });
});
