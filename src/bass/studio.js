import {renderThemeToggle} from '../studio/theme.js';
import {mixerChannel,bindMixerChannel} from '../studio/mixer-view.js';
import {modeLabel,noteLabel,gridLabel} from '../studio/music-labels.js';
import {freeDefaults,freeModeOptions,renderFreeWorkspace} from './free-workspace.js';
import {freeDrumPart} from './practice-sound.js';
import {makeLesson,restoreLesson,advanceLesson,lessonDraft,lessonCriterion,lessonOptions,currentApproach,remainingLessonSeconds,lessonDecision,retryLesson,deferLesson} from './lesson.js';
import {createBassProgress} from './progress-view.js';
import {lessonArt,renderLesson,renderSkillProgress} from './lesson-view.js';
import {drumPartFor,drumPositions} from './practice-sound.js';
import {routeProgress} from './routes.js';
import {difficultyOptions,difficultyAction} from './learning-blocks.js';
import {createBassPreview,supportsPreview} from './sound-preview.js';
import {bassMaterial} from './material.js';
import {repeatedNote,supportsMode,reviewCriteria,primaryReview,nextTempo,modeInstruction,practiceTempo,techniqueCue} from './pedagogy.js';
import {mountBassWorkspace} from './workspace-template.js';
import {rememberInstrument,instrumentUrl,renderInstrument,bindInstrument,setInstrumentDisabled} from '../studio/instrument-nav.js';
import {createScreenAids} from '../studio/play-controls.js';
import {createDialog} from '../studio/dialog.js';
import {createBrowserNavigation} from '../studio/browser-navigation.js';
import {notesIcon} from '../studio-notation.js';
import {translations} from '../studio-i18n.js';
import {translate} from '../i18n';
import {groups,exercisesFor,tunings,getExercise} from './catalog.js';
import {createClock} from './clock.js';
mountBassWorkspace();
const $=id=>document.getElementById(id);
const words={
 ru:{training:'Тренировки',freePractice:'Свободная практика',progress:'Прогресс',trainingIntro:'Выбери направление. Repett предложит упражнение с учётом твоей последней самооценки.',mode:'Режим',steady:'Ровный пульс',ghost:'Клик и тишина',ladder:'Ускорение',accent:'Сдвиг акцента',burst:'Скоростные отрезки',morph:'Смена деления',burstHint:'Два такта восьмыми, два такта шестнадцатыми. На выбранной струне.',morphHint:'Каждые два такта: восьмые, триоли, шестнадцатые, секстоли. На выбранной струне.',sound:'Звук метронома',countIn:'Отсчёт',audible:'Тактов со звуком',silent:'Тактов без звука',step:'Шаг BPM',ceiling:'Предельный BPM',unlimited:'Без ограничения',elapsed:'Время',fullscreen:'Полный экран',restart:'Сначала',pause:'Пауза',resume:'Продолжить',paused:'Пауза',silentCue:'Продолжай играть без клика',wakeOn:'Экран не гаснет',wakeOff:'Удержание экрана не активно',strings:'Инструмент',four:'4 струны · EADG',five:'5 струн · BEADG',bass:'Бас-гитара',drums:'Барабаны',title:'Упражнения для баса',intro:'Выбери навык, настрой темп и играй под метроном.',library:'Упражнения',legend:'Цифры — лады · × — пауза · — — продолжение ноты · строй',duration:'Длительность',volume:'Громкость',subClick:'Клик на каждую ноту',start:'Начать упражнение',practice:'Практика',stop:'Завершить',remaining:'Осталось',result:'Упражнение завершено',how:'Как получилось?',self:'Repett не анализировал звук. Оцени чистоту и устойчивость самостоятельно.',clean:'Чисто и уверенно',okay:'Есть ошибки',hard:'Слишком сложно',retry:'Повторить',back:'К упражнениям',history:'Последние занятия',empty:'Пока нет занятий.',unrated:'Без оценки',recommend:'Темп следующей попытки:',saved:'Оценка сохранена.',count:'Вступление',audioError:'Не удалось запустить звук. Попробуй ещё раз.',storageError:'История доступна только до закрытия страницы.',sessions:'занятий',minutes:'мин',choose:'Выбрать упражнение',cancelled:'Упражнение остановлено'},
 en:{training:'Training',freePractice:'Free practice',progress:'Progress',trainingIntro:'Choose a skill. Repett suggests an exercise using your latest self-rating.',mode:'Mode',steady:'Steady playing',ghost:'Ghost click',ladder:'Tempo ladder',accent:'Moving accent',burst:'Speed bursts',morph:'Rhythm morph',burstHint:'Two bars of eighths, two of sixteenths, on the selected string.',morphHint:'Every two bars: eighths, triplets, sixteenths, sextuplets, on the selected string.',sound:'Metronome sound',countIn:'Count-in bars',audible:'Audible bars',silent:'Silent bars',step:'BPM step',ceiling:'Maximum BPM',unlimited:'Unlimited',elapsed:'Elapsed',fullscreen:'Fullscreen',restart:'Restart',pause:'Pause',resume:'Resume',paused:'Paused',silentCue:'Keep playing without the click',wakeOn:'Screen stays awake',wakeOff:'Screen wake lock inactive',strings:'Instrument',four:'4 strings · EADG',five:'5 strings · BEADG',bass:'Bass guitar',drums:'Drums',title:'Bass exercises',intro:'Choose a skill, set the tempo and play with the metronome.',library:'Exercises',legend:'Numbers = frets · × = rest · — = sustain · tuning',duration:'Duration',volume:'Volume',subClick:'Subdivision click',start:'Start exercise',practice:'Practice',stop:'Finish',remaining:'Remaining',result:'Exercise completed',how:'How did it go?',self:'Repett did not analyze your sound. Rate your own clarity and consistency.',clean:'Clean and confident',okay:'Some mistakes',hard:'Too difficult',retry:'Repeat',back:'Exercises',history:'Recent sessions',empty:'No sessions yet.',unrated:'Not rated',recommend:'Next attempt tempo:',saved:'Rating saved.',count:'Count-in',audioError:'Could not start audio. Please try again.',storageError:'History is available only until the page closes.',sessions:'sessions',minutes:'min',choose:'Choose exercise',cancelled:'Exercise stopped'}
};

const key='pulse.bass.history.v1';let storageFailed=false;
const instrumentKey='pulse.bass.strings.v1';
function readStrings(){const v=new URLSearchParams(location.search).get('instrument');if(v==='bass4'||v==='bass5')return v==='bass5'?5:4;try{return localStorage.getItem(instrumentKey)==='5'?5:4;}catch{return 4;}}
function readHistory(){try{const parsed=JSON.parse(localStorage.getItem(key)||'[]');return Array.isArray(parsed)?parsed.filter(x=>x&&typeof x.id==='string'&&(x.strings===undefined||x.strings===4||x.strings===5)&&(x.kind==='free'&&x.exercise===null||exercisesFor(x.strings??4).some(e=>e.id===x.exercise))&&Number.isFinite(x.bpm)&&x.bpm>=30&&x.bpm<=300&&Number.isFinite(x.seconds)&&x.seconds>0&&x.seconds<=86400&&Number.isFinite(x.at)&&Number.isFinite(new Date(x.at).getTime())&&[null,'clean','okay','hard'].includes(x.rating)).slice(0,200).map(x=>({...x,strings:x.strings??4})):[];}catch{storageFailed=true;return [];}}
let strings=readStrings(),history=readHistory(),lang=new URLSearchParams(location.search).get('lang')==='en'?'en':'ru',exercise=exercisesFor(strings)[0],session=null,lastResult=null,starting=false,screen='training',lastStep=-2;
const t=k=>words[lang][k]??translations[lang][k]??translate(lang,k),name=e=>e[lang],hint=e=>e[lang+'Hint'],group=e=>groups[e.group][lang==='ru'?0:1];
function save(){try{localStorage.setItem(key,JSON.stringify(history));}catch{storageFailed=true;}renderHistory();}
function editTempo(value){const bpm=setTempo(value);if(guided&&checkpoint?.version>=4)storeLesson({...checkpoint,retryBpm:bpm});return bpm;}
function setTempo(value){preview?.stop();const parsed=Number(value),bpm=Math.max(30,Math.min(300,Math.round(Number.isFinite(parsed)&&value!==''?parsed:exercise.bpm)));$('bpm').value=bpm;$('bpmRange').value=bpm;$('bpmRange').style.setProperty('--fill',((bpm-30)/270*100)+'%');return bpm;}

