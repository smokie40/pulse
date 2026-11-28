import {describe,it,expect,vi} from 'vitest';
import {ScorePlayback} from './score-playback';
import {bassMaterial} from '../bass/material.js';
import {compileDrumGrid} from '../music/score';
import {COMMON_TIME} from '../music/timing';
import {getExercise} from '../bass/catalog.js';
const player=()=>({context:{currentTime:0},attack:vi.fn(),releaseBass:vi.fn(),silenceAt:vi.fn(),stop:vi.fn()});
function tick(bar,step,sub=4,time=1+step*.1,interval=.1,silent=false){return {bar,step,sub,time,interval,silent,bpm:150,global:bar*16+step,accent:false};}
describe('score playback uses actual transport boundaries',()=>{
 it('schedules independent eighth-note attacks inside a quarter-note transport interval',()=>{
  const p=player(),part=compileDrumGrid(COMMON_TIME,2,1,[{slot:0,voice:'closed-hat',velocity:80},{slot:1,voice:'closed-hat',velocity:60}]);
  const layer=new ScorePlayback(p,()=>part);layer.step(tick(0,0,1,1,.5),10);
  expect(p.attack.mock.calls.map(c=>c[1])).toEqual([1,1.25]);
 });
 it('does not schedule interior attacks beyond the end of the session',()=>{
  const p=player(),part=compileDrumGrid(COMMON_TIME,2,1,[{slot:0,voice:'closed-hat',velocity:80},{slot:1,voice:'closed-hat',velocity:60}]);
  const layer=new ScorePlayback(p,()=>part);layer.step(tick(0,0,1,1,.5),1.2);
  expect(p.attack).toHaveBeenCalledTimes(1);expect(p.silenceAt).toHaveBeenCalledWith(1.2);
 });
 it('keeps gallop long note until the real next attack even if BPM changes',()=>{
  const p=player(),layer=new ScorePlayback(p,()=>bassMaterial(getExercise('gallop'),4).part);
  layer.step(tick(0,0,4,1,.15),10);
  layer.step(tick(0,1,4,1.15,.1),10);
  expect(p.attack).toHaveBeenCalledTimes(1);expect(p.releaseBass).not.toHaveBeenCalled();
  layer.step(tick(0,2,4,1.25,.1),10);
  expect(p.releaseBass).toHaveBeenCalledWith(1.25);
  expect(p.attack.mock.calls.map(c=>c[1])).toEqual([1,1.25]);
 });
 it('releases during a rest without reattack and silences ghost bars',()=>{
  const p=player(),layer=new ScorePlayback(p,()=>bassMaterial(getExercise('note-length'),4).part);
  for(let i=0;i<11;i++)layer.step(tick(0,i),10);
  expect(p.attack).toHaveBeenCalledTimes(3);
  expect(p.releaseBass).toHaveBeenLastCalledWith(2);
  layer.step(tick(1,0,4,3,.1,true),10);
  expect(p.silenceAt).toHaveBeenCalledWith(3);
  layer.stop();expect(p.stop).toHaveBeenCalledTimes(1);
 });
 it('clips sound at the exercise end and does not replay late events',()=>{
  const p=player(),layer=new ScorePlayback(p,()=>bassMaterial(getExercise('sixteenths'),4).part);
  layer.step(tick(0,0,4,1,.2),1.1);
  expect(p.silenceAt).toHaveBeenCalledWith(1.1);
  p.context.currentTime=2;layer.step(tick(0,1,4,1.2,.1),10);
  expect(p.attack).toHaveBeenCalledTimes(1);expect(p.silenceAt).toHaveBeenLastCalledWith(2);
 });
});