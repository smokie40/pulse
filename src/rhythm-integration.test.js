import {test,expect} from 'vitest';
import {evaluateRange} from './rhythm-engine';
import {rhythmQuality,MODEL_VERSION} from './rhythm-model-v3.js';
import {assess} from './coach';
import {summarize,defaults} from './training';
import {quality,measuredWindows} from './progression';
import {diagnosticQuality} from './diagnostic.js';
import {skillEvidence,assessSkill} from './skills';
import {loadHistory,currentModelHistory,planningHistory} from './storage.js';
const notes=(count=80,interval=.3)=>Array.from({length:count},(_,i)=>({time:1+i*interval,interval,bar:Math.floor(i/16),step:i%16,global:i,bpm:60/interval/4,sub:4,silent:false,accent:false}));
test('full session alignment uses measured offset, preserves all counts and is shared by reports',()=>{
 const n=notes(),events=n.map(x=>x.time+.077);events.splice(5,1);events.splice(11,0,events[10]+.01);
 const a=evaluateRange(n,events,77,1,25,true);expect(a.stats).toMatchObject({expected:80,hits:79,missed:1,extra:1,bias:0});expect(summarize(n,a.extraTimes.length,25)).toEqual(a.stats);
 expect(a.stats.rhythm.version).toBe(MODEL_VERSION);
});
test('live range never mutates authoritative notes, final excludes future notes',()=>{
 const n=notes(),e=n.map(x=>x.time+.077);const live=evaluateRange(n,e,77,1,4);
 expect(live.stats.expected).toBe(10);expect(live.stats.accuracy).toBe(100);expect(n.every(x=>x.matched===undefined)).toBe(true);
 const final=evaluateRange(n,e,77,1,4,true);expect(final.stats.expected).toBe(10);expect(n.slice(10).every(x=>x.matched===undefined)).toBe(true);
});
test('quality uses relative phase and interval error, not legacy threshold alone',()=>{
 const n=notes(),e=n.map((x,i)=>x.time+(i%2?25:-25)/1000);
 const r=evaluateRange(n,e,0,1,25,true);expect(r.stats.accuracy).toBeCloseTo(80.1,1);expect(r.stats.rhythm.intervalRmseMs).toBe(50);expect(quality(r.stats)).toBe('repeat');
 const perfect=evaluateRange(n,n.map(x=>x.time),0,1,25,true);expect(rhythmQuality(perfect.stats)).toBe('pass');expect(assess(50,n,0,5,100).next).toBe(55);
 const fast=notes(80,.075);const uneven=evaluateRange(fast,fast.map((x,i)=>x.time+(i%2?20:-20)/1000),0,1,7,true);expect(quality(uneven.stats)).toBe('reduce');
});
test('diagnosis, skill evidence and storage consume the same V2 aggregates',()=>{
 const n=notes(),r=evaluateRange(n,n.map(x=>x.time),0,1,25,true);
 const record={date:'2026-11-28',mode:'steady',bpm:50,seconds:24,stats:r.stats,modelVersion:MODEL_VERSION,timingCalibrated:true,recognitionVerified:true,completed:true,skillId:'timing',skillLevel:1,skillEvidence:skillEvidence(n,[],25,defaults,[])};
 expect(diagnosticQuality(record,'verify')).toBe('pass');expect(assessSkill(record)).toBe('pass');
 const old={...record,modelVersion:undefined,stats:{...record.stats,rhythm:undefined}};
 const loaded=loadHistory([record,old]);expect(loaded.invalid).toBe(false);expect(currentModelHistory(loaded.history)).toHaveLength(1);expect(planningHistory(loaded.history).find(x=>!x.modelVersion).stats).toBeNull();
 expect(currentModelHistory(loaded.history)[0].stats.rhythm).toEqual(r.stats.rhythm);
});
