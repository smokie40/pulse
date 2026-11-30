import {getExercise} from './catalog.js';
import {learningTask} from './curriculum.js';

// The first complete, opt-in learning block. The last two tasks deliberately
// use the identical bass material; only the drum part changes.
export const gallopBlock=Object.freeze([
 {id:'gallop',exercise:'gallop',mode:'steady',accompaniment:null,compare:null},
 {id:'gallop-pitches',exercise:'gallop-pitches',mode:'steady',accompaniment:null,compare:'gallop'},
 {id:'gallop-crossing',exercise:'gallop-crossing',mode:'steady',accompaniment:null,compare:'gallop-pitches'},
 {id:'gallop-riff-solo',exercise:'gallop-riff',mode:'steady',accompaniment:null,compare:'gallop-crossing'},
 {id:'gallop-riff',exercise:'gallop-riff',mode:'steady',accompaniment:'double-kick',compare:'gallop-riff-solo'}
].map(Object.freeze));
export function blockStages(strings){
 return gallopBlock.map(s=>({...s,bpm:getExercise(s.exercise,strings).bpm,seconds:learningTask(s.exercise).approachSeconds}));
}
export function gallopItems(strings,bpm,minutes){
 const count=minutes===10?2:1;
 return blockStages(strings).map(s=>({...s,bpm,seconds:s.seconds*count,approaches:Array(count).fill(s.seconds)}));
}
const causes={
 pattern:{label:['Не понимаю рисунок','Pattern unclear'],advice:['Прослушай образец и разучи рисунок без зачёта. Затем сыграй самостоятельно.','Listen to the guide and learn the pattern without credit, then play independently.']},
 speed:{label:['Не успеваю','Too fast'],advice:['Попробуй на 5 BPM медленнее. Не повышай темп ценой чистоты.','Try 5 BPM slower. Do not sacrifice clarity for speed.']},
 strings:{label:['Переходы / лишний звук','Crossings / string noise'],advice:['Отдельно отработай соседние струны и глушение, затем вернись к рисунку.','Isolate adjacent strings and muting, then return to the pattern.'],exercise:'adjacent-crossing'},
 pulse:{label:['Теряю пульс','Losing the beat'],advice:['Вернись к восьмым и шестнадцатым на одной ноте в удобном темпе.','Return to eighths and sixteenths on one note at a comfortable tempo.'],exercise:'eighths'},
 drums:{label:['Сбивают барабаны','Drums distract me'],advice:['Отработай этот же рифф без барабанов, затем вернись к сопровождению.','Practise the same riff without drums, then return to the accompaniment.'],exercise:'gallop-riff'},
 fatigue:{label:['Устаёт рука','Hand fatigue'],advice:['Прекрати подход и отдохни. Не продолжай при боли или напряжении.','Stop and rest. Do not continue through pain or tension.']}
};
export function difficultyOptions(item,lang){
 const i=lang==='ru'?0:1;
 return Object.entries(causes).filter(([id])=>id!=='drums'||!!item.accompaniment).map(([id,c])=>({id,label:c.label[i],advice:c.advice[i],exercise:c.exercise??null}));
}
export function difficultyAction(item,reason,lang){
 return difficultyOptions(item,lang).find(c=>c.id===reason)??null;
}
export function blockRetryTempo(bpm,reason){return Math.max(30,bpm-(reason==='speed'?5:0));}

// A clean rating belongs to a specific task, instrument and playing technique.
export function gallopProgress(strings,bank,history){
 const stages=blockStages(strings);
 const clean=stages.map(s=>history.find(r=>r.lessonBlock==='gallop'&&r.route==='metal'&&r.routeStage===s.id&&r.exercise===s.exercise&&r.mode===s.mode&&r.accompaniment===s.accompaniment&&r.strings===strings&&r.technique===bank&&r.completed===true&&r.rating==='clean'&&r.reference===false&&!r.paused&&!r.audioMuted&&r.initialBpm===r.bpm&&Number.isFinite(r.bpm)&&r.bpm>=30&&r.bpm<=300&&!r.points?.some(p=>p.bpm!==r.bpm)&&r.stageEvidence?.seconds>=s.seconds));
 return {passed:clean.filter(Boolean).length,total:stages.length,done:clean.map(Boolean)};
}
