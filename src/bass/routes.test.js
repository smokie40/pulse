import {describe,it,expect} from 'vitest';
import {routes,routeStages,routeProgress} from './routes.js';
import {getExercise} from './catalog.js';
const record=(s,overrides={})=>({route:'rhythm',routeStage:s.id,strings:4,exercise:s.exercise,mode:s.mode,accompaniment:s.accompaniment,reference:false,completed:true,seconds:s.seconds,initialBpm:s.bpm,bpm:s.bpm,rating:'clean',points:[{time:0,bpm:s.bpm}],...overrides});
describe('bass guided routes',()=>{
 it('contains four distinct valid stages per route and string count',()=>{
  for(const strings of [4,5])for(const id of Object.keys(routes)){
   const stages=routeStages(id,strings);expect(stages).toHaveLength(4);
   expect(new Set(stages.map(s=>s.id)).size).toBe(4);
   for(const s of stages)expect(getExercise(s.exercise,strings).id).toBe(s.exercise);
  }
 });
 it('requires a completed matching self-assessment, not a free practice or masked performance',()=>{
  const [s]=routeStages('rhythm',4);
  for(const overrides of [{route:null},{strings:5},{completed:false},{seconds:10},{reference:true},{paused:true},{bpm:s.bpm+1},{accompaniment:'lock'},{rating:'okay'}]){
   expect(routeProgress('rhythm',4,[record(s,overrides)]).index).toBe(0);
  }
  expect(routeProgress('rhythm',4,[record(s)]).index).toBe(1);
  expect(routeProgress('rhythm',4,[record(s,{rating:'hard'}),record(s)]).bpm).toBe(s.bpm-5);
 });
 it('advances through actual different material and ends without declaring mastery',()=>{
  const stages=routeStages('rhythm',4);
  const history=stages.map(s=>record(s));
  expect(routeProgress('rhythm',4,history.slice(0,3)).next.mode).toBe('ghost');
  expect(routeProgress('rhythm',4,history).complete).toBe(true);
  expect(routeProgress('metal',5,[]).next.exercise).toBe('low-b-sixteenths');
 });
});