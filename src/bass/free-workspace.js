import {mixerChannel,bindMixerChannel} from '../studio/mixer-view.js';
import {modeLabel,noteLabel} from '../studio/music-labels.js';
import {freeDrumPart,drumPartFor} from './practice-sound.js';
import {barTicks} from '../music/timing';
import {renderMusicArt} from '../studio-notation.js';

export const freeDefaults={bpm:80,beats:4,sub:4,seconds:0,mode:'steady',volume:55,drumVolume:65,drumEnabled:false,masterVolume:100,accompaniment:'groove',sound:'woodblock',countIn:1,subClick:false,audibleBars:2,silentBars:2,ladderStep:5,ladderMax:180,referenceVolume:0,exerciseId:null,bassBank:'bass-pick'};
export const freeModes=['steady','ghost','ladder','burst','morph','accent'];
const modeDescriptions={
 steady:['Играй в постоянном темпе.','Play at a constant tempo.'],
 ghost:['Сохраняй пульс, когда клик исчезает.','Keep the pulse when the click drops out.'],
 ladder:['Темп постепенно увеличивается.','Gradually increase the tempo.'],
 burst:['Чередуй восьмые и шестнадцатые.','Alternate eighths and sixteenths.'],
 morph:['Меняй деление доли без смены темпа.','Change subdivisions at a fixed tempo.'],
 accent:['Акцент смещается на следующую часть доли.','Move the accent to the next subdivision.']
};
const backingDescriptions={
 off:['Играй без барабанного сопровождения.','Play without drum accompaniment.'],
 groove:['Основной грув с бочкой и малым барабаном.','Basic kick and snare groove.'],
 lock:['Бочка повторяет атаки баса.','Kick follows bass attacks.'],
 'half-time':['Ощущение темпа вдвое медленнее.','Feel the pulse in half time.'],
 'double-kick':['Рисунок с частыми ударами бочки.','Pattern with rapid kick hits.']
};
const choiceCopy=(title,description)=>'<span class="free-choice-title">'+title+'</span><small class="free-choice-description">'+description+'</small>';
export function freeModeOptions(sub){return freeModes.filter(m=>m!=='accent'||sub>1);}
export function backingArt(part){
 const w=256,span=barTicks(part.meter),voices=['closed-hat','snare','kick'];
 const names=['HH','SD','BD'];
 return '<svg viewBox="0 0 280 60" aria-hidden="true">'+voices.map((v,i)=>{
 const y=11+i*20;return '<text x="0" y="'+(y+3)+'" fill="currentColor" font-size="11">'+names[i]+'</text><path d="M22 '+y+'H278" stroke="currentColor" opacity=".18"/>'+part.events.filter(e=>e.voice===v&&e.tick<span).map(e=>'<circle cx="'+(22+(e.tick+span/64)/span*w)+'" cy="'+y+'" r="3.5" fill="currentColor"/>').join('');
 }).join('')+'</svg>';
}
export function mountFreeWorkspace(doc){
 const root=doc.createElement('main');root.id='free';root.className='workspace free-workspace';root.hidden=true;
 root.innerHTML='<header class="page-intro"><h1 id="freeTitle"></h1><div class="free-material-select"><h2 id="freeMaterialTitle"></h2><div class="ensemble-options"><button id="freeOwn" class="ensemble-option" type="button"></button><button id="freePattern" class="ensemble-option" type="button"></button></div></div></header><div class="free-top"><div class="free-tempo"><div class="tempo"><button id="freeMinus" class="round" aria-label="−">−</button><div class="bpm-box"><input id="freeBpm" type="number" min="30" max="300" inputmode="numeric" aria-label="BPM"><span class="unit">BPM</span></div><button id="freePlus" class="round" aria-label="+">+</button></div><input id="freeRange" type="range" min="30" max="300" aria-label="BPM"></div><div id="freeParams" class="free-params"></div><div class="free-actions"><p id="freeError" role="alert"></p><div class="workspace-action-buttons"><button id="freePreview" type="button" class="ensemble-preview" aria-pressed="false"></button><button id="freeStart" class="primary"></button></div></div></div><section class="free-material"><div id="freePatternDetail" hidden><div class="free-pattern-heading"><strong id="freePatternName"></strong><button id="freePatternChange" class="ensemble-preview" type="button"></button></div><div class="staff-container" id="freePatternScore"></div><p id="freePatternHint" class="subtle"></p></div></section><section class="free-section"><h2 id="freeModeTitle"></h2><div id="freeModes" class="free-modes"></div><div id="freeModeSettings"></div></section><section class="free-section"><div class="free-section-head"><h2 id="freeBackingTitle"></h2><button id="freeBackingOff" type="button" class="free-sub-switch" data-free-backing="off" aria-pressed="false"></button></div><div id="freeBacking" class="free-backing"></div><p id="freeBackingLegend" class="free-backing-legend"></p><section class="free-sound"><h2 id="freeSoundTitle"></h2><div id="freeMix" class="free-mix"></div></section></section>';
 return root;
}
export function renderFreeWorkspace({$,cfg,exercise,strings,lang,t,onMaterial,onOwn,supportsMode,onChange,onStart,onChoose,onPreview,onAdjust,onPersist=()=>{},previewState='idle'}){
 const l=(ru,en)=>lang==='ru'?ru:en;
 const set=(key,value)=>onChange(key,value);
 $('freeTitle').textContent=t('freePractice');$('freeMaterialTitle').textContent=l('Что играть','What to play');$('freeOwn').textContent=l('Своя партия','Own part');$('freePattern').textContent=l('Готовый рисунок','Ready-made pattern');$('freeOwn').setAttribute('aria-pressed',String(!exercise));$('freePattern').setAttribute('aria-pressed',String(!!exercise));$('freeOwn').onclick=onOwn;$('freePattern').onclick=onMaterial;$('freePatternDetail').hidden=!exercise;if(exercise){$('freePatternName').textContent=exercise[lang];$('freePatternHint').textContent=l('Цифры — лады · × — пауза · — — продолжение ноты','Numbers = frets · × = rest · — = sustain')+(exercise.accents?.length?l(' · > — сильная атака',' · > = stronger attack'):'');$('freePatternChange').hidden=true;$('freePatternChange').textContent=l('Выбрать другой','Change pattern');$('freePatternChange').onclick=onMaterial;}$('freeModeTitle').textContent=t('mode');$('freeBackingTitle').textContent=exercise?.chords?l('Барабаны и аккорды','Drums and chords'):l('Барабанное сопровождение','Drum accompaniment');$('freeSoundTitle').textContent=l('Звук','Sound');$('freeBackingOff').innerHTML='<span>'+(cfg.drumEnabled?l('Включено','On'):l('Выключено','Off'))+'</span><i aria-hidden="true"></i>';$('freeBackingOff').setAttribute('aria-pressed',String(cfg.drumEnabled));$('freeBackingOff').setAttribute('aria-label',$('freeBackingTitle').textContent);$('freeBackingOff').onclick=()=>set('backing',cfg.drumEnabled?null:(!exercise&&cfg.accompaniment==='lock'?'groove':cfg.accompaniment));$('freeBackingLegend').textContent=l('HH — хай-хэт · SD — малый барабан · BD — бочка','HH — hi-hat · SD — snare · BD — kick');
 $('freeBpm').value=cfg.bpm;$('freeRange').value=cfg.bpm;$('freeRange').style.setProperty('--fill',(cfg.bpm-30)/270*100+'%');
 $('freeBpm').onchange=e=>set('bpm',Number(e.target.value));$('freeRange').oninput=e=>{onAdjust();cfg.bpm=Number(e.target.value);onPersist();$('freeBpm').value=cfg.bpm;$('freeRange').style.setProperty('--fill',(cfg.bpm-30)/270*100+'%');};
 $('freeMinus').onclick=()=>set('bpm',cfg.bpm-1);$('freePlus').onclick=()=>set('bpm',cfg.bpm+1);
 const params={};const variable=['burst','morph'].includes(cfg.mode);const param=(key,title,choices)=>{params[key]={title,choices};const locked=key==='sub'&&(variable||!!exercise)||key==='beats'&&!!exercise;return '<div class="free-param"><span id="free-label-'+key+'">'+title+'</span><button type="button" data-free-param="'+key+'" '+(locked?'disabled':'')+' aria-haspopup="dialog" aria-labelledby="free-label-'+key+' free-value-'+key+'"><span id="free-value-'+key+'">'+(key==='sub'&&variable?l('Меняется автоматически','Changes automatically'):choices.find(([v])=>v===cfg[key])?.[1])+'</span><span aria-hidden="true" class="choice-chevron"></span></button></div>';};
 $('freeParams').innerHTML=param('beats',l('Размер','Meter'),[2,3,4,5,6,7].map(n=>[n,n+'/'+(n===7?8:4)]))+param('sub',l('Деление доли','Beat subdivision'),[1,2,3,4,6].map(n=>[n,noteLabel(n,lang,cfg.beats)]))+param('seconds',t('duration'),[[0,l('Без ограничения','Unlimited')],[60,'1:00'],[120,'2:00'],[300,'5:00'],[600,'10:00'],[1200,'20:00'],[1800,'30:00']])+param('countIn',t('countIn'),[0,1,2].map(v=>[v,String(v)]));
 $('freeParams').querySelectorAll('[data-free-param]').forEach(el=>el.onclick=()=>{const key=el.dataset.freeParam;onChoose(key,params[key].title,params[key].choices);});
 $('freeModes').replaceChildren();
 for(const mode of freeModeOptions(cfg.sub).filter(m=>!exercise||supportsMode(exercise,m))){
  const b=document.createElement('button');b.type='button';b.className='free-mode';b.dataset.freeMode=mode;b.setAttribute('aria-pressed',String(cfg.mode===mode));b.innerHTML=choiceCopy(modeLabel(mode,lang),modeDescriptions[mode][lang==='ru'?0:1])+'<span class="free-choice-art">'+renderMusicArt(t,mode,{beats:cfg.beats,sub:cfg.sub,audibleBars:cfg.audibleBars,silentBars:cfg.silentBars,clickSub:cfg.subClick,compactGhost:true,subdivisionLabels:lang==='ru'?{2:'8-е',3:'Триоли',4:'16-е',6:'Секстоли'}:{2:'8ths',3:'Triplets',4:'16ths',6:'Sextuplets'}})+'</span>';b.onclick=()=>set('mode',mode);$('freeModes').append(b);
 }
 const fields=cfg.mode==='ghost'?[['audibleBars',t('audible'),1,16],['silentBars',t('silent'),1,16]]:cfg.mode==='ladder'?[['ladderStep',t('step'),1,30],['ladderMax',t('ceiling'),30,300]]:[];
 $('freeModeSettings').hidden=!fields.length;
 $('freeModeSettings').innerHTML=fields.length?'<strong class="free-mode-settings-title">'+modeLabel(cfg.mode,lang)+'</strong><div class="free-mode-fields">'+fields.map(([k,title,min,max])=>'<label>'+title+' <input type="number" data-free-setting="'+k+'" min="'+min+'" max="'+max+'" value="'+cfg[k]+'"></label>').join('')+'</div>'+(cfg.mode==='ghost'?'<span class="free-mode-note">'+l('В тихих тактах все партии замолкают.','All audio layers stop in silent bars.')+'</span>':''):'';

 $('freeModeSettings').querySelectorAll('input').forEach(el=>el.onchange=()=>set(el.dataset.freeSetting,Number(el.value)));
 $('freeBacking').replaceChildren();
 for(const [style,label] of [['groove',l('Грув','Groove')],...(exercise?[['lock',l('Бочка с басом','Kick follows bass')]]:[]),['half-time',l('Брейкдаун','Breakdown')],['double-kick',l('Двойная педаль','Double kick')]]){
  const b=document.createElement('button');b.type='button';b.className='free-backing-choice';b.dataset.freeBacking=style;b.setAttribute('aria-pressed',String(cfg.drumEnabled&&cfg.accompaniment===style));b.innerHTML=choiceCopy(label,backingDescriptions[style][lang==='ru'?0:1])+'<span class="free-choice-art">'+backingArt(exercise?drumPartFor(exercise,strings,cfg.mode,0,variable?2:cfg.sub,style):freeDrumPart(cfg.beats,cfg.sub,style))+'</span>';b.onclick=()=>set('backing',style);$('freeBacking').append(b);
 }
 const refreshActions=()=>{const audible=!!((cfg.drumEnabled&&cfg.drumVolume)||cfg.referenceVolume);$('freePreview').disabled=!audible;$('freePreview').title=audible?l('Послушать','Listen'):(cfg.drumEnabled||exercise?l('Увеличьте громкость образца или сопровождения','Raise the reference or accompaniment volume'):l('Включите барабаны или басовый образец','Enable drums or the bass reference'));$('freeStart').disabled=!cfg.volume&&!audible&&!exercise;};refreshActions();$('freePreview').onclick=onPreview;$('freePreview').setAttribute('aria-pressed',String(previewState!=='idle'));$('freePreview').textContent=previewState==='loading'?l('Загрузка · отменить','Loading · cancel'):previewState==='playing'?l('■ Остановить','■ Stop'):l('▶ Послушать','▶ Listen');
 const channel=(markup,extra='')=>'<div class="free-mix-channel">'+markup+extra+'</div>';
 const subdivision='<button id="freeSubClick" type="button" class="free-sub-switch" aria-pressed="'+cfg.subClick+'"><span>'+l('Клик по сетке','Click on grid')+'</span><i aria-hidden="true"></i></button>';
 $('freeMix').innerHTML='<div class="mix-channels">'+channel(mixerChannel('freeClickLevel',l('Метроном','Metronome'),cfg.volume),subdivision)+channel(mixerChannel('freeDrumLevel',exercise?.chords?l('Барабаны + аккорды','Drums + chords'):l('Барабаны','Drums'),cfg.drumVolume,{disabled:!cfg.drumEnabled}))+(exercise?channel(mixerChannel('freeReferenceLevel',l('Бас-гитара','Bass guitar'),cfg.referenceVolume)):'')+'</div>';
 for(const [id,key] of [['freeClickLevel','volume'],['freeDrumLevel','drumVolume'],...(exercise?[['freeReferenceLevel','referenceVolume']]:[])])bindMixerChannel($(id),value=>{onAdjust();cfg[key]=value;onPersist();refreshActions();});
 $('freeSubClick').onclick=()=>set('subClick',!cfg.subClick);
 $('freeStart').textContent=l('Начать играть','Start playing');$('freeStart').onclick=onStart;$('freeStart').disabled=!cfg.volume&&!(cfg.drumEnabled&&cfg.drumVolume)&&!cfg.referenceVolume&&!exercise;
}
