// Presentation only; does not change scoring or advancement gates.
export function resultGuidance(session){
 const s=session.stats;
 if(!s)return {status:'noAnalysis',advice:null};
 if(session.paused)return {status:'pausedResult',advice:'resultRepeatContinuous'};
 if(session.volumeChanged)return {status:'volumeChangedResult',advice:'resultCheckAudio'};
 if(!session.verified&&session.calibrationValid!==true)return {status:'uncheckedTiming',advice:'checkBeforeAdvice'};
 if(session.measurementWarning)return {status:'resultMeasurementWarning',advice:'resultRepeatSame'};
 if(!session.verified)return {status:'resultAmbiguous',advice:'resultRepeatSame'};
 if(s.expected<12||s.hits<s.expected*.5)return {status:'verifiedTiming',advice:'collecting'};
 const r=s.rhythm;
 if(!r)return {status:'verifiedTiming',advice:null};
 if(r.coverage<85)return {status:'verifiedTiming',advice:'resultWorkCompleteness'};
 if(r.intervalRmsPct!==null&&r.intervalRmsPct>20)return {status:'verifiedTiming',advice:'resultWorkEvenness'};
 if(s.bias!==null&&Math.abs(s.bias)>=10&&r.timing<90)return {status:'verifiedTiming',advice:s.bias<0?'resultWorkEarly':'resultWorkLate'};
 if(s.accuracy<75||r.phaseRmsPct>30)return {status:'verifiedTiming',advice:'resultWorkSlow'};
 return {status:'verifiedTiming',advice:'resultRepeatSame'};
}
