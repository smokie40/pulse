import {modeLabel,noteLabel} from '../studio/music-labels.js';
import {freeDrumPart} from './practice-sound.js';
import {barTicks} from '../music/timing';
import {renderMusicArt} from '../studio-notation.js';

export const freeDefaults={bpm:80,beats:4,sub:4,seconds:0,mode:'steady',volume:55,drumVolume:0,masterVolume:100,accompaniment:'groove',sound:'woodblock',countIn:1,subClick:false,audibleBars:2,silentBars:2,ladderStep:5,ladderMax:180,referenceVolume:0};
export const freeModes=['steady','ghost','ladder','burst','morph','accent'];
export function freeModeOptions(sub){return freeModes.filter(m=>m!=='accent'||sub>1);}
export function backingArt(part){
 const w=256,span=barTicks(part.meter),voices=['closed-hat','snare','kick'];
 const names=['HH','SD','BD'];
 return '<svg viewBox="0 0 280 60" aria-hidden="true">'+voices.map((v,i)=>{
 const y=11+i*20;return '<text x="0" y="'+(y+3)+'" fill="currentColor" font-size="9">'+names[i]+'</text><path d="M22 '+y+'H278" stroke="currentColor" opacity=".18"/>'+part.events.filter(e=>e.voice===v).map(e=>'<circle cx="'+(22+(e.tick+span/64)/span*w)+'" cy="'+y+'" r="3" fill="currentColor"/>').join('');
 }).join('')+'</svg>';
}
export function mountFreeWorkspace(doc){
 const root=doc.createElement('main');root.id='free';root.className='workspace free-workspace';root.hidden=true;
 root.innerHTML='<header class="page-intro"><h1 id="freeTitle"></h1></header><div class="free-top"><div class="free-tempo"><div class="tempo"><button id="freeMinus" class="round" aria-label="−">−</button><div class="bpm-box"><input id="freeBpm" type="number" min="30" max="300" inputmode="numeric" aria-label="BPM"><span class="unit">BPM</span></div><button id="freePlus" class="round" aria-label="+">+</button></div><input id="freeRange" type="range" min="30" max="300" aria-label="BPM"></div><div id="freeParams" class="free-params"></div></div><section class="free-section"><h2 id="freeModeTitle"></h2><div id="freeModes" class="free-modes"></div><div id="freeModeSettings"></div></section><section class="free-section"><div class="free-section-head"><h2 id="freeBackingTitle"></h2><button id="freePreview" type="button" class="ensemble-preview" aria-pressed="false"></button></div><div id="freeBacking" class="free-backing"></div><div id="freeMix" class="free-mix"></div></section><div class="free-actions"><p id="freeError" role="alert"></p><button id="freeStart" class="primary"></button></div>';
 return root;
}
export function renderFreeWorkspace({$,cfg,lang,t,onChange,onStart,onChoose,onPreview,onAdjust,previewState='idle'}){
 const l=(ru,en)=>lang==='ru'?ru:en;
 const set=(key,value)=>onChange(key,value);
 $('freeTitle').textContent=t('freePractice');$('freeModeTitle').textContent=t('mode');$('freeBackingTitle').textContent=l('Сопровождение','Accompaniment');
 $('freeBpm').value=cfg.bpm;$('freeRange').value=cfg.bpm;$('freeRange').style.setProperty('--fill',(cfg.bpm-30)/270*100+'%');
 $('freeBpm').onchange=e=>set('bpm',Number(e.target.value));$('freeRange').oninput=e=>{onAdjust();cfg.bpm=Number(e.target.value);$('freeBpm').value=cfg.bpm;$('freeRange').style.setProperty('--fill',(cfg.bpm-30)/270*100+'%');};
 $('freeMinus').onclick=()=>set('bpm',cfg.bpm-1);$('freePlus').onclick=()=>set('bpm',cfg.bpm+1);
 const params={};const variable=['burst','morph'].includes(cfg.mode);const param=(key,title,choices)=>{params[key]={title,choices};const locked=key==='sub'&&variable;return '<div class="free-param"><span id="free-label-'+key+'">'+title+'</span><button type="button" data-free-param="'+key+'" '+(locked?'disabled':'')+' aria-haspopup="dialog" aria-labelledby="free-label-'+key+' free-value-'+key+'"><span id="free-value-'+key+'">'+(locked?l('Меняется автоматически','Changes automatically'):choices.find(([v])=>v===cfg[key])?.[1])+'</span><span aria-hidden="true" class="choice-chevron">⌄</span></button></div>';};
 $('freeParams').innerHTML=param('beats',l('Размер','Meter'),[2,3,4,5,6,7].map(n=>[n,n+'/'+(n===7?8:4)]))+param('sub',l('Сетка','Grid'),[1,2,3,4,6].map(n=>[n,noteLabel(n,lang)]))+param('seconds',t('duration'),[[0,l('Без ограничения','Unlimited')],[60,'1:00'],[120,'2:00'],[300,'5:00'],[600,'10:00'],[1200,'20:00'],[1800,'30:00']])+param('countIn',t('countIn'),[0,1,2].map(v=>[v,String(v)]));
 $('freeParams').querySelectorAll('[data-free-param]').forEach(el=>el.onclick=()=>{const key=el.dataset.freeParam;onChoose(key,params[key].title,params[key].choices);});
 $('freeModes').replaceChildren();
 for(const mode of freeModeOptions(cfg.sub)){
  const b=document.createElement('button');b.type='button';b.className='free-mode';b.dataset.freeMode=mode;b.setAttribute('aria-pressed',String(cfg.mode===mode));b.innerHTML='<span>'+modeLabel(mode,lang)+'</span>'+renderMusicArt(t,mode,{beats:cfg.beats,sub:cfg.sub,audibleBars:cfg.audibleBars,silentBars:cfg.silentBars,clickSub:cfg.subClick});b.onclick=()=>set('mode',mode);$('freeModes').append(b);
 }
 const fields=cfg.mode==='ghost'?[['audibleBars',t('audible'),1,16],['silentBars',t('silent'),1,16]]:cfg.mode==='ladder'?[['ladderStep',t('step'),1,30],['ladderMax',t('ceiling'),30,300]]:[];
 $('freeModeSettings').innerHTML=(cfg.mode==='ghost'?'<span class="free-mode-note">'+l('В тихих тактах отключается и клик, и сопровождение.','Both click and accompaniment stop during silent bars.')+'</span>':'')+fields.map(([k,title,min,max])=>'<label>'+title+' <input type="number" data-free-setting="'+k+'" min="'+min+'" max="'+max+'" value="'+cfg[k]+'"></label>').join('');
 $('freeModeSettings').querySelectorAll('input').forEach(el=>el.onchange=()=>set(el.dataset.freeSetting,Number(el.value)));
 $('freeBacking').replaceChildren();
 for(const [style,label] of [[null,l('Без сопровождения','No backing')],['groove',l('Грув','Groove')],['half-time',l('Брейкдаун','Breakdown')],['double-kick',l('Двойная педаль','Double kick')]]){
  const b=document.createElement('button');b.type='button';b.className='free-backing-choice';b.dataset.freeBacking=style??'off';b.setAttribute('aria-pressed',String((cfg.drumVolume?cfg.accompaniment:null)===style));b.innerHTML='<span>'+label+'</span>'+(style?backingArt(freeDrumPart(cfg.beats,cfg.sub,style)):'<svg viewBox="0 0 280 60" aria-hidden="true"><path d="M24 11H278M24 31H278M24 51H278" stroke="currentColor" opacity=".18" stroke-dasharray="4 4"/><text x="151" y="35" fill="currentColor" opacity=".65" font-size="11" text-anchor="middle">'+l('Барабаны выключены','Drums off')+'</text></svg>');b.onclick=()=>set('backing',style);$('freeBacking').append(b);
 }
 $('freePreview').disabled=!cfg.drumVolume;$('freePreview').onclick=onPreview;$('freePreview').setAttribute('aria-pressed',String(previewState!=='idle'));$('freePreview').textContent=previewState==='loading'?l('Загрузка · отменить','Loading · cancel'):previewState==='playing'?l('■ Остановить','■ Stop'):l('▶ Послушать','▶ Listen');
 $('freeMix').innerHTML='<label>'+l('Метроном','Metronome')+' <input id="freeClickLevel" type="range" min="0" max="100" value="'+cfg.volume+'"><output>'+cfg.volume+'%</output></label><label>'+l('Сопровождение','Backing')+' <input id="freeDrumLevel" type="range" min="'+(cfg.drumVolume?1:0)+'" max="100" '+(!cfg.drumVolume?'disabled':'')+' value="'+cfg.drumVolume+'"><output>'+cfg.drumVolume+'%</output></label><button id="freeSubClick" class="ensemble-option" aria-pressed="'+cfg.subClick+'">'+l('Клик на каждую ноту','Click every note')+'</button>';
 for(const [id,key] of [['freeClickLevel','volume'],['freeDrumLevel','drumVolume']])$(id).oninput=e=>{onAdjust();cfg[key]=Number(e.target.value);e.target.style.setProperty('--fill',cfg[key]+'%');e.target.nextElementSibling.textContent=cfg[key]+'%';$('freeStart').disabled=!cfg.volume&&!cfg.drumVolume;if(key==='drumVolume')$('freeBacking').querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.freeBacking===(cfg.drumVolume?cfg.accompaniment:'off'))));};
 for(const [id,key] of [['freeClickLevel','volume'],['freeDrumLevel','drumVolume']])$(id).style.setProperty('--fill',cfg[key]+'%');
 $('freeSubClick').onclick=()=>set('subClick',!cfg.subClick);
 $('freeStart').textContent=l('Начать играть','Start playing');$('freeStart').onclick=onStart;$('freeStart').disabled=!cfg.volume&&!cfg.drumVolume;
}
