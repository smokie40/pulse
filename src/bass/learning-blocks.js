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