let browserNav=null;
const {open:dialog,close:closeDialog}=createDialog($,{onOpen:()=>browserNav?.modalOpened(),onClose:()=>browserNav?.modalClosed()});
let backingPreviewState='idle';
const backingPreview=createClock(({step,sub,bar})=>{if(backingPreviewState==='loading')setBackingPreviewState('playing');const e=freeExercise();if(!e||screen!=='free'||step<0)return;const mode=previewMode();const score=$('freePatternScore');if(score.dataset.previewSub!==String(sub)||mode==='accent'&&score.dataset.previewBar!==String(bar)){renderTab('freePatternScore',e,bar,sub,mode,freeConfig);score.dataset.previewSub=sub;score.dataset.previewBar=bar;}score.querySelectorAll('.active').forEach(n=>n.classList.remove('active'));score.querySelectorAll('[data-step="'+step+'"]').forEach(n=>n.classList.add('active'));},()=>setBackingPreviewState('idle'),()=>{setBackingPreviewState('idle');if(screen==='free')$('freeError').textContent=labels('Не удалось загрузить образец. Попробуй ещё раз.','Could not load the preview. Try again.');});
const previewMode=()=>['accent','burst','morph'].includes(freeConfig.mode)?freeConfig.mode:'steady';
function setBackingPreviewState(state){backingPreviewState=state;if(state==='idle'&&screen==='free'){const e=freeExercise();if(e){const score=$('freePatternScore');delete score.dataset.previewSub;delete score.dataset.previewBar;renderTab('freePatternScore',e,0,variableMode(freeConfig.mode)?2:e.sub,freeConfig.mode,freeConfig);}}const b=$('freePreview');b.setAttribute('aria-pressed',String(state!=='idle'));b.textContent=state==='loading'?labels('Загрузка · отменить','Loading · cancel'):state==='playing'?labels('■ Остановить','■ Stop'):labels('▶ Послушать','▶ Listen');}
function stopBackingPreview(){if(backingPreviewState!=='idle'){backingPreview.stop();setBackingPreviewState('idle');}}
async function auditionBacking(){if(backingPreviewState!=='idle'){stopBackingPreview();return;}if(screen!=='free'||(!(freeConfig.drumEnabled&&freeConfig.drumVolume)&&!freeConfig.referenceVolume)||starting||session)return;$('freeError').textContent='';setBackingPreviewState('loading');const cfg={...freeConfig,drumVolume:freeConfig.drumEnabled?freeConfig.drumVolume:0,accompanimentEnabled:freeConfig.drumEnabled,exercise:freeExercise(),strings,mode:previewMode(),volume:0,countIn:0,masterVolume:100,seconds:Math.max(4,Math.min(18,freeConfig.beats*120/freeConfig.bpm))};await backingPreview.start(cfg,loading=>{if(loading&&backingPreviewState!=='idle')setBackingPreviewState('loading');});}
let preview=null,previewState='idle',previewBar=-1,previewSub=-1,previewStep=-1;
let guided=null,freePractice=null,draft=null,completedLesson=null;
const lessonKey='pulse.bass.lesson.v1.'+strings;
let checkpoint=null;try{checkpoint=restoreLesson(JSON.parse(localStorage.getItem(lessonKey)||'null'),strings);}catch{}
function storeLesson(value){checkpoint=value;try{if(value)localStorage.setItem(lessonKey,JSON.stringify(value));else localStorage.removeItem(lessonKey);}catch{storageFailed=true;}}
function restoreDraft(plan){return Object.fromEntries(['route','strings','minutes','focus','bpm','bank','version','stageTempos','block'].filter(k=>plan[k]!==undefined).map(k=>[k,plan[k]]));}
const freeConfig={...freeDefaults};
let freeOwnRhythm=null;
const freeStorageKey='pulse.bass.free.v1.'+strings;
function readFreeSettings(){
 try{
  const stored=JSON.parse(localStorage.getItem(freeStorageKey)||'null');
  if(!stored||typeof stored!=='object')return;
  const raw=stored.config??{},c={...freeDefaults};
  const ranges={bpm:[30,300],volume:[0,100],drumVolume:[0,100],referenceVolume:[0,100],masterVolume:[0,100],audibleBars:[1,16],silentBars:[1,16],ladderStep:[1,30],ladderMax:[30,300]};
  for(const [k,[min,max]] of Object.entries(ranges))if(Number.isFinite(raw[k]))c[k]=Math.max(min,Math.min(max,Math.round(raw[k])));
  for(const [k,allowed] of Object.entries({beats:[2,3,4,5,6,7],sub:[1,2,3,4,6],seconds:[0,60,120,300,600,1200,1800],countIn:[0,1,2],accompaniment:['groove','lock','half-time','double-kick'],bassBank:['bass-pick','bass-finger'],sound:['woodblock','studioStick','rimshot','claves','softBlock','electronic','reference']}))if(allowed.includes(raw[k]))c[k]=raw[k];
  for(const k of ['subClick','drumEnabled'])if(typeof raw[k]==='boolean')c[k]=raw[k];
  const e=exercisesFor(strings).find(e=>e.id===raw.exerciseId);
  if(e){c.exerciseId=e.id;c.beats=e.beats;c.sub=e.sub;}
  else {c.referenceVolume=0;if(c.accompaniment==='lock')c.accompaniment='groove';}
  if(freeModeOptions(c.sub).includes(raw.mode)&&(!e||supportsMode(e,raw.mode)))c.mode=raw.mode;
  const own=stored.own;
  if(e&&own&&[2,3,4,5,6,7].includes(own.beats)&&[1,2,3,4,6].includes(own.sub)&&freeModeOptions(own.sub).includes(own.mode)&&Number.isFinite(own.bpm)&&own.bpm>=30&&own.bpm<=300)freeOwnRhythm={beats:own.beats,sub:own.sub,mode:own.mode,bpm:Math.round(own.bpm)};
  Object.assign(freeConfig,c);
 }catch{}
}
function saveFreeSettings(){try{localStorage.setItem(freeStorageKey,JSON.stringify({config:freeConfig,own:freeOwnRhythm}));}catch{storageFailed=true;}}
readFreeSettings();
const freeExercise=()=>freeConfig.exerciseId?list().find(e=>e.id===freeConfig.exerciseId)??null:null;
function selectFreeMaterial(id){stopBackingPreview();const e=list().find(x=>x.id===id);if(e){if(!freeExercise())freeOwnRhythm={beats:freeConfig.beats,sub:freeConfig.sub,mode:freeConfig.mode,bpm:freeConfig.bpm};Object.assign(freeConfig,{exerciseId:e.id,beats:e.beats,sub:e.sub,bpm:e.bpm,referenceVolume:70});if(!supportsMode(e,freeConfig.mode))freeConfig.mode='steady';}else{Object.assign(freeConfig,freeOwnRhythm??{},{exerciseId:null,referenceVolume:0});if(freeConfig.accompaniment==='lock')freeConfig.accompaniment='groove';freeOwnRhythm=null;}renderFree();}
function freeMaterialDialog(){stopBackingPreview();let category=freeExercise()?.group??'rhythm';function content(){const html='<div class="catalog-groups">'+Object.entries(groups).map(([id,n])=>'<button class="ensemble-option" data-free-group="'+id+'" aria-pressed="'+(category===id)+'">'+n[lang==='ru'?0:1]+'</button>').join('')+'</div>'+list().filter(e=>e.group===category).map(e=>'<button class="option catalog-picker '+(freeConfig.exerciseId===e.id?'selected':'')+'" data-free-exercise="'+e.id+'"><span class="picker-copy"><strong>'+name(e)+'</strong><small>'+e.bpm+' BPM · '+(e.beats===7?'7/8':'4/4')+' · '+noteLabel(e.sub,lang,e.beats)+'</small></span>'+lessonArt(e,strings)+'</button>').join('');$('dialogContent').innerHTML=html;$('dialogContent').querySelectorAll('[data-free-group]').forEach(b=>b.onclick=()=>{category=b.dataset.freeGroup;content();});$('dialogContent').querySelectorAll('[data-free-exercise]').forEach(b=>b.onclick=()=>{closeDialog();selectFreeMaterial(b.dataset.freeExercise);});}dialog(labels('Выбрать рисунок','Choose a pattern'),'');content();}
const config={bassBank:'bass-pick',referenceVolume:0,drumVolume:65,drumEnabled:false,masterVolume:100,accompaniment:'groove',mode:'steady',seconds:60,volume:55,sound:'woodblock',countIn:1,subClick:false,audibleBars:2,silentBars:2,ladderStep:5,ladderMax:180};
const variableMode=mode=>mode==='burst'||mode==='morph';
const labels=(ru,en)=>lang==='ru'?ru:en;
const modes=['steady','ghost','burst','morph','ladder','accent'];
const durationText=()=>config.seconds?formatTime(config.seconds):t('unlimited');
const list=()=>exercisesFor(strings);
const oneNote=repeatedNote;
const compatible=()=>list().filter(e=>supportsMode(e,config.mode));
function show(id){if(id!=='free')stopBackingPreview();if(id!=='setup')preview?.stop();if(['library','training','progress','free'].includes(id))leaveGuided();if(id==='library'||id==='progress'||id==='free'){draft=null;completedLesson=null;}screen=id;for(const p of ['training','library','free','setup','playing','results','progress'])$(p).hidden=p!==id;
 document.body.classList.toggle('performing',id==='playing');for(const [button,target] of [['trainingBtn','training'],['libraryBtn','library'],['progressBtn','progress']]){$(button).disabled=id==='playing';$(button).setAttribute('aria-current',id===target&&id!=='library'||id==='library'&&target==='training'||id==='free'&&target==='library'||['setup','playing','results'].includes(id)&&target===((session?.kind==='free'||id==='results'&&lastResult?.kind==='free')?'library':'training')?'page':'false');}
 setInstrumentDisabled($('instrumentSelect'),id==='playing');$('homeLogo').disabled=id==='playing'||starting||!!session;for(const button of ['soundBtn','settingsBtn'])$(button).disabled=id==='playing';window.scrollTo(0,0);if(id==='training'&&draft)renderPlan();if(id==='free')renderFree();browserNav?.sync();}
function formatTime(seconds){const n=Math.max(0,Math.ceil(seconds));return Math.floor(n/60)+':'+String(n%60).padStart(2,'0');}
function cell(parent,value,cls,step){const span=document.createElement('span');span.className=cls;if(step!==undefined)span.dataset.step=step;if(value!==null){if(cls==='cell'){const b=document.createElement('b');b.textContent=value;span.append(b);}else span.textContent=value;}parent.append(span);}
// All rows use the same subdivision columns and preserve fractional hit offsets.
function appendDrumRows(grid,part,sub,count,free=false){
 for(const [voice,short,ru,en] of [['closed-hat','HH','Хай-хэт','Hi-hat'],['snare','SD','Малый барабан','Snare'],['kick','BD','Бочка','Kick']]){
  const positions=drumPositions(part,sub,voice);
  cell(grid,short,'drum-string');grid.lastElementChild.setAttribute('aria-label',labels(ru,en));
  for(let i=0;i<count;i++){
   const offsets=positions[i]??[],kick=voice==='kick';
   cell(grid,offsets.includes(0)?'●':'','drum-mark'+(kick?' kick-mark':''),i);
   const mark=grid.lastElementChild;mark.dataset.voice=voice;
   if(free)mark.dataset.freeStep=String(i);
   for(const offset of offsets)if(offset>0){
    const hit=document.createElement(free?'span':'i');hit.className='drum-between'+(kick?' kick-between':'');hit.textContent='●';hit.style.left=(50+offset*100)+'%';mark.append(hit);
   }
  }
 }
}
function renderTab(id,view=exercise,bar=0,sub=view.sub,mode=config.mode,settings=config){
 const {slots,part}=bassMaterial(view,strings,{mode,bar,sub});
 const grid=document.createElement('div');grid.className='bass-tab';grid.style.setProperty('--steps',slots.length);
 cell(grid,'','count');slots.forEach((_,i)=>cell(grid,i%sub===0?String(Math.floor(i/sub)%view.beats+1):sub===4?['','e','&','a'][i%4]:sub===3?['','tri','let'][i%3]:sub===6?['','2','3','4','5','6'][i%6]:'&','count',i));
 for(let string=strings-1;string>=0;string--){cell(grid,tunings[strings][string],'string');slots.forEach((slot,i)=>cell(grid,slot.kind==='attack'&&slot.event.string===string?String(slot.event.fret):null,'cell',i));}
 cell(grid,'','count');slots.forEach((slot,i)=>cell(grid,slot.kind==='hold'?'—':slot.kind==='rest'?'×':'','rest',i));
 if(mode==='accent'){cell(grid,'','count');slots.forEach((slot,i)=>cell(grid,slot.kind==='attack'&&slot.event.accent?'>':'','accent-mark',i));}
 if(id!=='homeArt'&&(settings.accompanimentEnabled??settings.drumEnabled??settings.drumVolume>0)){
  appendDrumRows(grid,drumPartFor(view,strings,mode,bar,sub,settings.accompaniment),sub,slots.length);
 }
 $(id).replaceChildren(grid);
}
function highlight(step){if(lastStep===step)return;lastStep=step;const root=$('liveTab');root.querySelectorAll('.active').forEach(el=>el.classList.remove('active'));if(step<0)return;const cells=root.querySelectorAll('[data-step="'+step+'"]');cells.forEach(el=>el.classList.add('active'));const scroller=root.scrollWidth>root.clientWidth?root:root.parentElement,first=cells[0];if(first){const a=first.getBoundingClientRect(),b=scroller.getBoundingClientRect();const inset=root.querySelector('.string')?.getBoundingClientRect().width??34;if(a.right>b.right||a.left<b.left+inset)scroller.scrollLeft+=a.left-b.left-b.width/2+inset/2;}}

