import {test,expect} from 'vitest';import {resultGuidance} from './result-guidance.js';
const stats={expected:718,hits:677,accuracy:58,bias:-12.4,rhythm:{coverage:91.6,timing:63.3,intervalRmsPct:13.1,phaseRmsPct:21.7}};
test('ambiguity is not a microphone calibration failure',()=>{expect(resultGuidance({stats,verified:false,calibrationValid:true})).toEqual({status:'resultAmbiguous',advice:'resultRepeatSame'});expect(resultGuidance({stats,verified:false,calibrationValid:false}).advice).toBe('checkBeforeAdvice');});
test('verified advice prioritizes complete pattern, then evenness, then signed placement',()=>{expect(resultGuidance({stats,verified:true}).advice).toBe('resultWorkEarly');expect(resultGuidance({stats:{...stats,rhythm:{...stats.rhythm,coverage:80}},verified:true}).advice).toBe('resultWorkCompleteness');expect(resultGuidance({stats:{...stats,rhythm:{...stats.rhythm,intervalRmsPct:25}},verified:true}).advice).toBe('resultWorkEvenness');});

test('reference disagreement is not reported as ambiguous pad matching',()=>{expect(resultGuidance({stats,verified:false,calibrationValid:true,measurementWarning:true}).status).toBe('resultMeasurementWarning');});
