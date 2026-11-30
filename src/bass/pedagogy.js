import {styleMaterial} from '../music/rhythm-section-material.js';
import {movingAccent} from '../music/timing';
// Pedagogical constraints are independent of the visual and audio engines.
export const repeatedNote=e=>e.beats===4&&e.notes.every(n=>n&&n.string===e.notes[0]?.string&&n.fret===e.notes[0]?.fret);
export function supportsMode(e,mode){
 if(mode==='accent')return repeatedNote(e)&&e.sub>=2;
 if(mode==='burst'||mode==='morph')return repeatedNote(e);
 if(mode==='ladder')return !['note-length','low-b-muting','open-muting','offbeats','tied-syncopation'].includes(e.id);
 if(mode==='ghost')return e.notes.length===e.beats*e.sub;
 return mode==='steady';
}
export function preferredPattern(list,mode,current){
 const available=list.filter(e=>supportsMode(e,mode));
 if(mode==='accent'&&!supportsMode(current,mode))return available.find(e=>e.id==='sixteenths')??available[0];
 return available.find(e=>e.id===current.id)??available[0];
}
export function accentIndices(e,bar){return e.sub>1?e.notes.flatMap((n,i)=>n&&i%e.sub===movingAccent(bar,e.sub)?[i]:[]):[];}
const criteria={
 ...Object.fromEntries(styleMaterial.map(e=>[e.id,e.focus])),
 "chord-tones-am":["В каждом такте прозвучали основной тон, нужная терция, квинта и октава.","Each bar contained the root, correct third, fifth and octave."],
 "chord-bass-line":["Последняя восьмая каждого такта связана со следующим основным тоном, первая доля не запаздывает.","The final eighth leads into the next root without delaying its downbeat."],
 "accented-groove":["Отмеченные атаки выделяются, остальные остаются тише, пульс не меняется.","Marked attacks stand out, other notes stay softer, and the pulse is unchanged."],
 "half-time-pocket":["В первом такте атаки совпали с бочкой; во втором дополнительные ноты сохранили свои места.","Bar one matched the kick; added notes in bar two retained their own timing."],
 "metal-accent-riff":["Акценты слышны как 3+3+2, основной пульс остаётся в 4/4.","Accents form 3+3+2 while the underlying pulse stays in 4/4."],
 "position-phrase-em":["Смена позиции перед B и возврат к началу не нарушили восьмые.","The shift before B and the loop return preserved even eighths."],
 'adjacent-crossing':['Восьмые ровные; при переходе слышна только указанная струна.','Even eighths; only the intended string sounds at a crossing.'],
 'rhythm-transfer':['Пульс не менялся при смене восьмых на шестнадцатые и при переходах между струнами.','The beat stayed constant through changes of subdivision and string.'],
 'gallop-pitches':['Каждая смена лада пришлась на долю; пропорция галопа сохранилась.','Each fret change landed on the beat; gallop proportions stayed intact.'],
 'gallop-crossing':['Ритм галопа сохранился на переходах; соседние струны не звенели.','Gallop timing survived crossings; unused strings stayed silent.'],
 'gallop-riff':['Полные галопы и сокращённые доли различались, паузы оставались чистыми.','Full and shortened gallops were distinct; rests remained silent.'],
 'kick-complement':['Атаки на первой и третьей совпали с бочкой; остальные сохранили свою позицию.','Attacks on beats one and three aligned with the kick; other attacks kept their positions.'],
 'root-motion':['Смена опорной ноты точно совпала с началом каждого такта.','Each root change aligned with the start of its bar.'],
 quarters:['Каждая атака совпадала с долей; звук ровный.','Every attack landed on the beat with consistent tone.'],
 eighths:['Восьмые равны, атаки пальцев или штрихов одинаковы.','Eighths and finger or pick attacks were even.'],
 sixteenths:['Все четыре ноты в доле равны; рука свободна.','All four notes per beat were even; hand relaxed.'],
 triplets:['Три равных интервала в доле, без превращения в галоп.','Three equal intervals per beat, without galloping.'],
 chromatic:['Ноты чистые, без дребезга; нет чрезмерной растяжки и призвуков.','Notes clear, no buzzing, forced stretch or unwanted ringing.'],
 reverse:['Ноты чистые, пальцы не взлетают, соседние струны молчат.','Clear notes, economical finger lifts, unused strings silent.'],
 crossing:['Перед переходом нет ускорения; громкость и глушение стабильны.','No rushing before crossings; consistent volume and muting.'],
 positions:['Смена позиции не прерывала пульс, все лады звучали чисто.','Position shifts preserved the pulse and clear fretted notes.'],
 staccato:['На каждом «и» полная тишина, атаки на доле.','Complete silence on every offbeat, attacks on the beat.'],
 syncopation:['Все атаки на указанных шестнадцатых, паузы чистые.','All attacks on the indicated sixteenths, rests silent.'],
 octaves:['Октавы равны по громкости; пропущенная струна не звенит.','Octaves match in volume; skipped strings stay silent.'],
 gallop:['Длинная нота вдвое длиннее короткой, без лишней атаки.','Long note twice the short length, no extra attack.'],
 'reverse-gallop':['Две короткие ноты равны, третья удерживается вдвое дольше.','Two short notes equal, third held twice as long.'],
 bursts:['Четыре ровные атаки, затем полная тишина; рука успевает расслабиться.','Four even attacks, then silence; the hand relaxes during rests.'],
 'odd-seven':['Группы 2+2+3 сохраняются, начало следующего такта точно.','2+2+3 grouping and precise return to the next bar.'],
 'five-chromatic':['Все пять струн чистые; низкая B не резонирует при переходах.','All five strings clear; low B does not ring across crossings.'],
 'low-b-crossing':['Переходы B–E–A без задержек и лишнего резонанса B.','B–E–A crossings without delays or unwanted B resonance.'],
 'low-b-muting':['На паузах тишина; B не звучит при игре на других струнах.','Rests silent; B does not ring when other strings are played.'],
 'low-b-sixteenths':['Ровные атаки на B без чрезмерного усилия.','Even attacks on B without excess force.'],
 'low-b-gallop':['Точное соотношение длинной и коротких нот; B под контролем.','Accurate long/short ratio; B string under control.'],
 'low-b-riff':['Ритм и паузы точные, B глушится при переходах.','Accurate rhythm and rests; B muted during crossings.'],
 'open-muting':['Звучала только нужная струна; в последнем слоте тишина.','Only the intended string sounded; final slot silent.'],
 'note-length':['Первые две ноты длинные, последние две короткие; паузы без звука.','First two notes long, final two short; silent rests.'],
 offbeats:['Атаки только на «и», основной пульс не смещался.','Attacks only on offbeats; underlying pulse unchanged.'],
 'tied-syncopation':['Удержания через долю без повторной атаки.','Notes held across beats without reattacking.'],
 'root-fifth-octave':['Тоника, квинта и октава различимы; переходы не нарушают пульс.','Root, fifth and octave are distinct; crossings preserve the pulse.'],
 'minor-pentatonic':['Правильные ноты, ровный ритм, чистые переходы.','Correct notes, even rhythm, clean crossings.'],
 'groove-qa':['Второй такт не ускорялся, первая доля цикла точна.','Second bar did not rush; loop returned precisely to beat one.'],
 'pedal-riff':['Педальная E чистая; паузы и переходы точны.','Clear pedal E, accurate rests and crossings.'],
 'low-b-position':['Обе позиции E звучат чисто и равномерно; лишнего резонанса нет.','Both E positions sound clean and even, without unwanted ringing.']
};
const modeCriteria={
 accent:['Акцент переходил на следующую ноту каждой доли через такт, остальные ноты тише; интервалы не менялись.','Accent moved to the next subdivision each bar; other notes softer, timing unchanged.'],
 ghost:['После тишины вернулся к клику без смещения и потери счёта.','Returned to the click after silence without drifting or losing count.'],
 burst:['При переходе с восьмых на шестнадцатые пульс сохранялся, рука не зажималась.','Pulse stayed constant between eighths and sixteenths; hand relaxed.'],
 morph:['Все смены длительностей прошли без изменения пульса.','All subdivision changes preserved the beat.'],
 ladder:['Темп рос без потери чистоты; на первом признаке напряжения остановись.','Tempo rose without loss of clarity; stop at the first sign of tension.']
};
// For guided work use one primary self-review criterion, not a sum of unrelated demands.
export function primaryReview(e,mode,lang){const i=lang==='ru'?0:1;return modeCriteria[mode]?.[i]??criteria[e.id]?.[i]??'';}
export function reviewCriteria(e,mode,lang){const i=lang==='ru'?0:1;return [modeCriteria[mode]?.[i],['burst','morph'].includes(mode)?(e.id==='low-b-sixteenths'?['Атаки на нижней B ровные, без лишнего усилия.','Even low-B attacks without excess force.'][i]:null):criteria[e.id]?.[i]].filter(Boolean).join(' ');}
// Technical cues are specific to the selected playing method, not a change of timbre alone.
export function techniqueCue(e,bank,lang){
 const i=lang==='ru'?0:1,pick=bank==='bass-pick';
 if(['open-muting','low-b-muting','staccato','note-length','tied-syncopation'].includes(e.id))return (pick?['Останавливай звук свободными пальцами или ребром ладони.','Stop the sound with free fingers or the edge of the palm.']:['Используй свободные пальцы и опору большого пальца для глушения.','Use free fingers and thumb position for muting.'])[i];
 if(['crossing','octaves','low-b-crossing','low-b-position','adjacent-crossing','gallop-crossing'].includes(e.id))return (pick?['Заранее готовь переход медиатора к следующей струне.','Prepare the pick movement to the next string.']:['Следи за чередованием и опорой большого пальца при переходах.','Control finger alternation and thumb placement during crossings.'])[i];
 return (pick?['Чередуй штрихи медиатора без лишнего напряжения.','Alternate pick strokes without excess tension.']:['Чередуй указательный и средний пальцы.','Alternate index and middle fingers.'])[i];
}
// Remember the musician's actual tempo; never change it based on a rating.
export function practiceTempo(exercise,mode,strings,technique,accompaniment,history){
 const prior=history.find(r=>r.kind!=='free'&&r.exercise===exercise.id&&r.strings===strings&&(r.mode??'steady')===mode&&(!technique||r.technique===technique)&&(r.accompaniment??null)===accompaniment&&Number.isInteger(r.bpm)&&r.bpm>=30&&r.bpm<=300);
 return prior?prior.bpm:exercise.bpm;
}


const instructions={
 accent:['Играй все ноты ровно. Усиливай только ноты со знаком >; через такт акцент сдвигается на следующую ноту каждой доли.','Play all notes evenly. Accentuate only > notes; each bar the accent moves to the next subdivision.'],
 ghost:['Запомни рисунок. В тишине продолжай считать и играть; проверь совпадение с вернувшимся кликом.','Memorize the pattern. Keep counting and playing through silence; check alignment when the click returns.'],
 ladder:['Темп повышается через четыре такта. Остановись, если исчезает чистота или появляется напряжение.','Tempo increases every four bars. Stop if clarity drops or tension appears.'],
 burst:['Два такта восьмыми, два шестнадцатыми. Не ускоряй основной пульс.','Two bars of eighths, two of sixteenths; keep the beat constant.'],
 morph:['Меняй длительности через два такта, сохраняя пульс.','Change subdivisions every two bars while keeping the beat.']
};
export function modeInstruction(mode,lang){return instructions[mode]?.[lang==='ru'?0:1]??'';}