function choose(id,{resetTempo=true}={}){if(starting||session)return;const selected=getExercise(id,strings);if(!supportsMode(selected,config.mode))return;exercise=selected;if(resetTempo)setTempo(practiceTempo(exercise,config.mode,strings,config.bassBank,config.drumEnabled?config.accompaniment:null,history));renderSetup();}
function renderSetup(){
 const modeRoot=$('exerciseModes');modeRoot.replaceChildren();if(!guided)for(const mode of modes.filter(m=>supportsMode(exercise,m))){const b=document.createElement('button');b.type='button';b.className='ensemble-option';b.dataset.exerciseMode=mode;b.textContent=t(mode);b.setAttribute('aria-pressed',String(config.mode===mode));b.onclick=()=>{config.mode=mode;renderSetup();};modeRoot.append(b);}modeRoot.hidden=!!guided;if(guided){modeRoot.hidden=false;const current=document.createElement('span');current.className='guided-mode-label';current.textContent=t(config.mode);modeRoot.append(current);}
 const setup=$('setup'),parameters=setup.querySelector('.setup-parameters'),actions=setup.querySelector('.action-area'),strip=setup.querySelector('.setup-parameter-strip');
 setup.classList.toggle('guided-setup',!!guided);if(guided)parameters.append(strip);else actions.prepend(strip);
 for(const [id,ru,en] of [['setupTempoLabel','Темп','Tempo'],['setupModeLabel','Режим','Mode'],['setupDurationLabel','Длительность','Duration'],['setupCountLabel','Отсчёт и клик','Count-in and click']]){$(id).hidden=!guided;$(id).textContent=labels(ru,en);}
 $('setup').querySelector('.pattern-nav').hidden=!!guided;
 $('stagePrep').hidden=!guided;$('stagePrep').textContent=guided?groups[guided.id][lang==='ru'?0:1]+' · '+labels('Этап ','Stage ')+(checkpoint.index+1)+' / '+checkpoint.items.length+(currentApproach(checkpoint).count>1?' · '+labels('Подход ','Attempt ')+(currentApproach(checkpoint).index+1)+' / '+currentApproach(checkpoint).count:''):'';
 $('stageCue').hidden=!guided;$('stageCue').textContent=guided?[hint(exercise)+(lessonCriterion(checkpoint.items[checkpoint.index],lang)?' '+lessonCriterion(checkpoint.items[checkpoint.index],lang):''),techniqueCue(exercise,config.bassBank,lang)].join(' '):'';
 $('exerciseTitle').textContent=name(exercise);
 $('setupCount').disabled=!!guided;
 renderAccompaniment();renderSetupMix();
 for(const id of ['patternBtn','prevPattern','nextPattern','durationBtn'])$(id).disabled=!!guided;
 preview?.stop();$('previewBass').hidden=!supportsPreview(exercise,strings);renderPreviewButton();
 $('exerciseTitle').textContent=name(exercise);$('exerciseHint').hidden=!!guided;$('exerciseHint').textContent=hint(exercise);$('patternText').textContent=name(exercise);$('meter').textContent=(exercise.beats===7?'7/8':'4/4')+(exercise.notes.length>exercise.beats*exercise.sub?' × '+exercise.notes.length/(exercise.beats*exercise.sub):'');
 $('strokeCount').textContent=noteLabel(variableMode(config.mode)?2:exercise.sub,lang,exercise.beats)+(exercise.beats===7?labels(' · пульс — восьмая',' · eighth-note pulse'):'');$('setupLegend').textContent=t('legend')+' '+tunings[strings].join(' ')+(config.mode==='accent'?labels(' · > — сильная атака',' · > — stronger attack'):'');
 $('stageBack').hidden=false;$('stageBack').textContent=guided?labels('← К плану','← Lesson plan'):labels('← К упражнениям','← Exercises');$('durationText').textContent=durationText();$('setupClick').disabled=!!guided;$('setupClick').textContent=labels('Клик · ','Click · ')+(config.subClick?labels('по сетке','on grid'):labels('доли','beats'));$('setupCount').textContent=t('countIn')+' · '+config.countIn;
 $('setupModeSettings').hidden=!!guided||!['ghost','ladder'].includes(config.mode);$('setupModeSettings').textContent=labels('Настроить режим','Mode settings');
 $('choices').replaceChildren();$('choices').hidden=!!guided||!oneNote(exercise)||variableMode(config.mode);$('modePreview').hidden=config.mode==='steady';$('modeHint').textContent=variableMode(config.mode)?t(config.mode+'Hint'):config.mode==='steady'?'':modeInstruction(config.mode,lang);
 const choices=oneNote(exercise)&&!variableMode(config.mode)?[...new Set(compatible().filter(e=>oneNote(e)&&e.notes[0].string===exercise.notes[0].string&&e.notes[0].fret===exercise.notes[0].fret).map(e=>e.sub))].sort((a,b)=>a-b):[variableMode(config.mode)?2:exercise.sub];
 for(const n of choices){const b=document.createElement('button');b.className='sub-choice'+(n===(variableMode(config.mode)?2:exercise.sub)?' active':'');b.innerHTML=notesIcon(n);const span=document.createElement('span');span.textContent=({1:labels('Четверти','Quarters'),2:labels('Восьмые','Eighths'),3:labels('Триоли','Triplets'),4:labels('16-е','16ths'),6:labels('Секстоли','Sextuplets')})[n]??String(n);b.append(span);b.disabled=!!guided||choices.length===1;b.onclick=()=>{const candidates=list().filter(e=>oneNote(e)&&e.notes[0].string===exercise.notes[0].string&&e.notes[0].fret===exercise.notes[0].fret&&e.sub===n);if(candidates.length)choose(candidates[0].id,{resetTempo:false});};$('choices').append(b);}
 renderTab('setupTab',exercise,0,variableMode(config.mode)?2:exercise.sub);if(screen==='setup')browserNav?.sync();
}
let catalogGroup='rhythm';
function selectExercise(id){leaveGuided();exercise=getExercise(id,strings);config.mode='steady';config.drumEnabled=['pedal-riff','low-b-riff','gallop-riff','kick-complement','root-motion'].includes(id);config.accompaniment=['pedal-riff','low-b-riff','gallop-riff'].includes(id)?'double-kick':'groove';config.referenceVolume=0;config.seconds=60;setTempo(practiceTempo(exercise,config.mode,strings,config.bassBank,config.drumEnabled?config.accompaniment:null,history));renderSetup();show('setup');}
function renderCatalog(){
 const root=$('exerciseLibrary');root.className='bass-exercise-catalog';root.replaceChildren();
 $('library').querySelector('h1').textContent=labels('Упражнения','Exercises');
 $('library').querySelector('p').textContent=labels('Выбери музыкальный материал.','Choose musical material.');
 let tabs=$('catalogGroups');if(!tabs){tabs=document.createElement('div');tabs.id='catalogGroups';tabs.className='catalog-groups';root.before(tabs);}
 tabs.replaceChildren();
 for(const [id,names] of Object.entries(groups)){const b=document.createElement('button');b.type='button';b.dataset.catalogGroup=id;b.className='ensemble-option';b.textContent=names[lang==='ru'?0:1];b.setAttribute('aria-pressed',String(catalogGroup===id));b.onclick=()=>{catalogGroup=id;renderCatalog();};tabs.append(b);}
 for(const e of list().filter(e=>e.group===catalogGroup)){
  const button=document.createElement('button');button.type='button';button.className='catalog-exercise';button.dataset.exercise=e.id;
  const copy=document.createElement('span');copy.className='catalog-copy';const title=document.createElement('strong');title.textContent=name(e);const meta=document.createElement('small');meta.textContent=(e.beats===7?'7/8':'4/4')+' · '+noteLabel(e.sub,lang,e.beats)+' · '+e.bpm+' BPM';copy.append(title,meta);
  const score=document.createElement('span');score.className='catalog-score';score.innerHTML=lessonArt(e,strings);
  button.append(copy,score);button.onclick=()=>selectExercise(e.id);root.append(button);
 }
}
function openCatalog(group=catalogGroup){catalogGroup=group;renderCatalog();show('library');}
function patternDialog(){const options=compatible();let html='';for(const [id,names] of Object.entries(groups)){const matches=options.filter(e=>e.group===id);if(!matches.length)continue;html+='<p class="bass-dialog-group">'+names[lang==='ru'?0:1]+'</p>'+matches.map(e=>'<button class="option '+(e.id===exercise.id?'selected':'')+' catalog-picker" data-pattern="'+e.id+'"><span class="picker-copy"><strong>'+name(e)+'</strong><small>'+e.bpm+' BPM · '+e.beats+'/'+(e.beats===7?8:4)+'</small></span>'+lessonArt(e,strings,config.mode)+'</button>').join('');}dialog(t('choose'),html);$('dialogContent').querySelectorAll('[data-pattern]').forEach(b=>b.onclick=()=>{choose(b.dataset.pattern);closeDialog();});}
function stepPattern(delta){const options=compatible(),index=options.findIndex(e=>e.id===exercise.id);choose(options[(index+delta+options.length)%options.length].id);}
function optionsDialog(title,values,current,format,apply){dialog(title,values.map(v=>'<button class="option '+(v===current?'selected':'')+'" data-value="'+v+'">'+format(v)+'</button>').join(''));$('dialogContent').querySelectorAll('[data-value]').forEach(b=>b.onclick=()=>{apply(values.find(v=>String(v)===b.dataset.value));renderSetup();closeDialog();});}
const sounds=['woodblock','studioStick','rimshot','claves','softBlock','electronic','reference'];
function soundName(v){const ru=['Деревянный блок','Студийные палочки','Римшот','Клавес','Мягкий блок','Электронный','Эталонный'];const en=['Woodblock','Studio stick','Rimshot','Claves','Soft block','Electronic','Reference'];return (lang==='ru'?ru:en)[sounds.indexOf(v)]??v;}
function accompanimentName(value){return ({groove:labels('Грув','Groove'),lock:labels('Бочка с басом','Kick follows bass'),'half-time':labels('Брейкдаун','Half-time breakdown'),'double-kick':labels('Двойная педаль','Double kick')})[value]??labels('Без сопровождения','No backing');}
function renderSetupMix(){
 const available=supportsPreview(exercise,strings),root=$('setupMix');
 root.innerHTML=mixerChannel('setupClickLevel',labels('Метроном','Metronome'),config.volume)+mixerChannel('setupBassLevel',labels('Бас-гитара','Bass guitar'),config.referenceVolume,{disabled:!available})+mixerChannel('setupDrumLevel',labels('Барабаны','Drums'),config.drumVolume,{disabled:!config.drumEnabled,min:guided&&config.drumEnabled?10:0})+(guided?'<p class="guide-mix-note">'+labels('Басовый образец помогает разучить рисунок. Для отметки чистого самостоятельного исполнения сыграй без него.','The bass guide helps you learn the phrase. Play without it for an independent self-rating.')+'</p>':'');
 for(const [id,key] of [['setupClickLevel','volume'],['setupBassLevel','referenceVolume'],['setupDrumLevel','drumVolume']])bindMixerChannel($(id),v=>{preview?.stop();config[key]=v;browserNav?.sync();});
}
function renderAccompaniment(){
 $('ensembleLabel').textContent=labels('Сопровождение','Accompaniment');
 $('guidedBacking').hidden=!guided;$('guidedBacking').textContent=guided?(checkpoint.items[checkpoint.index].accompaniment?accompanimentName(checkpoint.items[checkpoint.index].accompaniment):labels('Выключено','Off')):'';$('ensembleOptions').hidden=!!guided;
 const root=$('ensembleOptions');root.replaceChildren();
 for(const value of [null,'groove','lock','half-time','double-kick']){
  if(guided&&value!==(config.drumEnabled?config.accompaniment:null))continue;
  const b=document.createElement('button');b.className='ensemble-option';b.type='button';b.dataset.backing=value??'off';
  b.textContent=value===null?labels('Без барабанов','No drums'):value==='groove'?labels('Грув','Groove'):accompanimentName(value);
  b.setAttribute('aria-pressed',String((config.drumEnabled?config.accompaniment:null)===value));b.disabled=!!guided;
  b.onclick=()=>{preview?.stop();config.drumEnabled=value!==null;if(value)config.accompaniment=value;renderSetup();};root.append(b);
 }
}
function soundDialog(){
 preview?.stop();
 const level=(id,name,v)=>'<label for="'+id+'">'+name+' <output id="'+id+'Value">'+v+'%</output></label><input id="'+id+'" type="range" min="0" max="100" value="'+v+'">';
 const options=(items,selected,attr,name)=>items.map(v=>'<button class="option '+(v===selected?'selected':'')+'" '+attr+'="'+v+'">'+name(v)+'</button>').join('');
 const referenceAvailable=supportsPreview(exercise,strings);
 dialog(labels('Звук','Sound'),level('clickLevel',labels('Метроном','Metronome'),config.volume)+options(sounds,config.sound,'data-click',soundName)+
 '<p class="bass-dialog-group">'+labels('Бас','Bass')+'</p>'+
 (!guided?options(['bass-finger','bass-pick'],config.bassBank,'data-bass-bank',v=>v==='bass-finger'?labels('Black · пальцы','Black · fingerstyle'):labels('Blue · медиатор','Blue · pick')):'<p>'+ (config.bassBank==='bass-finger'?labels('Пальцы','Fingerstyle'):labels('Медиатор','Pick'))+'</p>')+
 (!guided&&referenceAvailable?level('referenceLevel',labels('Образец при игре','Reference while playing'),config.referenceVolume):'')+
 (config.drumEnabled?'<p class="bass-dialog-group">'+labels('Барабаны','Drums')+'</p>'+level('drumLevel',labels('Сопровождение','Accompaniment'),config.drumVolume):'')+
 '');
 const bind=(id,key,inlineId)=>{const el=$(id);if(el)el.oninput=()=>{config[key]=Number(el.value);$(id+'Value').textContent=el.value+'%';const input=$(inlineId);if(input){input.value=el.value;input.style.setProperty('--fill',el.value+'%');input.nextElementSibling.textContent=el.value+'%';}browserNav?.sync();};};
 bind('clickLevel','volume','setupClickLevel');bind('referenceLevel','referenceVolume','setupBassLevel');bind('drumLevel','drumVolume','setupDrumLevel');
 if(guided&&$('drumLevel'))$('drumLevel').min=10;
 
 for(const [attr,key] of [['data-click','sound'],['data-bass-bank','bassBank']])$('dialogContent').querySelectorAll('['+attr+']').forEach(b=>b.onclick=()=>{config[key]=b.getAttribute(attr);b.parentElement.querySelectorAll('['+attr+']').forEach(el=>el.classList.toggle('selected',el===b));if(attr==='data-accomp'&&screen==='setup')renderTab('setupTab',exercise,0,variableMode(config.mode)?2:exercise.sub);if(attr==='data-bass-bank'||attr==='data-click')closeDialog();});
}
function freeSettingsDialog(){stopBackingPreview();dialog(labels('Настройки свободной игры','Free practice settings'),'<button class="option" id="freeReset">'+labels('Вернуть исходные параметры','Reset practice settings')+'</button>');$('freeReset').onclick=()=>{Object.assign(freeConfig,freeDefaults);freeOwnRhythm=null;closeDialog();renderFree();};}
function freeSoundDialog(){stopBackingPreview();dialog(labels('Звук метронома','Metronome sound'),sounds.map(v=>'<button class="option '+(v===freeConfig.sound?'selected':'')+'" data-free-sound="'+v+'">'+soundName(v)+'</button>').join(''));$('dialogContent').querySelectorAll('[data-free-sound]').forEach(b=>b.onclick=()=>{freeConfig.sound=b.dataset.freeSound;closeDialog();renderFree();});}
function settingsDialog(){dialog(labels('Настройки','Settings'),'<label for="dialogVolume">'+t('volume')+' <output id="dialogVolValue">'+config.volume+'%</output></label><input id="dialogVolume" type="range" min="0" max="100" value="'+config.volume+'"><button class="option" id="dialogSound">'+t('sound')+' <strong>'+soundName(config.sound)+'</strong></button>');$('dialogVolume').oninput=e=>{config.volume=Number(e.target.value);$('dialogVolValue').textContent=config.volume+'%';};$('dialogSound').onclick=()=>{closeDialog();soundDialog();};}
function modeSettings(){const fields=config.mode==='ghost'?[['audibleBars',t('audible'),1,16],['silentBars',t('silent'),1,16]]:[['ladderStep',t('step'),1,30],['ladderMax',t('ceiling'),30,300]];dialog(t(config.mode),fields.map(([id,label,min,max])=>'<label for="setting-'+id+'">'+label+'</label><input id="setting-'+id+'" type="number" min="'+min+'" max="'+max+'" value="'+config[id]+'">').join('')+'<button class="primary" id="applyMode">'+labels('Готово','Done')+'</button>');$('applyMode').onclick=()=>{for(const [id,_,min,max] of fields){const v=Number($('setting-'+id).value);if(Number.isFinite(v))config[id]=Math.max(min,Math.min(max,Math.round(v)));}closeDialog();renderSetup();};}
function renderFree(){saveFreeSettings();renderFreeWorkspace({$,cfg:freeConfig,exercise:freeExercise(),strings,lang,t,onMaterial:freeMaterialDialog,onOwn:()=>selectFreeMaterial(null),supportsMode,previewState:backingPreviewState,onPreview:auditionBacking,onAdjust:stopBackingPreview,onPersist:saveFreeSettings,onChoose:(key,title,choices)=>{stopBackingPreview();dialog(title,choices.map(([v,label])=>'<button type="button" class="option '+(freeConfig[key]===v?'selected':'')+'" data-free-value="'+v+'">'+label+(freeConfig[key]===v?' <span aria-hidden="true">✓</span>':'')+'</button>').join(''));$('dialogContent').querySelectorAll('[data-free-value]').forEach(b=>b.onclick=()=>{freeConfig[key]=Number(b.dataset.freeValue);if(!freeModeOptions(freeConfig.sub).includes(freeConfig.mode))freeConfig.mode='steady';closeDialog();renderFree();$('freeParams').querySelector('[data-free-param='+key+']')?.focus();});},onChange:(key,value)=>{
 stopBackingPreview();
 if(key==='backing'){freeConfig.drumEnabled=!!value;if(value)freeConfig.accompaniment=value;}
 else if(key==='bpm')freeConfig.bpm=Math.max(30,Math.min(300,Math.round(Number(value)||80)));
 else if(key==='mode'&&freeModeOptions(freeConfig.sub).includes(value)&&(!freeExercise()||supportsMode(freeExercise(),value)))freeConfig.mode=value;
 else if(key==='mode')return;
 else if(['audibleBars','silentBars','ladderStep','ladderMax'].includes(key)){const limits={audibleBars:[1,16],silentBars:[1,16],ladderStep:[1,30],ladderMax:[30,300]}[key];freeConfig[key]=Math.max(limits[0],Math.min(limits[1],Math.round(Number(value)||limits[0])));}
 else freeConfig[key]=value;
 if(!freeModeOptions(freeConfig.sub).includes(freeConfig.mode))freeConfig.mode='steady';renderFree();
 },onStart:startFree});const e=freeExercise();if(e)renderTab('freePatternScore',e,0,variableMode(freeConfig.mode)?2:e.sub,freeConfig.mode,freeConfig);}
