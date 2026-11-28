// One bar, standard four-string tuning (E A D G). Null = rest; strings indexed from E.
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
export function isSustain(exercise,step){return exercise.id==='gallop'&&step%4===1||exercise.id==='reverse-gallop'&&step%4===3;}
export function clickKind(exercise,step){if(step%exercise.sub)return 'sub';return step===0||exercise.beats===7&&(step===2||step===4)?'accent':'beat';}
export function getExercise(id){return exercises.find(e=>e.id===id)??exercises[0];}
export function recommendTempo(bpm,rating){return Math.max(30,Math.min(250,bpm+(rating==='clean'?5:rating==='hard'?-5:0)));}
