// RC36: original two- and four-bar studies; all slots are sixteenths in 4/4.
// A bar explicitly specifies pitch, duration, accents, and the playable kit.
const eighth=[0,2,4,6,8,10,12,14],sixteenth=Array.from({length:16},(_,i)=>i),backbeat=[4,12];
const E=[0,0],F=[0,1],Fs=[0,2],G=[0,3],A=[0,5],B=[1,2],C=[1,3],D=[1,5],Ao=[2,7],Bb=[1,1];
const bar=(notes,kick,{hold=[],accent=[],snare=backbeat,hat=eighth}={})=>({notes,kick,hold,accent,snare,hat});
const on=(slots,pitches)=>slots.map((s,i)=>[s,...pitches[i]]);
const ev=(pitches,kick,extra={})=>bar(on(eighth,pitches),kick,{hold:[1,3,5,7,9,11,13,15],...extra});
const phrase=(id,group,ru,en,bpm,bars,ruHint,enHint,drumRu,drumEn,focusRu,focusEn,prerequisites)=>{
 const notes=Array(bars.length*16).fill(null),holds=[],accents=[],kit={kick:[],snare:[],hat:[]};
 bars.forEach((b,i)=>{
  const offset=i*16;
  for(const [slot,string,fret] of b.notes)notes[offset+slot]={string,fret};
  holds.push(...b.hold.map(s=>s+offset));accents.push(...b.accent.map(s=>s+offset));
  for(const voice of Object.keys(kit))kit[voice].push(...b[voice].map(s=>s+offset));
 });
 return {id,group,ru,en,bpm,sub:4,beats:4,notes,holds,accents,kit,backing:'groove',ruHint,enHint,drumCue:[drumRu,drumEn],focus:[focusRu,focusEn],prerequisites};
};
const rockA=ev([E,E,G,G,A,A,B,G],[0,6,8,14]);
const rockB=ev([A,A,C,C,D,D,B,G],[0,6,8,14]);
const rockC=ev([G,G,A,A,B,B,A,G],[0,6,8,14]);
const rockEnd=ev([E,E,G,G,A,A,B,D],[0,6,8,10,14],{snare:[4,12,14,15],hat:[0,2,4,6,8,10,12]});
const funkA=bar(on([0,3,6,10,14],[A,Ao,A,C,D]),[0,3,8,14],{hold:[1,7,15],accent:[3],hat:sixteenth});
const funkB=bar(on([0,3,6,11,14],[A,Ao,A,D,A]),[0,3,8,14],{hold:[1,7,15],accent:[3,11],hat:sixteenth});
const funkC=bar(on([0,3,6,10,11,14],[A,Ao,A,C,D,A]),[0,3,8,11,14],{hold:[1,7,15],accent:[3,11],hat:sixteenth});
const funkD=bar(on([0,2,7,10,13,14],[D,D,C,A,C,A]),[0,2,8,13],{hold:[3,11,15],accent:[7,13],hat:sixteenth});
const thrashSlots=[0,2,4,6,8,10,12,14];
const gallopSlots=[0,2,3,4,6,7,8,10,11,12,14,15];
const thrashA=bar(on(thrashSlots,[E,E,G,E,E,E,A,G]),thrashSlots,{hold:[1,3,5,7,9,11,13,15],accent:[0,8]});
const thrashB=bar(on(gallopSlots,[E,E,G,E,E,G,A,E,E,G,E,E]),gallopSlots,{hold:[1,5,9,13],accent:[0,4,8,12]});
const thrashC=bar(on([0,2,4,6,8,9,10,11,12,14,15],[E,E,F,E,E,E,G,E,B,G,E]),[0,2,4,6,8,9,10,11,12,14,15],{hold:[1,3,5,7,13],accent:[0,8,12]});
const deathA=ev([E,F,G,Fs,E,G,Bb,F],eighth,{accent:[0,8],snare:[1,3,5,7,9,11,13,15]});
const deathB=ev([E,F,Bb,G,E,Fs,G,F],eighth,{accent:[0,8],snare:[1,3,5,7,9,11,13,15]});
const deathDouble=ev([E,E,F,G,Bb,G,Fs,F],sixteenth,{accent:[0,8]});
const deathEnd=ev([E,G,Fs,F,E,F,Bb,F],sixteenth,{accent:[0,8]});
const progA=ev([E,E,G,A,A,B,G,E],[0,6,12],{accent:[0,6,12]});
const progB=ev([E,E,G,A,A,C,B,G],[0,6,12],{accent:[0,6,12]});
const progC=ev([A,A,C,D,D,C,B,A],[0,4,10],{accent:[0,4,10]});
const progD=ev([E,E,G,A,A,B,G,F],[0,4,10],{accent:[0,4,10]});
export const phraseMaterial=[
 phrase('section-rock-phrase','groove','Рок · двухтактовый грув','Rock · two-bar groove',85,[rockA,rockB],
 'Сохраняй ровные восьмые, меняя опорную ноту с E на A во втором такте. Бочка не меняется.','Keep eighths steady as the root moves from E to A in bar two. The kick stays unchanged.',
 'Повтори один рисунок бочки в обоих тактах, даже когда бас меняет ноты.','Repeat the same kick pattern in both bars despite bass pitch changes.',
 'Смена опорных нот при устойчивом груве','Change roots without disturbing the groove',['section-rock']),
 phrase('section-rock-turnaround','groove','Рок · переход в четвёртом такте','Rock · fourth-bar turnaround',90,[rockA,rockB,rockC,rockEnd],
 'Играй восьмые без ускорения. В четвёртом такте барабаны делают короткий переход; бас продолжает восьмые.','Keep eighths even. The drums add a short turnaround in bar four; the bass continues eighths.',
 'Три такта сохраняй грув. В конце четвёртого сыграй три удара малого на 4, «и» 4 и последней шестнадцатой; хай-хэт на «и» 4 убран, чтобы освободить руку.','Keep the groove for three bars. In bar four play three snare hits on 4, its and and final sixteenth; omit the last hat to free a hand.',
 'Сохранение пульса при коротком переходе','Keep the pulse through a short turnaround',['section-rock-phrase']),
 phrase('section-funk-phrase','groove','Фанк · фраза и ответ','Funk · call and response',75,[funkA,funkB],
 'Первый такт заканчивается D, второй отвечает A. Не заполняй паузы; акценты отмечены.','Bar one ends on D, bar two answers on A. Leave the rests empty; follow the written accents.',
 'Два одинаковых такта бочки. Не добавляй удары вслед за меняющимися синкопами баса.','Repeat the kick pattern twice. Do not follow the changing bass syncopations.',
 'Сохранение пауз в двухтактовой фразе','Preserve rests across a two-bar phrase',['section-funk']),
 phrase('section-funk-variation','groove','Фанк · смена рисунка','Funk · groove variation',80,[funkA,funkC,funkA,funkD],
 'Повтори основную фразу с ответом. В четвёртом такте смещённые атаки и акценты; не выравнивай их по бочке.','Repeat the main phrase with a response. In bar four, keep displaced attacks and accents instead of aligning them all with the kick.',
 'Хай-хэт шестнадцатыми остаётся ровным; на последнем такте меняется только рисунок бочки.','Keep sixteenth-note hats even; in the last bar the kick pattern changes.',
 'Независимые синкопы и устойчивый счёт','Independent syncopations and steady count',['section-funk-phrase']),
 phrase('section-thrash-phrase','metal','Трэш · педальная нота и галоп','Thrash · pedal tone and gallop',100,[thrashA,thrashB],
 'В первом такте восьмые, во втором галопы. Возвращайся к E и сохраняй один пульс.','Eighths in bar one, gallops in bar two. Return to E and keep one pulse.',
 'Бочка следует каждой атаке баса; малый и хай-хэт сохраняют рисунок.','Kick follows every bass attack; snare and hats retain their pattern.',
 'Переключение восьмых на галоп без ускорения','Switch from eighths to gallops without rushing',['section-thrash']),
 phrase('section-thrash-variation','metal','Трэш · короткая скоростная серия','Thrash · short speed burst',105,[thrashA,thrashB,thrashA,thrashC],
 'В последнем такте четыре шестнадцатые на третьей доле, затем галоп. Не меняй темп и не добавляй удары.','In the last bar, play four sixteenths on beat three, then a gallop. Keep tempo and do not add attacks.',
 'Бочка повторяет бас во всех тактах; переходи между восьмыми, галопами и короткой серией.','Kick follows the bass throughout; alternate eighths, gallops and the short burst.',
 'Точный переход между тремя ритмическими рисунками','Accurate transitions between three rhythmic figures',['section-thrash-phrase']),
 phrase('section-death-phrase','metal','Дэт-метал · хроматическая фраза','Death metal · chromatic phrase',85,[deathA,deathB],
 'Хроматические восьмые совпадают с бочкой. Не повторяй малый; держи переход между тактами.','Chromatic eighths match the kick. Do not double the snare; keep the bar transition steady.',
 'Бочка и хай-хэт вместе, малый между ними. Два такта без изменения рисунка.','Kick and hats together, snare between them. Repeat for two bars.',
 'Хроматические восьмые под чередующийся бласт','Chromatic eighths over an alternating blast',['section-death']),
 phrase('section-death-transition','metal','Дэт-метал · бласт и двойная педаль','Death metal · blast and double kick',90,[deathA,deathB,deathDouble,deathEnd],
 'Все четыре такта играй восьмые. В третьем такте бочка переходит на шестнадцатые; не начинай её дублировать.','Play eighths across all four bars. In bar three the kick changes to sixteenths; do not double it.',
 'Два такта чередующегося бласта, затем два такта двойной педали с малым на 2 и 4. Сохраняй темп.','Two bars of alternating blast, then two bars of double kick with snare on 2 and 4. Keep tempo.',
 'Сохранение пульса при смене барабанной фактуры','Maintain pulse through a change in drum texture',['section-death-phrase']),
 phrase('section-prog-phrase','metal','Прогрессивный метал · две группы 3+3+2','Progressive metal · two bars of 3+3+2',85,[progA,progB],
 'Акцентируй начало каждой группы 3+3+2 в обоих тактах. Мелодия меняется, размер 4/4 остаётся.','Accent each 3+3+2 group start in both bars. The melody changes, meter stays 4/4.',
 'Бочка совпадает с акцентами баса; малый на 2 и 4. Повтори рисунок дважды.','Kick matches bass accents; snare on 2 and 4. Repeat for two bars.',
 'Стабильная группировка при изменении нот','Maintain grouping through pitch changes',['section-prog']),
 phrase('section-prog-shift','metal','Прогрессивный метал · 3+3+2 и 2+3+3','Progressive metal · 3+3+2 and 2+3+3',90,[progA,progB,progC,progD],
 'Два такта группировки 3+3+2, затем два такта 2+3+3. Восьмые равны; основной счёт 4/4 не меняется.','Two bars of 3+3+2, then two bars of 2+3+3. Eighths stay even and the 4/4 count does not change.',
 'В первых двух тактах бочка на 1, «и» 2 и 4; в следующих — на 1, 2 и «и» 3. Малый и хай-хэт неизменны.','In the first two bars kick on 1, and of 2, and 4; in the next two on 1, 2 and and of 3. Snare and hats stay fixed.',
 'Смена группировки акцентов в неизменном размере','Change accent grouping without changing meter',['section-prog-phrase'])
];