const bassProgress=createBassProgress({$,getState:()=>({strings,history,lang,storageFailed,bank:config.bassBank}),t,name,accompanimentName,renderSkillProgress});
function renderHistory(){bassProgress.render();}
function renderDifficulty(lesson){
 let panel=$('bassDifficulty');if(!panel){panel=document.createElement('section');panel.id='bassDifficulty';panel.className='bass-difficulty';$('recommendation').before(panel);}
 const item=lesson?.items[lesson.index];panel.hidden=!(lesson?.block==='gallop'&&item&&['okay','hard'].includes(lastResult?.rating));panel.replaceChildren();if(panel.hidden)return null;
 const title=document.createElement('p');title.textContent=labels('Что помешало? (необязательно)','What got in the way? (optional)');panel.append(title);
 const choices=document.createElement('div');choices.className='bass-difficulty-options';panel.append(choices);
 for(const option of difficultyOptions(item,lang)){const button=document.createElement('button');button.type='button';button.className='ensemble-option';button.dataset.difficulty=option.id;button.textContent=option.label;button.setAttribute('aria-pressed',String(lastResult.difficulty===option.id));button.onclick=()=>{lastResult.difficulty=lastResult.difficulty===option.id?null:option.id;save();renderResult();};choices.append(button);}
 const action=difficultyAction(item,lastResult.difficulty,lang);
 if(action?.exercise){const button=document.createElement('button');button.type='button';button.id='practicePrerequisite';button.className='text-action';button.textContent=labels('Отработать отдельно: ','Practise separately: ')+name(getExercise(action.exercise,strings));button.onclick=()=>{const tempo=lastResult.initialBpm,bank=lesson.bank;selectExercise(action.exercise);config.bassBank=bank;config.drumEnabled=false;config.referenceVolume=0;if(action.id==='pulse')config.mode='burst';setTempo(action.id==='drums'?tempo:Math.min(tempo,exercise.bpm));renderSetup();};panel.append(button);}
 return action;
}
function renderResult(){if(!lastResult)return;const free=lastResult.kind==='free';$('adjustPractice').hidden=free;$('resultEndMetric').hidden=lastResult.initialBpm===lastResult.bpm;$('resultTempoLabel').textContent=labels(lastResult.initialBpm===lastResult.bpm?'Темп':'Начальный темп',lastResult.initialBpm===lastResult.bpm?'Tempo':'Starting tempo');$('results').classList.toggle('free-result',free);$('resultAnalysis').hidden=free;$('recommendation').hidden=free;$('resultAnalysisState').hidden=free;if(free){if($('bassDifficulty'))$('bassDifficulty').hidden=true;$('resultSummary').textContent=[lastResult.exercise?name(getExercise(lastResult.exercise,lastResult.strings)):labels('Своя партия','Own part'),t(lastResult.mode),lastResult.beats+'/'+(lastResult.beats===7?8:4),(['burst','morph'].includes(lastResult.mode)?labels('Переменное деление доли','Changing subdivision'):gridLabel(lastResult.sub,lang,lastResult.beats)),labels('Барабаны: ','Drums: ')+accompanimentName(lastResult.accompaniment),lastResult.reference?labels('С басовым образцом','With bass guide'):''].filter(Boolean).join(' · ');$('resultTime').textContent=formatTime(lastResult.seconds);$('resultStart').textContent=lastResult.initialBpm+' BPM';$('resultEnd').textContent=lastResult.bpm+' BPM';$('retry').textContent=labels('Играть ещё','Play again');$('adjustPractice').textContent=labels('Изменить настройки','Adjust settings');$('back').textContent=labels('К свободной практике','Free practice');$('results').querySelector('h1').textContent=labels('Практика завершена','Practice finished');return;}$('resultSummary').textContent=name(getExercise(lastResult.exercise,lastResult.strings));$('resultTime').textContent=formatTime(lastResult.seconds);$('resultStart').textContent=lastResult.initialBpm+' BPM';$('resultEnd').textContent=lastResult.bpm+' BPM';$('resultAnalysisState').textContent=t('self');const resultExercise=getExercise(lastResult.exercise,lastResult.strings),ensembleCriterion=lessonCriterion({exercise:lastResult.exercise,accompaniment:lastResult.accompaniment},lang);$('selfQuestion').textContent=lastResult.lessonVersion>=4?(['lock','double-kick'].includes(lastResult.accompaniment)||lastResult.exercise==='kick-complement'&&lastResult.accompaniment==='groove'?ensembleCriterion:primaryReview(resultExercise,lastResult.mode??'steady',lang)):[reviewCriteria(resultExercise,lastResult.mode??'steady',lang),ensembleCriterion].filter(Boolean).join(' ');const rating=lastResult.rating;document.querySelectorAll('[data-rating]').forEach(b=>{b.textContent=t(b.dataset.rating);b.setAttribute('aria-pressed',String(b.dataset.rating===rating));});const lesson=checkpoint&&lastResult.lessonId===checkpoint.id&&lastResult.lessonIndex===checkpoint.index?checkpoint:null;
 const next=lesson?advanceLesson(lesson,lastResult):null,decision=lesson?lessonDecision(lesson,lastResult):null,difficulty=renderDifficulty(lesson);
 $('retry').textContent=next?(next.index===next.items.length?labels('Завершить занятие','Finish lesson'):next.index===lesson.index?labels('Следующий подход','Next attempt'):labels('Следующий этап','Next stage')):t('retry');
 const guidance={diagnose:labels('Разбери рисунок с образцом. Если мешает скорость, снизь темп в настройке подхода; если проблема в переходах или глушении, отработай их отдельно.','Review the pattern with the guide. Lower tempo if speed is the issue; isolate crossings or muting if needed.'),slow:labels('Снизь темп на 5 BPM. Расслабь руки, затем повтори подход.','Reduce tempo by 5 BPM. Relax your hands, then repeat.'),repeat:labels('Повтори рисунок в этом темпе, сосредоточься на главном критерии.','Repeat at this tempo, focusing on the main criterion.'),incomplete:labels('Заверши полный подход, прежде чем переходить дальше.','Finish a full attempt before moving on.'),unassisted:labels('Повтори без звучащего басового образца.','Repeat without the audible bass guide.'),stable:labels('Повтори без паузы, выключения клика или изменения темпа.','Repeat without pausing, muting the click or changing tempo.')};
 $('adjustPractice').textContent=lesson?(rating&&!next&&decision!=='mismatch'?labels('Дальше без зачёта','Continue without credit'):labels('Повторить подход','Repeat attempt')):labels('Изменить настройки','Adjust settings');
 $('back').textContent=lesson?labels('К плану занятия','Lesson plan'):labels('Выбрать другое упражнение','Choose another exercise');
 $('recommendation').textContent=rating?(lesson?(next?(next.index===lesson.index?labels('Подход выполнен. Отдохни 20–30 секунд, затем продолжи.','Attempt complete. Rest 20–30 seconds before continuing.'):labels('Этап выполнен. Отдохни перед следующим упражнением.','Stage complete. Rest before the next exercise.')):(difficulty?.advice??guidance[decision]??labels('Повтори этап в удобном темпе.','Repeat at a comfortable tempo.'))):t('recommend')+' '+nextTempo(lastResult,rating)+' BPM. '+t('saved')):'';$('results').querySelector('h1').textContent=t(lastResult.completed?'result':'cancelled');}
