import {compileBassGrid,bassSlots} from '../music/score';
import {COMMON_TIME,SEVEN_EIGHT,movingAccent} from '../music/timing';
import {repeatedNote,supportsMode} from './pedagogy';

// Bridge the existing catalog to the shared musical event model.
// The same part is used for tablature and is ready for the sample renderer.
export function bassMaterial(exercise,strings,{mode='steady',bar=0,sub=exercise.sub}={}){
 if(!supportsMode(exercise,mode))throw new RangeError('Incompatible exercise mode');
 if(!Number.isInteger(bar)||bar<0)throw new RangeError('Invalid bar');
 const dynamic=mode==='burst'||mode==='morph';
 if(!dynamic&&sub!==exercise.sub)throw new RangeError('Fixed pattern subdivision');
 if(dynamic&&(!repeatedNote(exercise)||![2,3,4,6].includes(sub)))throw new RangeError('Invalid variable subdivision');
 const notes=dynamic?Array.from({length:exercise.beats*sub},()=>exercise.notes[0]):exercise.notes;
 const holds=dynamic?[]:exercise.holds;
 const accentSlots=mode==='accent'?notes.flatMap((n,i)=>n&&i%sub===movingAccent(bar,sub)?[i]:[]):dynamic?[]:exercise.accents??[];
 const meter=exercise.beats===7?SEVEN_EIGHT:COMMON_TIME;
 const part=compileBassGrid({meter,sub,strings,notes,holds,accentSlots});
 return {part,sub,slots:bassSlots(part,sub)};
}
