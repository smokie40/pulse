import {phraseMaterial} from './rhythm-section-phrases.js';
// Original short style studies. All positions refer to the same 4/4 sixteenth grid.
// Written durations, accents and kit hits are data, not separate timing engines.
const eighthHats=[0,2,4,6,8,10,12,14];
const all=Array.from({length:16},(_,i)=>i);
const make=(id,group,ru,en,bpm,attacks,holds,accents,kick,snare,hat,ruHint,enHint,drumRu,drumEn,focusRu,focusEn,prerequisites)=>{
 const notes=Array(16).fill(null);
 for(const [slot,string,fret] of attacks)notes[slot]={string,fret};
 return {id,group,ru,en,bpm,sub:4,beats:4,notes,holds,accents,backing:'groove',kit:{kick,snare,hat},ruHint,enHint,drumCue:[drumRu,drumEn],focus:[focusRu,focusEn],prerequisites};
};
export const styleMaterial=[
 make('section-rock','groove','Рок · опора на бочку','Rock · kick anchors',85,
 [[0,0,0],[2,0,0],[4,0,3],[6,0,3],[8,0,5],[10,0,5],[12,1,2],[14,0,0]],
 [1,3,5,7,9,11,13,15],[],[0,6,8,14],[4,12],eighthHats,
 'Играй ровные восьмые. Совпадай с бочкой на 1, «и» 2, 3 и «и» 4, не усиливая остальные атаки без необходимости.',
 'Play even eighths. Match the kick on 1, the and of 2, 3 and the and of 4; keep the other attacks even.',
 'Бочка на 1, «и» 2, 3 и «и» 4. Малый на 2 и 4, хай-хэт восьмыми. Не копируй остальные ноты баса.',
 'Kick on 1, the and of 2, 3 and the and of 4. Snare on 2 and 4, eighth-note hats. Do not copy the remaining bass notes.',
 'Ровные восьмые и выборочное совпадение с бочкой','Even eighths and selective kick alignment',['eighths','kick-complement']),
 make('section-funk','groove','Фанк · синкопы и паузы','Funk · syncopation and space',75,
 [[0,0,5],[3,2,7],[6,0,5],[10,1,3],[11,1,5],[14,0,5]],
 [1,7,15],[3,11],[0,3,8,11,14],[4,12],all,
 'Сохраняй короткие ноты и паузы. Акцентируй октаву на последней шестнадцатой первой доли и ноту на последней шестнадцатой третьей. Не добавляй атаку под бочку на третьей доле.',
 'Keep short notes and rests. Accent the octave on the last sixteenth of beat one and the note on the last sixteenth of beat three. Do not add an attack on beat three.',
 'Хай-хэт шестнадцатыми, акцент на долях; малый на 2 и 4. Бочка на третьей доле звучит без баса, бас на «и» второй и третьей звучит без бочки.',
 'Sixteenth-note hats, accent the beats; snare on 2 and 4. Kick on beat three stands alone; bass on the and of two and three stands alone.',
 'Различать общие и независимые синкопы, оставлять паузы','Distinguish shared and independent syncopations; preserve rests',['syncopation','staccato']),
 make('section-thrash','metal','Трэш · восьмые и серии','Thrash · eighths and bursts',105,
 [[0,0,0],[2,0,0],[4,0,3],[6,0,0],[8,0,0],[9,0,0],[10,0,3],[11,0,0],[12,0,5],[14,0,3],[15,0,0]],
 [1,3,5,7,13],[0,4,8,12],[0,2,4,6,8,9,10,11,12,14,15],[4,12],eighthHats,
 'Первые две доли восьмыми, третья шестнадцатыми, четвёртая — восьмая и две шестнадцатые. Все атаки совпадают с бочкой. Не ускоряй переход к серии.',
 'First two beats are eighths, third beat sixteenths, fourth beat an eighth and two sixteenths. Every attack aligns with the kick. Do not rush the burst.',
 'Повтори рисунок баса ногами; малый на 2 и 4, хай-хэт восьмыми. В третьей доле переходи к четырём шестнадцатым без изменения пульса.',
 'Match the bass with the kick; snare on 2 and 4, eighth-note hats. Move to four sixteenths on beat three without changing the pulse.',
 'Переход между восьмыми и короткими сериями в едином пульсе','Transition between eighths and bursts at a steady pulse',['gallop-riff','bursts']),
 make('section-death','metal','Дэт-метал · бласт-бит','Death metal · alternating blast',90,
 [[0,0,0],[2,0,1],[4,0,3],[6,0,2],[8,0,0],[10,0,3],[12,1,2],[14,0,1]],
 [1,3,5,7,9,11,13,15],[0,8],eighthHats,[1,3,5,7,9,11,13,15],eighthHats,
 'Играй восьмыми под чередование бочки и малого шестнадцатыми. Атаки совпадают с бочкой, не дублируй малый. Сохраняй чистую смену ладов.',
 'Play eighths against alternating sixteenth-note kick and snare. Align with the kick; do not double the snare. Keep fret changes clean.',
 'Бочка и хай-хэт на чётных позициях сетки, малый между ними. Начни медленно; не превращай чередование в одновременные удары.',
 'Kick and hats on the even grid positions, snare between them. Begin slowly; keep the hits alternating rather than simultaneous.',
 'Сохранять восьмые на фоне чередующегося бласт-бита','Keep eighths steady over an alternating blast',['eighths','pedal-riff']),
 make('section-prog','metal','Прогрессивный метал · 3+3+2','Progressive metal · 3+3+2',90,
 [[0,0,0],[2,0,0],[4,0,3],[6,0,5],[8,0,5],[10,1,2],[12,0,3],[14,0,0]],
 [1,3,5,7,9,11,13,15],[0,6,12],[0,6,12],[4,12],eighthHats,
 'Восемь восьмых в 4/4, акценты 3+3+2. Совмещай начала групп с бочкой; остальные ноты ровные, малый не меняет размер.',
 'Eight eighths in 4/4, accents grouped 3+3+2. Align group starts with the kick; keep other notes even and follow the unchanged meter.',
 'Бочка на началах групп 3+3+2, малый на 2 и 4, хай-хэт восьмыми. Удерживай обычный счёт 4/4.',
 'Kick at 3+3+2 group starts, snare on 2 and 4, eighth-note hats. Keep the usual 4/4 count.',
 'Сочетать группировку 3+3+2 с неизменным бэкбитом 4/4','Combine 3+3+2 grouping with an unchanged 4/4 backbeat',['metal-accent-riff','eighths'])
];
styleMaterial.push(...phraseMaterial);