function leaveGuided(){
 if(!guided)return;
 guided=null;
 if(freePractice){Object.assign(config,freePractice.config);exercise=freePractice.exercise;setTempo(freePractice.bpm);freePractice=null;}
}
function openRoute(id){
 completedLesson=null;
 if(starting||session)return;
 leaveGuided();
 if(checkpoint&&checkpoint.route!==id){
  dialog(labels('Незавершённое занятие','Unfinished lesson'),'<button class="option" id="keepLesson">'+labels('Продолжить прежнее','Resume previous')+'</button><button class="option" id="replaceLesson">'+labels('Начать другое','Start another')+'</button>');
  $('keepLesson').onclick=()=>{closeDialog();draft=restoreDraft(checkpoint);show('training');};
  $('replaceLesson').onclick=()=>{closeDialog();storeLesson(null);draft=lessonDraft(id,strings,history,config.bassBank);show('training');};return;
 }
 draft=checkpoint?restoreDraft(checkpoint):lessonDraft(id,strings,history,config.bassBank);show('training');
}
function planChange(key,value){
 if(checkpoint||completedLesson)return;
 if(key==='block'){if(value==='gallop'){const focus=lessonOptions('metal',strings,4).findIndex(s=>s.exercise==='gallop');draft={...draft,version:4,block:'gallop',focus,minutes:5,bpm:practiceTempo(getExercise('gallop',strings),'steady',strings,draft.bank,null,history)};}else{draft=lessonDraft('metal',strings,history,draft.bank);}renderPlan();return;}
 if(key==='focus'||key==='bank'){
  const title=key==='focus'?labels('Начать с упражнения','Starting exercise'):labels('Техника игры','Playing technique');
  dialog(title,value.map(o=>'<button class="option '+(o.value===draft[key]?'selected':'')+(key==='focus'?' catalog-picker':'')+'" data-plan-option="'+o.value+'">'+(key==='focus'?'<span class="picker-copy"><strong>'+o.label+'</strong><small>'+lessonOptions(draft.route,strings,draft.version)[o.value].bpm+' BPM</small></span>'+lessonArt(getExercise(lessonOptions(draft.route,strings,draft.version)[o.value].exercise,strings),strings):o.label)+'</button>').join(''));
  $('dialogContent').querySelectorAll('[data-plan-option]').forEach(b=>b.onclick=()=>{draft[key]=key==='focus'?Number(b.dataset.planOption):b.dataset.planOption;if(key==='focus'||key==='bank'){const stage=lessonOptions(draft.route,strings,draft.version)[draft.focus];draft.bpm=practiceTempo(getExercise(stage.exercise,strings),stage.mode,strings,draft.bank,stage.accompaniment,history);}closeDialog();renderPlan();});return;
 }
 if(key==='minutes'&&![5,10,15,20].includes(value))return;
 if(key==='bpm'&&(!Number.isInteger(value)||value<30||value>300))return;
 draft[key]=value;if(key==='focus')draft.bpm=lessonOptions(draft.route,strings,draft.version)[value].bpm;renderPlan();
}
function renderPlan(){
 if(!draft)return;
 renderLesson({$,draft,checkpoint:checkpoint??completedLesson,history,lang,onChange:planChange,onStart:()=>{if(completedLesson){completedLesson=null;draft=null;renderGoals();return;}if(!checkpoint)storeLesson(makeLesson(draft,history));loadLessonStage();},onCancel:()=>{dialog(labels('Завершить незаконченный план?','End unfinished lesson?'),'<button id="discardLesson" class="option">'+labels('Завершить','End lesson')+'</button>');$('discardLesson').onclick=()=>{closeDialog();storeLesson(null);draft=null;renderGoals();};},onBack:()=>{completedLesson=null;draft=null;renderGoals();}});
 if(screen==='training')browserNav?.sync();
}
function loadLessonStage(tempo){
 if(starting||session||!checkpoint)return;
 const stage=checkpoint.items[checkpoint.index],approach=currentApproach(checkpoint);if(!stage||!approach)return;
 if(!guided)freePractice={config:{...config},exercise,bpm:Number($('bpm').value)||exercise.bpm};
 guided={id:checkpoint.route,stage:stage.id,seconds:approach.seconds};
 config.mode=stage.mode;config.seconds=approach.seconds;config.referenceVolume=0;
 config.bassBank=checkpoint.bank;config.drumEnabled=!!stage.accompaniment;config.drumVolume=stage.accompaniment?65:0;config.accompaniment=stage.accompaniment??'groove';
 config.subClick=false;config.countIn=1;config.audibleBars=2;config.silentBars=2;
 if(config.volume===0)config.volume=55;if(config.masterVolume===0)config.masterVolume=100;
 exercise=getExercise(stage.exercise,strings);setTempo(tempo??approach.bpm);renderSetup();show('setup');
}
function nextLesson(){
 const next=advanceLesson(checkpoint,lastResult);
 if(!next){if(checkpoint.version>=3){const reason=checkpoint.block==='gallop'&&lastResult.rating!=='clean'?lastResult.difficulty:null;storeLesson(retryLesson(checkpoint,lastResult));loadLessonStage();if(reason==='pattern'){config.referenceVolume=50;renderSetup();}}else loadLessonStage(lastResult?.rating==='hard'?Math.max(30,lastResult.initialBpm-5):lastResult?.initialBpm);return;}
 if(checkpoint.version>=3&&next.index>checkpoint.index){const result=next.results.at(-1);lastResult.stageEvidence={seconds:result.seconds,bpm:result.bpm,approaches:result.approaches.length,tempos:result.approaches.map(r=>r.bpm),targetSeconds:checkpoint.items[checkpoint.index].seconds};save();}
 continueLesson(next);
}
function continueLesson(next){
 if(next.index<next.items.length){storeLesson(next);loadLessonStage();return;}
 // Preserve individual session records; the checkpoint is no longer needed.
 leaveGuided();storeLesson(null);completedLesson=next;draft=restoreDraft(next);show('training');
}
function routeText(route){return route.complete?labels('Все этапы пройдены · самооценка','All stages self-rated'):labels('Этап ','Stage ')+(route.index+1)+' / '+route.stages.length;}
const directionDescriptions={
 rhythm:['Устойчивый пульс, ровные деления и игра без клика.','Steady pulse, even subdivisions and playing without the click.'],
 hands:['Чистота нот, глушение струн и координация рук.','Clean notes, string muting and hand coordination.'],
 groove:['Длина нот, синкопы и совместная игра с барабанами.','Note lengths, syncopation and playing with drums.'],
 metal:['Ровные шестнадцатые, галоп и игра под двойную педаль.','Even sixteenths, gallops and playing with double kick.']
};
function renderGoals(){
 if(draft){renderPlan();return;}
 $('welcomeTempo').hidden=false;$('dailyPlan').hidden=true;
 const root=$('skillPath');root.replaceChildren();let browse=$('browseExercises');if(!browse){browse=document.createElement('button');browse.id='browseExercises';browse.className='bass-browse exercise-browse';browse.type='button';root.after(browse);}browse.innerHTML='<span><strong>'+labels('Отдельное упражнение','Single exercise')+'</strong><small>'+labels('Выбери любое упражнение из каталога и настрой его самостоятельно.','Choose any exercise from the catalog and set it up yourself.')+'</small></span><span class="browse-arrow" aria-hidden="true">›</span>';browse.onclick=()=>openCatalog();
 const recent=history.find(x=>x.strings===strings&&x.technique===config.bassBank&&x.route&&Object.hasOwn(groups,x.route)&&x.rating);
 const recommended=routeProgress(checkpoint?.route??recent?.route??'rhythm',strings,history,{bank:checkpoint?.bank??config.bassBank}),current=checkpoint?.items[checkpoint.index],pick=getExercise(current?.exercise??recommended.next.exercise,strings);
 $('homeKicker').textContent=checkpoint?labels('Незавершённая тренировка','Unfinished training'):labels('Рекомендуемая тренировка','Recommended training');
 $('homeTitle').textContent=groups[recommended.id][lang==='ru'?0:1];
 $('homeMeta').textContent=checkpoint?labels('Осталось: ','Remaining: ')+formatTime(remainingLessonSeconds(checkpoint)):routeText(recommended)+' · '+labels('до ','up to ')+lessonDraft(recommended.id,strings,history,config.bassBank).minutes+' '+labels('мин','min')+' · '+recommended.bpm+' BPM';
 $('homeDesc').textContent=checkpoint?labels('Этап ','Stage ')+(checkpoint.index+1)+' / '+checkpoint.items.length:hint(pick);$('homeExerciseName').hidden=false;$('homeExerciseName').textContent=name(pick);$('routeProgressNote').textContent=labels('Пройденные этапы отмечаются по самооценке.','Completed stages are based on self-ratings.');
 $('welcomeStart').textContent=checkpoint?labels('Продолжить тренировку','Continue training'):labels('Посмотреть план','View plan');
 $('welcomeStart').onclick=()=>checkpoint?loadLessonStage():openRoute(recommended.id);
 $('homeViewPlan').hidden=!checkpoint;$('homeViewPlan').textContent=labels('Посмотреть план','View plan');$('homeViewPlan').onclick=()=>openRoute(recommended.id);
 $('homeCancel').hidden=!checkpoint;$('homeCancel').textContent=labels('Завершить тренировку','End training');$('homeCancel').onclick=()=>{dialog(labels('Завершить незавершённую тренировку?','End unfinished training?'),'<button id="discardHomeLesson" class="option">'+labels('Завершить','End')+'</button><button id="keepHomeLesson" class="option">'+labels('Продолжить позже','Keep for later')+'</button>');$('discardHomeLesson').onclick=()=>{closeDialog();storeLesson(null);draft=null;renderGoals();};$('keepHomeLesson').onclick=closeDialog;};
 $('homeArt').hidden=false;const homeMode=current?.mode??recommended.next.mode;renderTab('homeArt',pick,0,variableMode(homeMode)?2:pick.sub,homeMode);
 for(const id of Object.keys(groups)){
  const route=routeProgress(id,strings,history,{bank:config.bassBank}),e=getExercise(route.next.exercise,strings),button=document.createElement('button');
  button.className='home-skill choice-tile';button.dataset.route=id;
  const copy=document.createElement('span');copy.className='choice-copy';
  const title=document.createElement('strong');title.textContent=groups[id][lang==='ru'?0:1];
  const caption=document.createElement('span');caption.className='choice-caption';caption.textContent=directionDescriptions[id][lang==='ru'?0:1];
  const arrow=document.createElement('span');arrow.className='choice-arrow';arrow.textContent='›';copy.append(title,caption);arrow.setAttribute('aria-hidden','true');
  const progress=document.createElement('span');progress.className='bass-route-progress';const meter=document.createElement('span');meter.className='bass-route-steps';meter.setAttribute('aria-hidden','true');
  for(let i=0;i<route.stages.length;i++){const mark=document.createElement('i');mark.classList.toggle('done',route.done[i]);mark.classList.toggle('current',i===route.index&&!route.complete);meter.append(mark);}
  const graphic=document.createElement('span');graphic.className='route-notation';graphic.innerHTML=lessonArt(e,strings,route.next.mode,route.next.accompaniment);const status=document.createElement('small');status.className='bass-route-caption';status.textContent=labels('Пройдено: ','Completed: ')+route.passed+' / '+route.stages.length;progress.append(meter,status);button.append(copy,graphic,progress,arrow);button.onclick=()=>openRoute(id);root.append(button);
 }
 if(screen==='training')browserNav?.sync();
}
function renderLanguage(){document.documentElement.lang=lang;renderThemeToggle($('themeToggle'),lang);$('homeLogo').title=$('homeLogo').ariaLabel=labels('К тренировкам','Back to training');$('catalogBack').textContent=labels('К тренировкам','Back to training');for(const [id,ru,en] of [['prevPattern','Предыдущий рисунок','Previous pattern'],['nextPattern','Следующий рисунок','Next pattern'],['minus','Уменьшить темп','Decrease tempo'],['plus','Увеличить темп','Increase tempo'],['liveMinus','Уменьшить темп','Decrease tempo'],['livePlus','Увеличить темп','Increase tempo'],['fullscreenPlay','Полный экран','Fullscreen']]){$(id).title=labels(ru,en);$(id).setAttribute('aria-label',labels(ru,en));}renderInstrument($('instrumentSelect'),'bass'+strings,lang);$('trainingBtn').textContent=t('training');$('libraryBtn').querySelector('span').textContent=t('freePractice');$('progressBtn').textContent=t('progress');$('training').querySelector('h1').textContent=t('training');$('training').querySelector('.page-intro p').textContent=t('trainingIntro');$('training').querySelector('.home-goal-heading h2').textContent=labels('Что хочешь улучшить?','What do you want to improve?');$('library').querySelector('h1').textContent=t('freePractice');$('library').querySelector('p').textContent=labels('Выбери музыкальное задание или режим метронома.','Choose a musical task or a metronome mode.');$('progress').querySelector('h1').textContent=t('progress');$('progressIntro').textContent=labels('Время игры и результаты учебных заданий.','Playing time and training self-ratings.');$('practiceTotals').querySelector('h2').textContent=labels('Вся практика','All practice');const summary=$('practiceTotals').querySelectorAll('.progress-summary span');[labels('минут практики','practice minutes'),labels('дней с практикой','practice days'),labels('сессий','sessions')].forEach((v,i)=>{if(summary[i])summary[i].textContent=v;});$('progress').querySelector('.history-section h2').textContent=labels('История занятий','Practice history');$('progressPractice').textContent=t('freePractice');$('start').querySelector('span').textContent=t('start');$('retry').textContent=t('retry');$('back').textContent=labels('Выбрать другое упражнение','Choose another exercise');$('adjustPractice').textContent=labels('Изменить настройки','Adjust settings');$('restartPlay').lastElementChild.textContent=t('restart');$('stop').lastElementChild.textContent=labels('Остановить','Stop');$('pauseLabel').textContent=t('pause');$('playing').querySelector('.live-volume span').textContent=t('volume');$('bassSilent').querySelector('h2').textContent=t('silentCue');$('bassSilent').querySelector('p').textContent=labels('Сохраняй пульс самостоятельно.','Keep the pulse yourself.');$('playing').querySelector('.play-shortcuts').textContent=labels('Пробел — пауза · R — сначала · F — полный экран','Space — pause · R — restart · F — fullscreen');$('soundBtn').title=t('sound');$('settingsBtn').title=labels('Настройки','Settings');for(const id of ['ru','en']){$(id).classList.toggle('on',id===lang);$(id).setAttribute('aria-pressed',String(id===lang));}renderCatalog();renderSetup();renderHistory();renderResult();renderGoals();if(screen==='free')renderFree();}
const aids=createScreenAids({doc:document,nav:navigator,onChange:()=>{$('wakeStatus').textContent=t(aids.wakeActive?'wakeOn':'wakeOff');$('fullscreenPlay').disabled=!aids.fullscreenSupported;$('fullscreenPlay').setAttribute('aria-pressed',String(aids.fullscreen));}});
let pauseBusy=false;
const clock=createClock(({counting,count,step,sub,elapsed,remaining,bpm,paused,silent,bar})=>{if(!session)return;if(paused)session.paused=true;$('playing').classList.toggle('is-counting',counting);$('playing').classList.toggle('is-paused',paused);$('playing').classList.toggle('is-silent',silent);$('countIn').hidden=!counting;$('countIn').textContent=count||'—';$('countInLabel').hidden=!counting;$('countInLabel').textContent=t('count');$('liveTimer').textContent=formatTime(remaining);$('progressBar').style.width=(session.seconds?Math.min(100,100*elapsed/session.seconds):0)+'%';if(!counting&&session.lastBpm!==bpm){session.lastBpm=bpm;session.points.push({time:elapsed,bpm});}const target=session.target??bpm;$('liveTempo').textContent=target;$('liveTempoRange').value=target;$('liveTempoRange').style.setProperty('--fill',((target-30)/270*100)+'%');for(const id of ['liveMinus','livePlus','liveTempoRange'])$(id).disabled=counting||paused||silent||session.mode==='ladder'||pauseBusy;$('pauseLabel').textContent=t(paused?'resume':'pause');$('pauseIcon').textContent=paused?'▶':'Ⅱ';$('pause').setAttribute('aria-pressed',String(paused));$('pauseStatus').hidden=!paused;$('pauseStatus').textContent=paused?t('paused'):'';$('bassSilent').hidden=!silent||paused;$('liveTabWrap').hidden=counting;$('liveTab').style.visibility=silent?'hidden':'visible';if(!session.exercise){renderFreeLive(sub,silent?-1:step,bar);}else{if(!counting&&((variableMode(session.mode)&&session.visualSub!==sub)||(session.mode==='accent'&&session.accentBar!==bar))){session.visualSub=sub;session.accentBar=bar;renderTab('liveTab',session.exercise,bar,sub,session.mode,session);lastStep=-2;}highlight(silent?-1:step);}const beats=session.exercise?.beats??session.beats;const beat=counting?Math.max(0,count-1)%beats:step<0?-1:Math.floor(step/sub)%beats;Array.from($('beatLights').children).forEach((el,i)=>el.classList.toggle('on',!silent&&i===beat));$('beatLights').style.visibility=silent?'hidden':'visible';$('liveTimer').style.visibility=silent?'hidden':'visible';$('progressBar').parentElement.style.visibility=silent?'hidden':'visible';$('liveNoteValue').style.visibility=silent?'hidden':'visible';$('liveNoteValue').textContent=gridLabel(sub,lang,beats)+(beats===7?' · 2+2+3':'');$('barLabel').textContent=silent?'':labels('Такт ','Bar ')+(bar+1);},(elapsed,completed)=>{const previous=session;session=null;starting=false;aids.stop();$('start').disabled=false;if(!previous||elapsed<1){show(previous?.kind==='free'?'free':'setup');return;}lastResult={id:globalThis.crypto?.randomUUID?.()??String(Date.now())+'-'+Math.random(),kind:previous.kind??'exercise',exercise:previous.exercise?.id??null,beats:previous.exercise?.beats??previous.beats,sub:previous.exercise?.sub??previous.sub,strings:previous.strings,mode:previous.mode,lessonId:previous.lessonId,lessonIndex:previous.lessonIndex,lessonApproach:previous.lessonApproach,lessonVersion:previous.lessonVersion,lessonBlock:previous.lessonBlock,technique:previous.bassBank,route:previous.route,routeStage:previous.routeStage,paused:previous.paused,audioMuted:previous.audioMuted,reference:previous.referenceUsed??previous.referenceVolume>0,accompaniment:previous.accompanimentEnabled?previous.accompaniment:null,initialBpm:previous.bpm,bpm:previous.lastBpm??previous.bpm,points:previous.points,seconds:completed&&previous.seconds?previous.seconds:Math.floor(elapsed),at:Date.now(),rating:null,completed};history=[lastResult,...history].slice(0,200);save();show('results');renderResult();},error=>{const withSamples=session?.referenceVolume||session?.drumVolume,isFree=session?.kind==='free';starting=false;session=null;aids.stop();$('start').disabled=false;show(isFree?'free':'setup');$(isFree?'freeError':'error').textContent=withSamples?labels('Не удалось загрузить записи. Повтори или отключи сопровождение.','Could not load recordings. Retry or turn accompaniment off.'):t('audioError');});
function renderLiveContext(){if(!session)return;const free=session.kind==='free';$('playing').classList.toggle('free-performance',free);$('liveTitle').textContent=free?t('freePractice'):name(session.exercise);$('liveStageTitle').textContent=guided?labels('Этап ','Stage ')+(checkpoint.index+1)+' / '+checkpoint.items.length:free?'':t('training');$('liveModeLabel').textContent=(free&&session.exercise?name(session.exercise)+' · ':'')+modeLabel(session.mode,lang);$('liveReferenceMix').hidden=!session.referenceEnabled;$('liveReferenceLabel').textContent=labels('Бас-гитара','Bass guitar');$('liveBackingLabel').textContent=session.accompanimentEnabled?labels('Барабаны: ','Drums: ')+accompanimentName(session.accompaniment):labels('Без барабанов','No drums');$('playing').querySelector('.live-volume span').textContent=labels('Метроном','Metronome');$('liveBackingMix').hidden=!session.accompanimentEnabled;$('liveBackingVolume').min=guided&&session.accompanimentEnabled?'10':'0';$('liveBackingMixLabel').textContent=labels('Барабаны','Drums');}
function renderFreeLive(sub,step,bar=0){
 const root=$('liveTab'),key=sub+':'+step+':'+(session.mode==='accent'?bar:0);if(session.visualKey===key)return;session.visualKey=key;
 if(session.visualSub!==sub||!root.querySelector('.free-live-grid')){
  session.visualSub=sub;const count=session.beats*sub,grid=document.createElement('div');
  grid.className='free-live-grid';grid.style.setProperty('--count',count);
  cell(grid,'','pulse-label');
  for(let i=0;i<count;i++){
   const pulse=document.createElement('i');pulse.dataset.freeStep=String(i);pulse.className='pulse-dot'+(i%sub===0?' beat':'');
   if(i%sub===0){const label=document.createElement('span');label.textContent=String(i/sub+1);pulse.append(label);}
   grid.append(pulse);
  }
  if(session.accompanimentEnabled)appendDrumRows(grid,freeDrumPart(session.beats,sub,session.accompaniment),sub,count,true);
  root.replaceChildren(grid);
 }
 root.querySelectorAll('[data-free-step]').forEach(n=>{const i=Number(n.dataset.freeStep);n.classList.toggle('active',i===step);n.classList.toggle('accent',n.classList.contains('pulse-dot')&&session.mode==='accent'&&i%sub===bar%sub);});
 if(step>=0){const dot=root.querySelector('.pulse-dot[data-free-step="'+step+'"]');if(dot){const a=dot.getBoundingClientRect(),b=root.getBoundingClientRect();const inset=root.querySelector('.pulse-label')?.getBoundingClientRect().width??34;if(a.right>b.right||a.left<b.left+inset)root.scrollLeft+=a.left-b.left-b.width/2+inset/2;}}
}
async function startFree(){if(starting||session||document.hidden||(!freeConfig.volume&&!(freeConfig.drumEnabled&&freeConfig.drumVolume)&&!freeConfig.referenceVolume&&!freeExercise()))return;stopBackingPreview();preview?.stop();starting=true;$('freeError').textContent='';freeConfig.masterVolume=100;session={...freeConfig,drumVolume:freeConfig.drumEnabled?freeConfig.drumVolume:0,kind:'free',exercise:freeExercise(),strings,referenceEnabled:!!freeExercise(),referenceUsed:freeConfig.referenceVolume>0,accompanimentEnabled:freeConfig.drumEnabled,volume:freeConfig.volume/100,points:[],paused:false};await beginLive();}
async function start(){if(starting||session||document.hidden)return;preview?.stop();starting=true;$('start').disabled=true;$('error').textContent='';session={...config,drumVolume:config.drumEnabled?config.drumVolume:0,accompanimentEnabled:config.drumEnabled,lessonId:guided?checkpoint.id:null,lessonIndex:guided?checkpoint.index:null,lessonApproach:guided?currentApproach(checkpoint).index:null,lessonVersion:guided?checkpoint.version:null,lessonBlock:guided?checkpoint.block??null:null,route:guided?.id??null,routeStage:guided?.stage??null,paused:false,audioMuted:config.masterVolume===0||config.volume===0,exercise,strings,bpm:setTempo($('bpm').value),volume:config.volume/100,referenceVolume:supportsPreview(exercise,strings)?config.referenceVolume:0,referenceEnabled:supportsPreview(exercise,strings)&&config.referenceVolume>0,referenceUsed:config.referenceVolume>0,points:[]};if(!supportsMode(exercise,config.mode)){session=null;starting=false;$('start').disabled=false;return;}await beginLive();}
async function beginLive(){session.accompanimentEnabled??=session.drumVolume>0;const beats=session.exercise?.beats??session.beats;session.lastBpm=session.bpm;session.points.push({time:0,bpm:session.bpm});$('liveTempoRange').value=session.bpm;$('liveVolume').value=Math.round(session.volume*100);$('liveVolumeValue').textContent=$('liveVolume').value+'%';$('liveReferenceVolume').value=session.referenceVolume??0;$('liveReferenceValue').textContent=$('liveReferenceVolume').value+'%';$('liveBackingVolume').value=session.drumVolume;$('liveBackingValue').textContent=session.drumVolume+'%';$('timerCaption').textContent=t(session.seconds?'remaining':'elapsed');$('liveProgress').hidden=!session.seconds;$('liveTitle').textContent=t(session.mode);$('liveStageTitle').textContent=session.kind==='free'?t('freePractice'):guided?labels('Этап ','Stage ')+(checkpoint.index+1)+' / '+checkpoint.items.length+' · '+name(exercise):name(exercise);$('liveMicStatus').textContent=(session.kind==='free'?labels('Без анализа звука','No audio analysis'):labels('Исполнение оценивается самостоятельно','Self-assessed performance'));$('liveHint').textContent=session.kind==='free'?'':modeInstruction(session.mode,lang)||hint(exercise);$('liveTempo').textContent=session.bpm;for(const id of ['liveTimer','liveNoteValue','beatLights'])$(id).style.visibility='visible';$('progressBar').parentElement.style.visibility='visible';$('liveTimer').textContent=formatTime(session.seconds);$('progressBar').style.width='0%';$('liveSig').textContent=beats+'/'+(beats===7?8:4);$('beatLights').innerHTML=Array.from({length:beats},(_,i)=>'<i>'+(i+1)+'</i>').join('');$('liveTab').style.visibility='visible';lastStep=-2;session.visualSub=variableMode(session.mode)?2:session.exercise?.sub??session.sub;if(!session.exercise){session.visualKey=null;renderFreeLive(session.visualSub,-1);}else renderTab('liveTab',session.exercise,0,session.visualSub,session.mode,session);renderLiveContext();show('playing');aids.start();const current=session;await clock.start(current,loading=>{if(session===current){$('liveMicStatus').textContent=loading?labels('Загрузка звука…','Loading audio…'):(session.kind==='free'?labels('Без анализа звука','No audio analysis'):labels('Исполнение оценивается самостоятельно','Self-assessed performance'));}});if(session===current)starting=false;}
$('start').onclick=start;$('stop').onclick=()=>{if(starting){const isFree=session?.kind==='free';clock.stop();aids.stop();session=null;starting=false;$('start').disabled=false;show(isFree?'free':'setup');}else clock.finish();};
$('bpm').onchange=e=>editTempo(e.target.value);$('bpmRange').oninput=e=>editTempo(e.target.value);$('minus').onclick=()=>editTempo(Number($('bpm').value)-1);$('plus').onclick=()=>editTempo(Number($('bpm').value)+1);
$('patternBtn').onclick=patternDialog;$('prevPattern').onclick=()=>stepPattern(-1);$('nextPattern').onclick=()=>stepPattern(1);$('stageBack').onclick=()=>{if(guided&&checkpoint){draft=restoreDraft(checkpoint);show('training');}else openCatalog(catalogGroup);};
$('durationBtn').onclick=()=>optionsDialog(t('duration'),[30,60,120,300,600,0],config.seconds,v=>v?formatTime(v):t('unlimited'),v=>config.seconds=v);$('setupCount').onclick=()=>optionsDialog(t('countIn'),[0,1,2],config.countIn,String,v=>config.countIn=v);$('setupClick').onclick=()=>{config.subClick=!config.subClick;renderSetup();};$('setupModeSettings').onclick=modeSettings;$('soundBtn').onclick=()=>screen==='free'?freeSoundDialog():soundDialog();$('settingsBtn').onclick=()=>screen==='free'?freeSettingsDialog():settingsDialog();
bindInstrument($('instrumentSelect'),v=>{if(starting||session){renderInstrument($('instrumentSelect'),'bass'+strings,lang);return;}saveFreeSettings();rememberInstrument(v);location.assign(instrumentUrl(v,lang));});
function goTraining(){if(starting||session)return;draft=null;completedLesson=null;show('training');renderGoals();}
$('trainingBtn').onclick=$('homeLogo').onclick=$('catalogBack').onclick=goTraining;$('libraryBtn').onclick=()=>show('free');$('progressBtn').onclick=()=>{renderHistory();show('progress');};$('progressPractice').onclick=()=>show('free');
function liveTempo(value){if(!session)return;const bpm=Math.max(30,Math.min(300,Math.round(Number(value))));if(Number.isFinite(bpm)&&clock.setTempo(bpm)){session.target=bpm;$('liveTempo').textContent=bpm;$('liveTempoRange').value=bpm;}}
$('liveMinus').onclick=()=>liveTempo(Number($('liveTempo').textContent)-1);$('livePlus').onclick=()=>liveTempo(Number($('liveTempo').textContent)+1);$('liveTempoRange').oninput=e=>liveTempo(e.target.value);$('liveVolume').oninput=e=>{if(!session)return;const v=Number(e.target.value);session.volume=v/100;(session.kind==='free'?freeConfig:config).volume=v;if(v===0)session.audioMuted=true;clock.setClick(v);$('liveVolumeValue').textContent=v+'%';if(session.kind==='free')saveFreeSettings();};
$('liveReferenceVolume').oninput=e=>{if(!session?.referenceEnabled)return;const v=Number(e.target.value);session.referenceVolume=v;session.referenceUsed||=v>0;(session.kind==='free'?freeConfig:config).referenceVolume=v;clock.setReference(v);$('liveReferenceValue').textContent=v+'%';if(session.kind==='free')saveFreeSettings();};
$('liveBackingVolume').oninput=e=>{if(!session?.accompanimentEnabled)return;const v=Math.max(guided?10:0,Number(e.target.value));session.drumVolume=v;(session.kind==='free'?freeConfig:config).drumVolume=v;clock.setDrums(v);$('liveBackingValue').textContent=v+'%';if(session.kind==='free')saveFreeSettings();};
async function togglePause(){if(!session||starting||pauseBusy)return;pauseBusy=true;$('pause').disabled=true;try{const ok=await clock.togglePause();if(ok&&session)session.paused=true;}finally{pauseBusy=false;$('pause').disabled=false;}}
$('pause').onclick=togglePause;$('fullscreenPlay').onclick=()=>aids.toggleFullscreen();$('restartPlay').onclick=()=>{if(!session||starting||pauseBusy)return;const isFree=session.kind==='free';clock.stop();aids.stop();session=null;void (isFree?startFree():start());};
document.addEventListener('keydown',e=>{if(!session||e.repeat||e.ctrlKey||e.altKey||e.metaKey||!$('overlay').hidden||['INPUT','SELECT','BUTTON','TEXTAREA'].includes(document.activeElement?.tagName))return;const f={Space:togglePause,KeyR:()=>$('restartPlay').click(),KeyF:()=>aids.toggleFullscreen()}[e.code];if(f){e.preventDefault();void f();}});
for(const id of ['ru','en'])$(id).onclick=()=>{stopBackingPreview();lang=id;renderLanguage();if(session){renderLiveContext();$('liveHint').textContent=session.kind==='free'?'':hint(exercise);}};
document.querySelectorAll('[data-rating]').forEach(b=>b.onclick=()=>{if(!lastResult||lastResult.kind==='free')return;lastResult.rating=b.dataset.rating;if(lastResult.rating==='clean')delete lastResult.difficulty;save();renderResult();});
$('retry').onclick=()=>{if(checkpoint&&lastResult?.lessonId===checkpoint.id){nextLesson();return;}if(lastResult?.kind==='free'){void startFree();return;}if(lastResult)setTempo(nextTempo(lastResult,lastResult.rating));show('setup');};$('back').onclick=()=>{if(lastResult?.kind==='free'){show('free');return;}if(checkpoint&&lastResult?.lessonId===checkpoint.id){draft=restoreDraft(checkpoint);show('training');}else openCatalog(catalogGroup);};$('adjustPractice').onclick=()=>{if(lastResult?.kind==='free'){show('free');return;}if(checkpoint&&lastResult?.lessonId===checkpoint.id){const next=deferLesson(checkpoint,lastResult);if(next){dialog(labels('Отложить упражнение?','Defer exercise?'),'<p>'+labels('Результат сохранится в истории. Этап не будет засчитан; к нему можно вернуться позже.','The result stays in history. This stage will not be credited; return to it later.')+'</p><button class="option" id="confirmDefer">'+labels('Продолжить без зачёта','Continue without credit')+'</button><button class="option" id="cancelDefer">'+labels('Остаться','Stay')+'</button>');$('confirmDefer').onclick=()=>{closeDialog();continueLesson(next);};$('cancelDefer').onclick=closeDialog;}else if(checkpoint.version>=3){storeLesson(retryLesson(checkpoint,lastResult));loadLessonStage();}else loadLessonStage(lastResult.rating==='hard'?Math.max(30,lastResult.initialBpm-5):lastResult.initialBpm);}else show('setup');};
document.addEventListener('visibilitychange',()=>{if(document.hidden&&session){if(starting)$('stop').click();else if(!clock.paused&&!pauseBusy)void togglePause();}});window.addEventListener('pagehide',()=>clock.stop());
function renderPreviewButton(){
 const b=$('previewBass'),active=previewState==='loading'||previewState==='playing';
 b.setAttribute('aria-pressed',String(active));
 const title=previewState==='loading'?labels('Загрузка · отменить','Loading · cancel'):previewState==='playing'?labels('Остановить образец','Stop reference'):labels('Послушать','Listen');
 b.textContent=title;
}
preview=createBassPreview(state=>{
 previewState=state;renderPreviewButton();
 if(state==='idle'||state==='error'){
  previewBar=previewSub=previewStep=-1;
  if(screen==='setup'&&supportsMode(exercise,config.mode))renderTab('setupTab',exercise,0,variableMode(config.mode)?2:exercise.sub);
 }
 if(state==='error')$('error').textContent=labels('Звук образца недоступен. Метроном работает.','Reference audio unavailable. Metronome remains available.');
},({bar,sub,gridStep})=>{
 if(screen!=='setup')return;
 if((variableMode(config.mode)&&previewSub!==sub)||(config.mode==='accent'&&previewBar!==bar)){renderTab('setupTab',exercise,bar,sub);previewStep=-1;}
 previewBar=bar;previewSub=sub;
 if(previewStep!==gridStep){previewStep=gridStep;const root=$('setupTab');root.querySelectorAll('.active').forEach(el=>el.classList.remove('active'));root.querySelectorAll('[data-step="'+gridStep+'"]').forEach(el=>el.classList.add('active'));}
});
$('previewBass').onclick=()=>{if(preview.active){preview.stop();return;}if(screen!=='setup'||!supportsPreview(exercise,strings))return;$('error').textContent='';void preview.start({exercise,strings,bpm:Number($('bpm').value),mode:config.mode,bankId:config.bassBank,volume:config.masterVolume,sound:config.sound,drumVolume:config.drumEnabled?config.drumVolume:0,accompaniment:config.accompaniment});};
document.addEventListener('visibilitychange',()=>{if(document.hidden){preview.stop();stopBackingPreview();}});
window.addEventListener('pagehide',()=>{saveFreeSettings();preview.stop();stopBackingPreview();});
window.addEventListener('beforeunload',event=>{if(starting||session){event.preventDefault();event.returnValue='';}});

