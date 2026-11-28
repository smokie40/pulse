// Original musical material; no copyrighted song transcriptions.
// These specifications are not yet a published training catalog.
import {COMMON_TIME} from './timing';
import {compileDrumGrid,practiceScore} from './score';
import {getExercise} from '../bass/catalog.js';
import {bassMaterial} from '../bass/material.js';

function bass(id,strings,options){return bassMaterial(getExercise(id,strings),strings,options).part;}
function drums(kicks,{sixteenth=false}={}){
 const hits=[
 ...kicks.map(slot=>({slot,voice:'kick',velocity:slot%4===0?110:95,accent:slot%4===0})),
 ...[4,12].map(slot=>({slot,voice:'snare',velocity:110,accent:true})),
 ...Array.from({length:sixteenth?16:8},(_,i)=>({slot:i*(sixteenth?1:2),voice:'closed-hat',velocity:i%(sixteenth?4:2)===0?85:60}))
 ];
 return compileDrumGrid(COMMON_TIME,4,1,hits);
}
export function referenceTasks(strings=4){
 const base=practiceScore(bass('eighths',strings,{mode:'burst',sub:2}));
 const gallop=practiceScore(bass('gallop',strings));
 const reverse=practiceScore(bass('reverse-gallop',strings));
 const accents=Array.from({length:4},(_,bar)=>practiceScore(bass('sixteenths',strings,{mode:'accent',bar})));
 const length=practiceScore(bass('note-length',strings));
 const riff=bass(strings===5?'low-b-riff':'pedal-riff',strings);
 const kickSlots=riff.events.map(e=>e.tick/24);
 const matching=drums(kickSlots);
 const doubleKick=drums(Array.from({length:16},(_,i)=>i));
 return [
 {id:'density',skill:'rhythm',mode:'burst',criteria:['Even subdivisions','Pulse unchanged'],score:base,variants:[practiceScore(bass('eighths',strings,{mode:'burst',sub:4}))]},
 {id:'gallop',skill:'rhythm',mode:'steady',criteria:['Long note twice short note','No extra attack'],score:gallop,variants:[reverse]},
 {id:'moving-accent',skill:'dynamics',mode:'accent',criteria:['Accent moves every bar','Pulse and other attacks remain even'],score:accents[0],variants:accents.slice(1)},
 {id:'note-length',skill:'articulation',mode:'steady',criteria:['Two long and two short notes','Silence on rests'],score:length,variants:[]},
 {id:'bass-kick',skill:'ensemble',mode:'steady',criteria:['Match bass attacks to kick','Mute on bass rests'],score:practiceScore(riff,matching),variants:[]},
 {id:'double-kick',skill:'ensemble',mode:'steady',criteria:['Even alternating kick strokes','Maintain subdivisions through bass rests'],score:practiceScore(doubleKick,riff),variants:[]}
 ];
}
