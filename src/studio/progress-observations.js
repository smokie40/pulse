import {MODEL_VERSION} from '../rhythm-model-v3.js';
// Observations are not control evidence and never feed progression.
export function practiceObservations(records,rudiment,sub){
 const eligible=records.filter(s=>s.rudiment===rudiment&&s.sub===sub&&s.modelVersion===MODEL_VERSION&&s.stats?.rhythm?.version===MODEL_VERSION&&s.seconds>=20&&s.stats.expected>=40&&s.stats.hits>=s.stats.expected*.5).sort((a,b)=>Date.parse(b.date)-Date.parse(a.date));
 const groups=new Map();
 for(const s of eligible){
  if(s.mode!=='steady'||s.manualTempoChanged||(s.last??s.bpm)!==s.bpm||s.paused||s.volumeChanged||!Number.isInteger(s.beats)||typeof s.clickSub!=='boolean')continue;
  const verified=s.recognitionVerified===true&&s.timingCalibrated===true;
  const key=JSON.stringify([s.bpm,s.beats,s.clickSub,verified]);
  if(!groups.has(key))groups.set(key,{key,bpm:s.bpm,beats:s.beats,clickSub:s.clickSub,verified,records:[]});
  groups.get(key).records.push(s);
 }
 return {latest:eligible[0]??null,count:eligible.length,tempos:[...groups.values()].map(g=>({...g,latest:g.records[0],first:g.records.at(-1),count:g.records.length})).sort((a,b)=>a.bpm-b.bpm||Number(b.verified)-Number(a.verified))};
}
