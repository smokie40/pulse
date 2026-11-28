import {readFileSync,writeFileSync} from 'node:fs';
import {runRhythm} from './rhythm-bench.mjs';
import {runDetector} from './detector-bench.mjs';
import {compareDetectors} from './detector-stress.mjs';
const report={base:'3800fcfd6e1284bebd75a175dc04afddc7deee12',syntheticRhythm:runRhythm(),syntheticDetector:runDetector(readFileSync(new URL('../public/hit-detector.js',import.meta.url),'utf8'))};
report.realClickStress=compareDetectors(readFileSync(new URL('../public/hit-detector.js',import.meta.url),'utf8'),readFileSync(new URL('../src/click-samples.ts',import.meta.url),'utf8'));
console.log(JSON.stringify(report,null,2));
