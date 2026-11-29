// User-facing musical terminology shared by both workspaces.
const modes={steady:['Ровный пульс','Steady pulse'],ghost:['Клик и тишина','Click and silence'],ladder:['Ускорение','Tempo ladder'],burst:['Скоростные отрезки','Speed bursts'],morph:['Смена деления','Rhythm changes'],accent:['Сдвиг акцента','Moving accent'],adaptive:['Адаптивный темп','Adaptive tempo']};
const notes={1:['Четверти','Quarters'],2:['Восьмые','Eighths'],3:['Триоли','Triplets'],4:['16-е','16ths'],5:['Квинтоли','Quintuplets'],6:['Секстоли','Sextuplets'],8:['32-е','32nds']};
export const modeLabel=(mode,lang)=>modes[mode]?.[lang==='ru'?0:1]??mode;
const eighthPulse={1:['Восьмые','Eighths'],2:['16-е','16ths'],3:['Триоли 16-х','16th-note triplets'],4:['32-е','32nds'],6:['Секстоли 32-х','32nd-note sextuplets']};
export const noteLabel=(sub,lang,beats=4)=>(beats===7?eighthPulse:notes)[sub]?.[lang==='ru'?0:1]??'—';
export const gridLabel=(sub,lang,beats=4)=>(lang==='ru'?'Деление доли: ':'Beat subdivision: ')+noteLabel(sub,lang,beats);