function readBrowserRoute(){
 if(screen==='training')return {key:draft?'plan:'+draft.route:'home',page:screen,draft:draft?{...draft}:null};
 if(screen==='library')return {key:'library',page:screen,group:catalogGroup};
 if(['setup','playing','results'].includes(screen)){
  const origin=session?.kind==='free'||screen==='results'&&lastResult?.kind==='free'?'free':guided?'plan':'exercise';
  return {key:screen+':'+origin+(origin==='exercise'?':'+exercise.id:''),page:screen,origin,exercise:exercise.id,group:catalogGroup,config:{...config},bpm:Number($('bpm').value)};
 }
 return {key:screen,page:screen};
}
function restoreBrowserRoute(route){
 if(route.page==='training'){
  if(route.draft&&Object.hasOwn(groups,route.draft.route)&&(!checkpoint||checkpoint.route===route.draft.route)){
   completedLesson=null;draft=checkpoint?restoreDraft(checkpoint):{...route.draft};show('training');
  }else goTraining();return;
 }
 if(route.page==='library'){openCatalog(Object.hasOwn(groups,route.group)?route.group:catalogGroup);return;}
 if(['setup','playing','results'].includes(route.page)){
  if(route.origin==='free'){show('free');return;}
  if(route.origin==='plan'){if(checkpoint)loadLessonStage();else goTraining();return;}
  leaveGuided();catalogGroup=Object.hasOwn(groups,route.group)?route.group:catalogGroup;
  exercise=getExercise(route.exercise,strings);Object.assign(config,route.config);setTempo(route.bpm);renderSetup();show('setup');return;
 }
 if(route.page==='progress'){renderHistory();show('progress');}else if(route.page==='free')show('free');else goTraining();
}
browserNav=createBrowserNavigation({
 readRoute:readBrowserRoute,restoreRoute:restoreBrowserRoute,isBusy:()=>starting||!!session,
 isModalOpen:()=>!$('overlay').hidden,closeModal:closeDialog,
 onBusyBack:()=>{
  dialog(labels('Завершить исполнение?','Finish playing?'),'<p>'+labels('Исполнение будет остановлено. Если игра уже началась и длилась не менее секунды, результат сохранится.','Playback will stop. If at least one second of playing has elapsed, the result will be saved.')+'</p><button class="option" id="historyStay">'+labels('Продолжить играть','Keep playing')+'</button><button class="option" id="historyFinish">'+labels('Завершить исполнение','Finish session')+'</button>');
  $('historyStay').onclick=closeDialog;$('historyFinish').onclick=()=>{closeDialog();$('stop').click();};
 }
});
rememberInstrument('bass'+strings);try{localStorage.setItem(instrumentKey,String(strings));}catch{}setTempo(exercise.bpm);renderLanguage();show('training');

