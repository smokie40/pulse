import {getExercise} from './catalog.js';
import {supportsMode} from './pedagogy.js';

const stage=(id,exercise,mode,seconds,accompaniment=null)=>({id,exercise,mode,seconds,accompaniment});
// Different dimensions of difficulty, rather than a fixed BPM increase.
export const routes={
 rhythm:[
  stage('pulse','quarters','steady',30),
  stage('density','eighths','steady',45),
  stage('subdivision','sixteenths','steady',60),
  stage('inner-pulse','eighths','ghost',60)
 ],
 hands:[
  stage('mute','open-muting','steady',45),
  stage('fretted','chromatic','steady',60),
  stage('crossing','crossing','steady',60),
  stage('phrase','minor-pentatonic','steady',60)
 ],
 groove:[
  stage('length','note-length','steady',45),
  stage('offbeat','offbeats','steady',45,'groove'),
  stage('lock','syncopation','steady',60,'lock'),
  stage('independent','groove-qa','steady',60,'groove')
 ],
 metal:[
  stage('even','sixteenths','steady',45),
  stage('gallop','gallop','steady',60),
  stage('reverse','reverse-gallop','steady',60),
  stage('riff','pedal-riff','steady',60,'double-kick')
 ]
};
export function routeStages(id,strings){
 const list=routes[id];if(!list)throw new RangeError('Unknown practice route');
 return list.map(s=>{
  const exercise=strings===5&&id==='metal'?({'sixteenths':'low-b-sixteenths','gallop':'low-b-gallop','pedal-riff':'low-b-riff'}[s.exercise]??s.exercise):s.exercise;
  const e=getExercise(exercise,strings);
  if(e.id!==exercise||!supportsMode(e,s.mode))throw new Error('Invalid route stage');
  return {...s,exercise,bpm:e.bpm};
 });
}
function matches(record,s,id,strings){
 return record.route===id&&record.routeStage===s.id&&record.strings===strings&&record.exercise===s.exercise&&record.mode===s.mode&&record.accompaniment===s.accompaniment&&record.reference===false&&record.completed===true&&(record.lessonVersion>=3?record.stageEvidence?.seconds>=s.seconds&&Number.isInteger(record.stageEvidence.bpm)&&record.stageEvidence.bpm>=30&&record.stageEvidence.bpm<=300:record.seconds>=s.seconds)&&record.initialBpm===record.bpm&&record.bpm>=30&&!record.points?.some(p=>p.bpm!==record.bpm)&&!record.paused&&!record.audioMuted;
}
export function routeProgress(id,strings,history){
 const stages=routeStages(id,strings);
 const recent=stages.map(s=>history.find(r=>matches(r,s,id,strings)&&r.rating));
 const done=recent.map(r=>r?.rating==='clean'),passed=done.filter(Boolean).length;
 const index=done.includes(false)?done.indexOf(false):stages.length-1,s=stages[index],r=recent[index];
 const bpm=r?.rating==='hard'?Math.max(30,r.bpm-5):r?.stageEvidence?.bpm??r?.bpm??s.bpm;
 return {id,stages,index,passed,done,achievedBpm:recent.map((record,i)=>done[i]?(record.stageEvidence?.bpm??record.bpm):null),complete:passed===stages.length,next:s,bpm};
}
