import {styleMaterial} from '../music/rhythm-section-material.js';
// Curriculum graph: one primary learning objective for each musical pattern.
 // Prerequisites are recommendations, not locked access. Approach seconds are
 // design targets for the next lesson planner, not physiological limits.
const rows=[
 [
  "quarters",
  "pulse",
  "isolate",
  [],
  [
   "Равномерный пульс",
   "Even pulse"
  ],
  "eighths",
  45
 ],
 [
  "eighths",
  "subdivision",
  "isolate",
  [
   "quarters"
  ],
  [
   "Две равные атаки на долю",
   "Two equal attacks per beat"
  ],
  "rhythm-transfer",
  45
 ],
 [
  "triplets",
  "subdivision",
  "isolate",
  [
   "quarters"
  ],
  [
   "Три равные атаки на долю",
   "Three equal attacks per beat"
  ],
  "rhythm-transfer",
  45
 ],
 [
  "sixteenths",
  "subdivision",
  "isolate",
  [
   "eighths"
  ],
  [
   "Четыре равные атаки на долю",
   "Four equal attacks per beat"
  ],
  "rhythm-transfer",
  30
 ],
 [
  "offbeats",
  "placement",
  "isolate",
  [
   "eighths"
  ],
  [
   "Атаки на слабой части доли",
   "Offbeat attacks"
  ],
  "syncopation",
  45
 ],
 [
  "rhythm-transfer",
  "placement",
  "transfer",
  [
   "eighths",
   "sixteenths",
   "adjacent-crossing"
  ],
  [
   "Перенос длительностей в басовую партию",
   "Transfer subdivisions to a bass line"
  ],
  "groove-qa",
  60
 ],
 [
  "open-muting",
  "muting",
  "isolate",
  [
   "quarters"
  ],
  [
   "Изоляция звучащей струны",
   "Isolate the sounding string"
  ],
  "adjacent-crossing",
  45
 ],
 [
  "chromatic",
  "fretting",
  "isolate",
  [
   "open-muting"
  ],
  [
   "Экономная аппликатура и чистота",
   "Efficient fretting and clarity"
  ],
  "minor-pentatonic",
  45
 ],
 [
  "reverse",
  "fretting",
  "isolate",
  [
   "chromatic"
  ],
  [
   "Контроль снятия пальцев",
   "Controlled finger release"
  ],
  "minor-pentatonic",
  45
 ],
 [
  "adjacent-crossing",
  "crossing",
  "isolate",
  [
   "open-muting",
   "eighths"
  ],
  [
   "Ровные атаки на соседних струнах",
   "Even attacks across adjacent strings"
  ],
  "crossing",
  45
 ],
 [
  "crossing",
  "crossing",
  "transfer",
  [
   "adjacent-crossing"
  ],
  [
   "Переходы с пропуском струн",
   "String skipping"
  ],
  "octaves",
  45
 ],
 [
  "positions",
  "fretting",
  "isolate",
  [
   "chromatic"
  ],
  [
   "Смена позиции без потери пульса",
   "Shift without losing pulse"
  ],
  "minor-pentatonic",
  45
 ],
 [
  "minor-pentatonic",
  "phrase",
  "transfer",
  [
   "chromatic",
   "adjacent-crossing"
  ],
  [
   "Чистая связная фраза",
   "Clear connected phrase"
  ],
  "groove-qa",
  60
 ],
 [
  "staccato",
  "duration",
  "isolate",
  [
   "open-muting",
   "eighths"
  ],
  [
   "Точное прекращение звучания",
   "Precise note releases"
  ],
  "note-length",
  45
 ],
 [
  "note-length",
  "duration",
  "isolate",
  [
   "staccato"
  ],
  [
   "Разная длина при одинаковой атаке",
   "Vary length at a fixed attack rate"
  ],
  "tied-syncopation",
  45
 ],
 [
  "syncopation",
  "placement",
  "transfer",
  [
   "offbeats",
   "sixteenths"
  ],
  [
   "Точные смещённые атаки",
   "Precise displaced attacks"
  ],
  "tied-syncopation",
  45
 ],
 [
  "tied-syncopation",
  "duration",
  "transfer",
  [
   "note-length",
   "syncopation"
  ],
  [
   "Удержание через долю",
   "Sustain across the beat"
  ],
  "groove-qa",
  60
 ],
 [
  "octaves",
  "crossing",
  "transfer",
  [
   "crossing"
  ],
  [
   "Глушение при октавном скачке",
   "Muting through octave jumps"
  ],
  "root-fifth-octave",
  45
 ],
 [
  "root-fifth-octave",
  "pitch",
  "transfer",
  [
   "octaves"
  ],
  [
   "Тоника, квинта, октава",
   "Root, fifth and octave"
  ],
  "root-motion",
  60
 ],
 [
  "root-motion",
  "pitch",
  "transfer",
  [
   "quarters"
  ],
  [
   "Смена опорного тона на границе тактов",
   "Root changes at bar boundaries"
  ],
  "groove-qa",
  90
 ],
 [
  "groove-qa",
  "phrase",
  "ensemble",
  [
   "note-length",
   "minor-pentatonic"
  ],
  [
   "Фраза, ответ, начало цикла",
   "Call, response and loop downbeat"
  ],
  "kick-complement",
  90
 ],
 [
  "kick-complement",
  "ensemble",
  "ensemble",
  [
   "offbeats",
   "syncopation"
  ],
  [
   "Выборочное совпадение с бочкой",
   "Selective kick alignment"
  ],
  "groove-qa",
  60
 ],
 [
  "bursts",
  "speed",
  "isolate",
  [
   "sixteenths"
  ],
  [
   "Короткие быстрые серии без напряжения",
   "Short relaxed speed bursts"
  ],
  "gallop",
  30
 ],
 [
  "gallop",
  "speed",
  "isolate",
  [
   "eighths",
   "sixteenths"
  ],
  [
   "Восьмая и две шестнадцатые",
   "Eighth and two sixteenths"
  ],
  "gallop-pitches",
  30
 ],
 [
  "reverse-gallop",
  "speed",
  "isolate",
  [
   "gallop"
  ],
  [
   "Две шестнадцатые и восьмая",
   "Two sixteenths and an eighth"
  ],
  "gallop-riff",
  30
 ],
 [
  "gallop-pitches",
  "fretting",
  "transfer",
  [
   "gallop"
  ],
  [
   "Смена лада при неизменном галопе",
   "Fret changes at a fixed gallop"
  ],
  "gallop-crossing",
  45
 ],
 [
  "gallop-crossing",
  "crossing",
  "transfer",
  [
   "gallop-pitches",
   "adjacent-crossing"
  ],
  [
   "Галоп на разных струнах",
   "Gallop across strings"
  ],
  "gallop-riff",
  45
 ],
 [
  "gallop-riff",
  "ensemble",
  "ensemble",
  [
   "gallop-crossing",
   "staccato"
  ],
  [
   "Галоп и паузы под барабаны",
   "Gallop and rests over drums"
  ],
  "pedal-riff",
  60
 ],
 [
  "pedal-riff",
  "ensemble",
  "ensemble",
  [
   "sixteenths",
   "crossing",
   "staccato"
  ],
  [
   "Педальная нота и независимость от бочки",
   "Pedal tone and kick independence"
  ],
  "odd-seven",
  60
 ],
 [
  "odd-seven",
  "meter",
  "transfer",
  [
   "eighths",
   "pedal-riff"
  ],
  [
   "Группировка 2+2+3",
   "Grouping 2+2+3"
  ],
  null,
  60
 ],
 [
  "five-chromatic",
  "fretting",
  "transfer",
  [
   "chromatic",
   "open-muting"
  ],
  [
   "Координация на пяти струнах",
   "Five-string coordination"
  ],
  "low-b-crossing",
  45
 ],
 [
  "low-b-crossing",
  "crossing",
  "transfer",
  [
   "adjacent-crossing"
  ],
  [
   "Переходы B–E–A",
   "B–E–A crossings"
  ],
  "low-b-riff",
  45
 ],
 [
  "low-b-muting",
  "muting",
  "transfer",
  [
   "open-muting",
   "staccato"
  ],
  [
   "Контроль резонанса нижней B",
   "Control low B resonance"
  ],
  "low-b-riff",
  45
 ],
 [
  "low-b-sixteenths",
  "speed",
  "transfer",
  [
   "sixteenths",
   "low-b-muting"
  ],
  [
   "Ровная атака нижней B",
   "Even low B attacks"
  ],
  "low-b-gallop",
  30
 ],
 [
  "low-b-gallop",
  "speed",
  "transfer",
  [
   "gallop",
   "low-b-sixteenths"
  ],
  [
   "Галоп на нижней B",
   "Gallop on low B"
  ],
  "low-b-riff",
  30
 ],
 [
  "low-b-position",
  "pitch",
  "isolate",
  [
   "low-b-crossing"
  ],
  [
   "Одна высота на двух струнах",
   "Same pitch on two strings"
  ],
  "low-b-riff",
  45
 ],
 [
  "low-b-riff",
  "ensemble",
  "ensemble",
  [
   "low-b-muting",
   "low-b-crossing",
   "low-b-sixteenths"
  ],
  [
   "Чистый рифф в нижнем регистре",
   "Clean low-register riff"
  ],
  null,
  60
 ],
 ["chord-tones-am","pitch","transfer",["root-fifth-octave","root-motion"],["Различать терцию, квинту и октаву каждого аккорда","Distinguish the third, fifth and octave of each chord"],"chord-bass-line",60],
 ["chord-bass-line","phrase","ensemble",["chord-tones-am","note-length"],["Подводить к следующему основному тону без потери пульса","Approach the next root without losing the pulse"],null,90],
 ["accented-groove","dynamics","ensemble",["syncopation","note-length"],["Выделять смещённые акценты без сдвига ритма","Emphasise displaced accents without shifting timing"],"half-time-pocket",60],
 ["half-time-pocket","ensemble","ensemble",["kick-complement","syncopation"],["От точного совпадения с бочкой к независимым атакам","Move from exact kick alignment to independent attacks"],null,60],
 ["metal-accent-riff","dynamics","ensemble",["pedal-riff","eighths"],["Удерживать группировку 3+3+2 в размере 4/4","Maintain 3+3+2 grouping within 4/4"],null,60],
 ["position-phrase-em","fretting","transfer",["positions","minor-pentatonic"],["Плавная смена позиции внутри связной фразы","Smooth position shifts within a connected phrase"],null,60]
];
rows.push(...styleMaterial.map(e=>[e.id,'ensemble','ensemble',e.prerequisites,e.focus,null,60]));
export const curriculum=Object.freeze(Object.fromEntries(rows.map(([id,skill,role,prerequisites,focus,transfer,approachSeconds])=>[id,Object.freeze({skill,role,prerequisites:Object.freeze(prerequisites),focus:Object.freeze(focus),transfer,approachSeconds})])));
export function learningTask(id){return curriculum[id]??null;}
