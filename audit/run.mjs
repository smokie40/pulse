import {readFileSync} from 'node:fs';
import {timingWeight} from '../src/rhythm-model-v2.js';
import {weight} from './rhythm-v3-candidate.mjs';
import {runRhythm} from './rhythm-bench.mjs';
import {runDetector} from './detector-bench.mjs';
import {compareDetectors} from './detector-stress.mjs';
const report={base:'3800fcfd6e1284bebd75a175dc04afddc7deee12',syntheticRhythm:runRhythm(),syntheticDetector:runDetector(readFileSync(new URL('../public/hit-detector.js',import.meta.url),'utf8'))};
report.realClickStress=compareDetectors(readFileSync(new URL('../public/hit-detector.js',import.meta.url),'utf8'),readFileSync(new URL('../src/click-samples.ts',import.meta.url),'utf8'));
report.holdoutRhythm=runRhythm(826193);
report.scoreExamples=[];
for(const bpm of [50,100,140,200,240])for(const e of [0,5,10,20,30,40,50]){const d=60000/bpm/4;report.scoreExamples.push({bpm,errorMs:e,v2:+(100*timingWeight(e,d/1000)).toFixed(1),v3:+(100*weight(e,d)).toFixed(1)});}
console.log(JSON.stringify(report,null,2));
