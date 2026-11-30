import {getExercise} from './catalog.js';
import {supportsMode,practiceTempo} from './pedagogy.js';
import {learningTask} from './curriculum.js';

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
// Versioned ordered blocks. The exercise graph supplies the approach and
// optional transfer; explicit ordering preserves the musical teaching intention.
const task=(id,exercise,mode='steady',accompaniment=null,compare=null)=>({id,exercise,mode,accompaniment,compare});
export const curriculumRoutes={
 rhythm:[task('pulse','quarters'),task('density','eighths'),task('triplet','triplets'),task('subdivision','sixteenths'),task('switch-division','eighths','burst'),task('offbeat-rhythm','offbeats'),task('rhythm-transfer','rhythm-transfer'),task('inner-pulse','eighths','ghost')],
 hands:[task('mute','open-muting'),task('adjacent','adjacent-crossing'),task('fretted','chromatic'),task('release','reverse'),task('crossing','crossing'),task('shift','positions'),task('phrase','minor-pentatonic')],
 groove:[task('release-note','staccato'),task('length','note-length'),task('syncopation','syncopation'),task('tie','tied-syncopation'),task('lock','syncopation','steady','lock'),task('kick-complement','kick-complement','steady','groove'),task('independent','groove-qa','steady','groove')],
 metal:[task('even','sixteenths'),task('burst-speed','bursts'),task('gallop','gallop'),task('reverse','reverse-gallop','steady',null,'gallop'),task('gallop-pitches','gallop-pitches','steady',null,'gallop'),task('gallop-crossing','gallop-crossing'),task('gallop-riff','gallop-riff','steady','double-kick'),task('riff','pedal-riff','steady','double-kick')]
};
const lowRoutes={hands:[task('low-mute','low-b-muting'),task('low-cross','low-b-crossing'),task('low-position','low-b-position'),task('five-fretted','five-chromatic')],metal:[task('low-even','low-b-sixteenths'),task('low-gallop','low-b-gallop'),task('low-riff','low-b-riff','steady','double-kick')]};
export function routeStages(id,strings,version=4){
 const list=version>=4?curriculumRoutes[id]&&[...curriculumRoutes[id],...(strings===5?lowRoutes[id]??[]:[])]:routes[id];if(!list)throw new RangeError('Unknown practice route');
 return list.map(s=>{
  const exercise=version<4&&strings===5&&id==='metal'?({'sixteenths':'low-b-sixteenths','gallop':'low-b-gallop','pedal-riff':'low-b-riff'}[s.exercise]??s.exercise):s.exercise;
  const e=getExercise(exercise,strings);
  if(e.id!==exercise||!supportsMode(e,s.mode))throw new Error('Invalid route stage');
  return {...s,exercise,bpm:e.bpm,...(version>=4?{seconds:learningTask(exercise).approachSeconds}:{} )};
 });
}
function matches(record,s,id,strings){
 const old=record.lessonVersion>=4?null:routeStages(id,strings,3).find(t=>t.id===s.id&&t.exercise===s.exercise&&t.mode===s.mode&&t.accompaniment===s.accompaniment),required=old?.seconds??s.seconds;
 return record.route===id&&record.routeStage===s.id&&record.strings===strings&&record.exercise===s.exercise&&record.mode===s.mode&&record.accompaniment===s.accompaniment&&record.reference===false&&record.completed===true&&(record.lessonVersion>=3?record.stageEvidence?.seconds>=required&&Number.isInteger(record.stageEvidence.bpm)&&record.stageEvidence.bpm>=30&&record.stageEvidence.bpm<=300:record.seconds>=required)&&record.initialBpm===record.bpm&&record.bpm>=30&&!record.points?.some(p=>p.bpm!==record.bpm)&&!record.paused&&!record.audioMuted;
}
export function routeProgress(id,strings,history,{version=4,bank=null}={}){
 const stages=routeStages(id,strings,version),relevant=history.filter(r=>!bank||r.technique===bank);
 const recent=stages.map(s=>relevant.find(r=>matches(r,s,id,strings)&&r.rating));
 // Do not erase past successful evidence after a difficult revisit.
 const clean=version>=4?stages.map((s,i)=>relevant.find(r=>r.rating==='clean'&&matches(r,s,id,strings))):recent.map(r=>r?.rating==='clean'?r:null);
 const done=clean.map(Boolean),passed=done.filter(Boolean).length;
 const index=done.includes(false)?done.indexOf(false):stages.length-1,s=stages[index],record=recent[index];
 const bpm=version>=4&&bank?practiceTempo(getExercise(s.exercise,strings),s.mode,strings,bank,s.accompaniment,relevant):record?.rating==='hard'?Math.max(30,record.bpm-5):record?.stageEvidence?.bpm??record?.bpm??s.bpm;
 const achievedBpm=clean.map(r=>r?(r.stageEvidence?.bpm??r.bpm):null);
 const achievedRange=clean.map(r=>r?(r.stageEvidence?.tempos?.length?[Math.min(...r.stageEvidence.tempos),Math.max(...r.stageEvidence.tempos)]:[r.stageEvidence?.bpm??r.bpm,r.stageEvidence?.bpm??r.bpm]):null);
 return {id,stages,index,passed,done,achievedBpm,achievedRange,complete:passed===stages.length,next:s,bpm};
}
