import {describe,it,expect} from 'vitest';
import {routes,routeStages,routeProgress} from './routes.js';
import {getExercise} from './catalog.js';
const record=(s,overrides={})=>({route:'rhythm',routeStage:s.id,strings:4,exercise:s.exercise,mode:s.mode,accompaniment:s.accompaniment,reference:false,completed:true,seconds:s.seconds,initialBpm:s.bpm,bpm:s.bpm,rating:null,technique:'bass-pick',...overrides});
describe('bass guided routes',()=>{
 it('keeps all legacy and current routes valid',()=>{
  for(const strings of [4,5])for(const id of Object.keys(routes)){
   expect(routeStages(id,strings,3)).toHaveLength(4);
   const stages=routeStages(id,strings);expect(new Set(stages.map(s=>s.id)).size).toBe(stages.length);
   for(const s of stages)expect(getExercise(s.exercise,strings).id).toBe(s.exercise);
  }
 });
 it('marks completed practice, not grades or proof of proficiency',()=>{
  const [s]=routeStages('rhythm',4);
  for(const overrides of [{strings:5},{kind:'free'},{completed:false},{seconds:0},{accompaniment:'lock'},{exercise:'eighths'}])expect(routeProgress('rhythm',4,[record(s,overrides)]).passed).toBe(0);
  for(const rating of [null,'clean','okay','hard'])expect(routeProgress('rhythm',4,[record(s,{rating,reference:true,paused:true})]).passed).toBe(1);
  expect(routeProgress('rhythm',4,[record(s,{route:null})]).index).toBe(1);
 });
 it('suggests the next unpractised exercise without locking access',()=>{
  const stages=routeStages('rhythm',4),history=stages.map(s=>record(s));
  expect(routeProgress('rhythm',4,history.slice(0,-1)).next.mode).toBe('ghost');
  expect(routeProgress('rhythm',4,history).complete).toBe(true);
  expect(routeProgress('metal',5,[]).next.exercise).toBe('sixteenths');
 });
 it('keeps separate instrument and playing-technique history, and actual tempo',()=>{
  const [s]=routeStages('rhythm',4),r=record(s,{initialBpm:65,bpm:70,rating:'hard'});
  expect(routeProgress('rhythm',4,[r],{bank:'bass-finger'}).passed).toBe(0);
  const p=routeProgress('rhythm',4,[r],{bank:'bass-pick'});expect(p.passed).toBe(1);expect(p.achievedRange[0]).toEqual([65,70]);
  expect(routeProgress('rhythm',4,[{...r,completed:false}],{bank:'bass-pick'}).bpm).toBe(70);
 });
});
