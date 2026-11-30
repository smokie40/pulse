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
// Practice history is factual: a completed session in the same musical
// conditions is counted, without turning a self-rating into a certificate.
function matches(record,s,id,strings){
 return record.kind!=='free'&&record.strings===strings&&record.exercise===s.exercise&&(record.mode??'steady')===s.mode&&(record.accompaniment??null)===s.accompaniment&&record.completed===true&&record.seconds>0&&Number.isFinite(record.bpm)&&record.bpm>=30&&record.bpm<=300;
}
export function routeProgress(id,strings,history,{version=4,bank=null}={}){
 const stages=routeStages(id,strings,version),relevant=history.filter(r=>!bank||r.technique===bank);
 const recent=stages.map(s=>relevant.find(r=>matches(r,s,id,strings)));
 const done=recent.map(Boolean),passed=done.filter(Boolean).length;
 const index=done.includes(false)?done.indexOf(false):stages.length-1,s=stages[index];
 const bpm=practiceTempo(getExercise(s.exercise,strings),s.mode,strings,bank,s.accompaniment,relevant);
 const achievedBpm=recent.map(r=>r?.bpm??null);
 const achievedRange=recent.map(r=>r?[Math.min(r.initialBpm??r.bpm,r.bpm),Math.max(r.initialBpm??r.bpm,r.bpm)]:null);

 return {id,stages,index,passed,done,achievedBpm,achievedRange,complete:passed===stages.length,next:s,bpm};
}
