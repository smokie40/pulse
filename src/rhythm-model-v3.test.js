import {test,expect} from 'vitest';
import {alignPerformance,assessPerformance,timingWeight,summarizeAligned,rhythmQuality,MODEL_VERSION} from './rhythm-model-v3.js';
import {loadHistory,currentModelHistory} from './storage.js';
const notes=Array.from({length:80},(_,i)=>({time:1+i*.15,interval:.15}));
const hits=notes.map(n=>n.time);
test('V3 F1 counts, fixed score bounds and physical offset',()=>{
 expect(assessPerformance(notes,hits).metrics.score).toBeCloseTo(100);
 expect(assessPerformance(notes,hits.slice(0,40)).metrics.score).toBeCloseTo(200/3);
 expect(assessPerformance(notes,hits.flatMap(t=>[t,t+.01])).metrics.score).toBeCloseTo(200/3);
 expect(assessPerformance(notes,[]).metrics.score).toBe(0);
 expect(assessPerformance(notes,hits.map(t=>t+.068),{offsetMs:68}).metrics.score).toBeCloseTo(100);
});
test('actual competing alignment differs from mere overlap',()=>{
 const n=[{time:1,interval:.1},{time:1.1,interval:.1}];
 expect(alignPerformance(n,[1.041]).candidateOverlap).toBe(1);
 expect(alignPerformance(n,[1.041]).ambiguousHits).toBe(0);
 expect(alignPerformance(n,[1.05]).ambiguousHits).toBe(1);
 expect(alignPerformance(n,[1,1.05]).ambiguousHits).toBe(0);
});
test('new score does not silently relax old advancement gate',()=>{
 const s=summarizeAligned(notes.map((n,i)=>({...n,matched:i%2?25:-25,matchedHit:i})),0);
 expect(s.rhythm.version).toBe(MODEL_VERSION);
 expect(s.accuracy).toBeGreaterThan(s.rhythm.policyScore);
 expect(rhythmQuality(s)).not.toBe('pass');
 expect(timingWeight(30,.107)).toBeGreaterThan(.60);
});
test('V2 archive survives migration and is excluded from new evidence',()=>{
 const s=summarizeAligned(notes.map((n,i)=>({...n,matched:0,matchedHit:i})),0);
 const v2='pulse-rhythm-v2.0-experimental',record={date:'2026-11-28',mode:'steady',bpm:100,seconds:12,stats:s,modelVersion:MODEL_VERSION,timingCalibrated:true,recognitionVerified:true};
 const old={...record,modelVersion:v2,stats:{...s,rhythm:{...s.rhythm,version:v2}}};
 const loaded=loadHistory([record,old]);expect(loaded.invalid).toBe(false);expect(loaded.history).toHaveLength(2);expect(currentModelHistory(loaded.history)).toHaveLength(1);
});
