// Base patterns use four-string EADG indices. Five-string patterns use BEADG indices.
const n=(string,fret)=>({string,fret});
const line=(string,frets)=>frets.map(f=>n(string,f));
const repeat=(v,count)=>Array.from({length:count},()=>v);
const ex=(id,group,ru,en,sub,bpm,notes,ruHint,enHint,beats=4)=>({id,group,ru,en,sub,bpm,notes,ruHint,enHint,beats});
export const groups={rhythm:['Ритмика','Rhythm'],hands:['Техника рук','Technique'],groove:['Грув','Groove'],metal:['Метал','Metal']};
export const exercises=[
 ex('quarters','rhythm','Четверти','Quarter notes',1,70,repeat(n(0,0),4),'Следи за равными интервалами и одинаковой атакой.','Keep attacks evenly spaced and consistent.'),
 ex('eighths','rhythm','Восьмые','Eighth notes',2,80,repeat(n(0,0),8),'Чередуй пальцы i–m или штрихи вниз–вверх.','Alternate i–m fingers or down–up picking.'),
 ex('sixteenths','rhythm','Шестнадцатые','Sixteenth notes',4,65,repeat(n(0,0),16),'Не ускоряйся внутри доли. Играй расслабленно.','Keep subdivisions even and stay relaxed.'),
 ex('triplets','rhythm','Триоли','Triplets',3,70,repeat(n(0,0),12),'Три равных звука на каждую долю. Не превращай их в галоп.','Three equal notes per beat; avoid a gallop.'),
 ex('chromatic','hands','Хроматика 1–2–3–4','Chromatic 1–2–3–4',4,60,[...line(0,[1,2,3,4]),...line(1,[1,2,3,4]),...line(2,[1,2,3,4]),...line(3,[1,2,3,4])],'Один палец на лад. Не зажимай кисть, глуши соседние струны.','One finger per fret; relax the wrist and mute unused strings.'),
 ex('reverse','hands','Хроматика 4–3–2–1','Chromatic 4–3–2–1',4,60,[...line(3,[4,3,2,1]),...line(2,[4,3,2,1]),...line(1,[4,3,2,1]),...line(0,[4,3,2,1])],'Снимай пальцы экономно, не отрывай их высоко.','Keep finger lifts small and efficient.'),
 ex('crossing','hands','Переходы между струнами','String crossing',2,75,[n(0,3),n(1,3),n(0,3),n(2,5),n(1,3),n(3,5),n(2,5),n(1,3)],'Сохраняй чередование пальцев при переходах; контролируй глушение.','Maintain alternating strokes across strings; mute unused strings.'),
 ex('positions','hands','Смена позиций','Position shifts',2,70,line(0,[3,5,7,8,10,8,7,5]),'Перемещай кисть целиком, не растягивай пальцы через силу.','Shift the whole hand rather than forcing a stretch.'),
 ex('staccato','groove','Стаккато и паузы','Staccato and rests',2,80,[n(0,0),null,n(0,0),null,n(1,2),null,n(1,2),null],'Глуши каждую ноту до следующей паузы.','Mute each note before the following rest.'),
 ex('syncopation','groove','Синкопы','Syncopation',4,75,[n(0,0),null,null,n(0,0),null,null,n(0,0),null,n(1,2),null,null,n(1,2),null,n(0,3),null,null],'Считай все шестнадцатые, включая паузы.','Count every sixteenth, including rests.'),
 ex('octaves','groove','Октавы','Octaves',2,80,[n(0,3),n(2,5),n(0,3),n(2,5),n(1,3),n(3,5),n(1,3),n(3,5)],'Глуши пропускаемую струну, выравнивай громкость.','Mute the skipped string and match note levels.'),
 ex('gallop','metal','Галоп','Gallop',4,85,[0,1,2,3].flatMap(()=>[n(0,0),null,n(0,0),n(0,0)]),'Восьмая и две шестнадцатые; выдерживай длинную первую ноту.','An eighth followed by two sixteenths; hold the first note.'),
 ex('reverse-gallop','metal','Обратный галоп','Reverse gallop',4,85,[0,1,2,3].flatMap(()=>[n(0,0),n(0,0),n(0,0),null]),'Две шестнадцатые и восьмая; не ускоряй первые две.','Two sixteenths followed by an eighth; do not rush the first pair.'),
 ex('bursts','metal','Скоростные серии','Speed bursts',4,105,[...repeat(n(0,0),4),...repeat(null,4),...repeat(n(0,0),4),...repeat(null,4)],'Четыре быстрые ноты и доля отдыха. Скорость не ценой напряжения.','Four fast notes, one beat of rest. Avoid tension.'),
 ex('odd-seven','metal','Рифф в 7/8','Riff in 7/8',1,110,[n(0,0),n(0,0),n(0,3),n(0,0),n(1,2),n(0,0),n(0,3)],'Считай восьмые группами 2+2+3. BPM здесь означает восьмые.','Count eighths as 2+2+3. BPM here denotes eighth notes.',7)
];
// In gallops a null following the long note is a sustain, elsewhere it is a rest.
export function isSustain(exercise,step){return ['gallop','low-b-gallop'].includes(exercise.id)&&step%4===1||exercise.id==='reverse-gallop'&&step%4===3;}
export function clickKind(exercise,step){step%=exercise.beats*exercise.sub;if(step%exercise.sub)return 'sub';return step===0||exercise.beats===7&&(step===2||step===4)?'accent':'beat';}
export const tunings={4:['E','A','D','G'],5:['B','E','A','D','G']};
const fiveOnly=[
 ex('five-chromatic','hands','Хроматика по пяти струнам','Five-string chromatic',4,55,[...line(0,[1,2,3,4]),...line(1,[1,2,3,4]),...line(2,[1,2,3,4]),...line(3,[1,2,3,4]),...line(4,[1,2,3,4]),...line(3,[4,3,2,1]),...line(2,[4,3,2,1]),...line(1,[4,3,2,1])],'Два такта: от B до G и обратно к E. Глуши низкие струны при переходах.','Two bars: B to G and back to E. Mute the low strings as you cross.'),
 ex('low-b-crossing','hands','Переходы B–E–A','B–E–A crossing',2,65,[n(0,0),n(1,0),n(0,3),n(1,2),n(0,5),n(2,2),n(1,3),n(0,0)],'Контролируй смену опоры большого пальца и глушение B.','Control thumb position and mute the B string.'),
 ex('low-b-muting','groove','Глушение нижней B','Low B muting',2,70,[n(0,0),null,n(1,2),null,n(0,3),null,n(2,2),null],'Останавливай звук B перед каждой паузой; слушай призвуки.','Stop the B string before each rest; listen for sympathetic ringing.'),
 ex('low-b-sixteenths','metal','Шестнадцатые на B','Low B sixteenths',4,65,repeat(n(0,0),16),'Выравнивай атаку толстой струны без лишнего усилия.','Keep attacks even on the thick string without excess force.'),
 ex('low-b-gallop','metal','Галоп на B','Low B gallop',4,80,[0,1,2,3].flatMap(()=>[n(0,0),null,n(0,0),n(0,0)]),'Восьмая и две шестнадцатые на B. Не зажимай кисть.','An eighth and two sixteenths on B. Keep the wrist relaxed.'),
 ex('low-b-riff','metal','Рифф B–E','Low B–E riff',4,85,[n(0,0),n(0,0),n(0,3),null,n(0,0),n(1,2),n(0,0),null,n(0,5),n(0,0),n(0,3),null,n(1,2),n(0,0),n(0,0),null],'Чередуй низкую B и E, сохраняй чёткие паузы.','Alternate low B and E; keep rests clear.')
];
const fiveExercises=[...exercises.map(e=>({...e,notes:e.notes.map(n=>n?{...n,string:n.string+1}:null)})),...fiveOnly];
export function exercisesFor(strings=4){return strings===5?fiveExercises:exercises;}
export function getExercise(id,strings=4){const list=exercisesFor(strings);return list.find(e=>e.id===id)??list[0];}
export function recommendTempo(bpm,rating){return Math.max(30,Math.min(300,bpm+(rating==='clean'?5:rating==='hard'?-5:0)));}
