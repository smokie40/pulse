import {test,expect} from 'vitest';
import {assessPerformance,alignPerformance,timingWeight,timingScale} from './rhythm-model-v2.js';
const notes=(bpm=50,n=80,sub=4)=>Array.from({length:n},(_,i)=>({time:1+i*60/bpm/sub,interval:60/bpm/sub,silent:false}));
const hits=(ns,fn)=>ns.map((n,i)=>n.time+fn(i)/1000);
const m=(ns,es,measurement={})=>assessPerformance(ns,es,measurement).metrics;
test('perfect play, silence, missing and extra hits have bounded distinct scores',()=>{
 const n=notes(),e=hits(n,()=>0);
 expect(m(n,e).score).toBeCloseTo(100);
 expect(m(n,[])).toMatchObject({score:0,matched:0,missed:80,timing:null});
 expect(m(n,e.filter((_,i)=>i%2===0)).score).toBeCloseTo(50);
 const duplicate=e.flatMap(t=>[t,t+.015]);
 expect(m(n,duplicate)).toMatchObject({matched:80,extra:80,missed:0});expect(m(n,duplicate).score).toBeCloseTo(50);
});
test('timing decreases continuously, not at 30 ms cliff, and respects event density',()=>{
 expect(timingWeight(30.1,.3)).toBeLessThan(timingWeight(29.9,.3));expect(timingWeight(29.9,.3)-timingWeight(30.1,.3)).toBeLessThan(.01);
 expect(timingWeight(30,.3)).toBeGreaterThan(timingWeight(30,60/140/4));
 expect(timingWeight(-30,.3)).toBe(timingWeight(30,.3));
 expect(timingScale(.025)).toBeLessThanOrEqual(10);
});
test('constant bias and alternation are distinct; offset only from measurement',()=>{
 const n=notes(),a=m(n,hits(n,()=>35)),b=m(n,hits(n,i=>i%2?25:-25));
 expect(a.biasMs).toBeCloseTo(35);expect(a.centeredSdMs).toBeCloseTo(0);expect(a.intervalRmseMs).toBeCloseTo(0);
 expect(b.biasMs).toBeCloseTo(0);expect(b.centeredSdMs).toBeCloseTo(25);expect(b.intervalRmseMs).toBeCloseTo(50);
 expect(m(n,hits(n,()=>77),{offsetMs:77}).score).toBeCloseTo(100);
});
test('sequence assignment is one-to-one and preserves order, including a change of subdivision',()=>{
 const n=[{time:1,interval:.3},{time:1.3,interval:.08},{time:1.38,interval:.08}];
 const a=alignPerformance(n,[1.165,1.31,1.39]);expect(a.pairs.map(p=>[p.note,p.hit])).toEqual([[0,0],[1,1],[2,2]]);
 expect(a.ambiguousHits).toBeGreaterThan(0);
});
test('uncertainty is disclosed and never used to inflate nominal score',()=>{
 const n=notes(),e=hits(n,()=>20),a=assessPerformance(n,e),b=assessPerformance(n,e,{uncertaintyMs:5,recognitionVerified:true,timingVerified:true});
 expect(b.metrics.score).toBe(a.metrics.score);expect(b.conditionalScoreRange[0]).toBeLessThan(b.metrics.score);expect(b.conditionalScoreRange[1]).toBeGreaterThan(b.metrics.score);
 expect(a.measurement.status).toBe('provisional');expect(b.measurement.status).toBe('eligible-for-validation');
 expect(assessPerformance(n,e,{uncertaintyMs:50,recognitionVerified:true,timingVerified:true}).measurement.status).toBe('provisional');
});
test('drift and incomplete samples remain visible',()=>{const n=notes(),a=m(n,hits(n,i=>i*.7));expect(a.phaseDriftMsPerSecond).toBeCloseTo(.7/.3);expect(assessPerformance(n.slice(0,10),hits(n.slice(0,10),()=>0),{recognitionVerified:true,timingVerified:true,uncertaintyMs:2}).measurement.status).toBe('provisional');});
test('invalid inputs fail explicitly',()=>{expect(()=>alignPerformance(notes(),[2,1])).toThrow();expect(()=>assessPerformance(notes(),[],{uncertaintyMs:-1})).toThrow();});
