// Both roles read the very same bass and drum event generators.
// These are existing bass pieces, not separately transcribed drum exercises.
import {styleMaterial} from './rhythm-section-material.js';
import {getExercise} from '../bass/catalog.js';
import {bassMaterial} from '../bass/material.js';
import {drumPartFor} from '../bass/practice-sound.js';
import {barTicks} from './timing';

export const ensembleTasks=Object.freeze([
 {id:'syncopated-lock',exercise:'syncopation',backing:'lock',ru:'Синкопы · бочка и бас',en:'Syncopation · kick and bass',cue:['Совмещай бочку с каждой атакой баса; малый на 2 и 4, хай-хэт восьмыми.','Match every bass attack with the kick; snare on 2 and 4, eighth-note hats.']},
 {id:'half-time-pocket',exercise:'half-time-pocket',backing:'half-time',ru:'Half-time · независимость',en:'Half-time · independence',cue:['Сохраняй один рисунок бочки в обоих тактах. Во втором бас добавляет две атаки; не повторяй их. Малый на третьей доле.','Keep the same kick pattern in both bars. In bar two the bass adds two attacks; do not copy them. Snare on beat three.']},
 {id:'gallop-riff',exercise:'gallop-riff',backing:'double-kick',ru:'Галоп · двойная педаль',en:'Gallop · double kick',cue:['Играй ровные шестнадцатые ногами, включая паузы баса; малый на 2 и 4, хай-хэт восьмыми.','Play even sixteenths with alternating feet, including bass rests; snare on 2 and 4, eighth-note hats.']},
 ...styleMaterial.map(e=>({id:e.id,exercise:e.id,backing:e.backing,ru:e.ru,en:e.en,cue:e.drumCue}))
].map(Object.freeze));
export function ensembleTask(id){return ensembleTasks.find(t=>t.id===id)??null;}
export function ensembleScore(id,strings=4){
 const task=ensembleTask(id);if(!task)throw new RangeError('Unknown ensemble task');
 const exercise=getExercise(task.exercise,strings),bass=bassMaterial(exercise,strings).part,drums=drumPartFor(exercise,strings,'steady',0,exercise.sub,task.backing);
 return {task,exercise,bass,drums,sub:4};
}
// Compact kit grid, not invented notation: marks come directly from event ticks.
// All four rows share a 16th-note grid. The bass row is an orientation cue only.
export function ensembleGrid(id,lang,bar=null,step=-1){
 const {task,bass,drums}=ensembleScore(id),length=barTicks(bass.meter),slot=length/16;
 const bars=bar===null?Array.from({length:bass.bars},(_,i)=>i):[bar%bass.bars];
 return '<div class="ensemble-score" role="group" aria-label="'+(lang==='ru'?'Рисунок ритм-секции':'Rhythm section pattern')+'">'+bars.map(b=>{
  const rows=[['HH','closed-hat'],['SD','snare'],['BD','kick'],[lang==='ru'?'Бас':'Bass','bass']];
  const markers=rows.map(([label,voice])=>{
   const part=voice==='bass'?bass:drums;
   const hits=new Set(part.events.filter(e=>e.tick>=b*length&&e.tick<(b+1)*length&&(voice==='bass'||e.voice===voice)).map(e=>(e.tick-b*length)/slot));
   return '<span class="ensemble-grid-label">'+label+'</span>'+Array.from({length:16},(_,i)=>'<span class="ensemble-grid-cell'+(i%4===0?' beat-start':'')+(voice==='bass'?' bass-cue':'')+(i===step?' active':'')+'" data-voice="'+voice+'" data-step="'+i+'" data-hit="'+String(hits.has(i))+'">'+(hits.has(i)?'●':'·')+'</span>').join('');
  }).join('');
  return '<div class="ensemble-bar"><p>'+(lang==='ru'?'Такт ':'Bar ')+(b+1)+' / '+bass.bars+'</p><div class="ensemble-grid"><span></span>'+Array.from({length:16},(_,i)=>'<span class="ensemble-grid-count">'+(i%4===0?i/4+1:['','e','&amp;','a'][i%4])+'</span>').join('')+markers+'</div></div>';
 }).join('')+'<p class="ensemble-grid-legend">'+(lang==='ru'?'HH — хай-хэт · SD — малый · BD — бочка · Бас — атаки басовой партии':'HH — hi-hat · SD — snare · BD — kick · Bass — bass attacks')+'</p></div>';
}

// Reuse the current bar's DOM between subdivisions rather than rebuilding it
// on every transport tick.
export function updateEnsembleGrid(root,id,lang,bar,step){
 const key=id+':'+lang+':'+bar;
 const current=root.querySelector('.ensemble-score');
 if(!current||current.dataset.barKey!==key){root.innerHTML=ensembleGrid(id,lang,bar,step);root.firstElementChild.dataset.barKey=key;return;}
 for(const cell of current.querySelectorAll('[data-step]'))cell.classList.toggle('active',Number(cell.dataset.step)===step);
}
