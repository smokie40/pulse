import {renderThemeToggle} from './studio/theme.js';
import {supportsLiveDrumReference} from './studio/drum-reference-part.js';
import {supportsDrumBacking} from './studio/drum-backing.js';
import {lessonArt} from './bass/lesson-view.js';
import {ensembleTasks,ensembleTask,ensembleGrid,ensembleScore} from './music/ensemble-tasks.js';
import {getExercise as getBassExercise} from './bass/catalog.js';
import {createDrumReference} from './studio/drum-reference.js';
import {createDrumBacking} from './studio/drum-backing.js';
import {readInstrument,rememberInstrument,instrumentUrl,renderInstrument,bindInstrument,setInstrumentDisabled} from './studio/instrument-nav.js';
import {planningHistory} from './storage.js';
import {createNavigation,createScreenPresenter} from './studio/navigation.js';
import {createPlayback} from './studio/playback.js';
import {createDialog} from './studio/dialog.js';
import {createBrowserNavigation} from './studio/browser-navigation.js';
import {bindSettingsDialogs} from './studio/settings-dialogs.js';
import {createProgress} from './studio/progress.js';
import {createMicrophone} from './studio/microphone.js';
import {createPlanJourney} from './studio/plan-journey.js';
import {createPracticeState,subdivisions,stickings} from './studio/practice-state.js';
import {createStudioStorage} from './studio/persistence.js';
import {createTrainingFocus} from './studio/training-focus.js';
import {createTrainingController} from './studio/training-controller.js';
import {createSetupController} from './studio/setup-controller.js';
import {createSessionResults} from './studio/session-results.js';
import {exercises,renderLibrary} from './studio/exercise-catalog.js';
import {translations} from './studio-i18n.js';
import {renderMusicArt,renderRouteArt} from './studio-notation.js';
import {PulseEngine} from './audio';
import {rudiments} from './training';
import {translate} from './i18n';

const $=id=>document.getElementById(id);
const engine=new PulseEngine(),drumBacking=createDrumBacking();
const freeBacking={enabled:false,volume:65};
const freeMaterial={showSticking:false,referenceVolume:70,referenceVoice:'snare'};
const freeExtrasKey='pulse.drums.free.v1';
try{const raw=JSON.parse(localStorage.getItem(freeExtrasKey)||'null');if(raw){if(typeof raw.enabled==='boolean')freeBacking.enabled=raw.enabled;if(Number.isFinite(raw.volume))freeBacking.volume=Math.max(0,Math.min(100,Math.round(raw.volume)));if(typeof raw.showSticking==='boolean')freeMaterial.showSticking=raw.showSticking;if(Number.isFinite(raw.referenceVolume))freeMaterial.referenceVolume=Math.max(0,Math.min(100,Math.round(raw.referenceVolume)));if(['snare','kick'].includes(raw.referenceVoice))freeMaterial.referenceVoice=raw.referenceVoice;}}catch{}
function saveFreeExtras(){try{localStorage.setItem(freeExtrasKey,JSON.stringify({...freeBacking,...freeMaterial}));}catch{}}
function restoreFree(){practice.restoreFree();drumBacking.enabled=freeBacking.enabled;drumBacking.volume=freeBacking.volume;drumBacking.feet=false;}
const storage=createStudioStorage({getStorage:()=>localStorage,onStatus:()=>renderStorageNotice()});
const query=new URLSearchParams(location.search);
const incomingLanguage=query.get('lang');
const instrument=query.get('instrument')==='drums'?'drums':readInstrument();
if(instrument!=='drums'){location.replace(instrumentUrl(instrument,incomingLanguage||storage.readLanguage()||'ru'));}
else rememberInstrument('drums');
let lang=['en','ru'].includes(incomingLanguage)?incomingLanguage:storage.readLanguage()==='en'?'en':'ru',verified=false;
const tr=k=>translate(lang,k),t=k=>k===''?'':translations[lang][k]??tr(k),getLang=()=>lang;
function renderStorageNotice(){const el=$('storageNotice');if(!el)return;const status=storage.status();el.hidden=!status;el.textContent=status?t(status):'';}

const practice=createPracticeState(storage.readSettings());
const plans=createPlanJourney({initialCheckpoint:storage.readCheckpoint(),saveCheckpoint:storage.saveCheckpoint,restoreFreePractice:practice.restoreFree});
const runtime={active:false,starting:false,runVerified:false,requestedBpm:null,session:null,...freeMaterial};
const config=()=>practice.config(plans.active?.items[plans.active.index]?.morphSequence);
function persist(){const isolated=!!plans.active||navigation.practiceOrigin==='exercise';storage.saveSettings(practice.persistedConfig(isolated,plans.active?.items[plans.active.index]?.morphSequence));storage.saveLanguage(lang);if(!isolated){practice.rememberFree();Object.assign(freeMaterial,{showSticking:runtime.showSticking,referenceVoice:runtime.referenceVoice,referenceVolume:runtime.referenceVolume});saveFreeExtras();}}
const focus=createTrainingFocus({initial:storage.readFocus(),initialBpm:practice.values.bpm,getHistory:()=>planningHistory(storage.history),save:storage.saveFocus});
let browserNav=null;
const {open:dialog,close:closeDialog}=createDialog($,{onOpen:()=>browserNav?.modalOpened(),onClose:()=>browserNav?.modalClosed()});
const patternNames=()=>rudiments.map(r=>tr(r.name));
const musicArt=(kind,opts={})=>renderMusicArt(t,kind,opts),routeArt=(x,pending=false)=>renderRouteArt(t,x,pending);
const navigation=createNavigation({plans,present:createScreenPresenter({$,doc:document,scrollTo:(x,y)=>window.scrollTo(x,y),getBusy:()=>microphone.busy||runtime.starting||microphone.connecting,render,getPracticeTab:()=>plans.active||navigation.practiceOrigin==='exercise'?'training':'library'}),loadPlanStep,restoreFree});
const {showPage,openGuide}=navigation;
const micContext=()=>({verified:verified&&!!engine.timingCalibration,engine,micBusy:microphone.busy,calBusy:microphone.busy,micConnecting:microphone.connecting});
const setup=createSetupController({$,doc:document,t,getLang,getWidth:()=>innerWidth,practice,plans,navigation,runtime,engine,getContext:micContext,config,persist,render,patternNames,musicArt,routeArt,dialog,closeDialog});
const setBpm=setup.setBpm;
function loadPlanStep(auto=false){drumBacking.feet=false;const x=plans.prepare(!!(verified&&engine.mic&&engine.timingCalibration));practice.prepareDrill(x);setBpm(x.bpm);showPage('setup');if(auto)void start();}
const training=createTrainingController({$,t,focus,plans,navigation,dialog,closeDialog,getHistory:()=>planningHistory(storage.history),getFreeBpm:()=>practice.free.bpm,getContext:micContext,patternNames,routeArt,skillArt:musicArt,loadPlanStep});
const progress=createProgress({$,t,getState:()=>({historyData:storage.history,lang,active:runtime.active,starting:runtime.starting,calBusy:microphone.busy}),initialRudiment:focus.values.rudiment,initialSub:focus.values.sub,stickings,subdivisions,patternNames,exercises,importBackup:storage.importBackup,exportBackup:storage.exportBackup,renderStorageNotice,startProbe:training.startProbe});
const results=createSessionResults({$,doc:document,t,tr,engine,runtime,plans,storage,getLang,exercises,patternNames,stickings,subdivisions,routeArt,suggestion:training.suggestion,navigation,loadPlanStep});
const microphone=createMicrophone({$,t,tr,engine,getState:()=>({page:navigation.page,active:runtime.active,guidePurpose:navigation.guidePurpose,guideReturnSetup:navigation.guideReturnSetup,verified,...practice.values,planRun:plans.active}),setSensitivity:v=>practice.patch({sensitivity:v}),setVolume:v=>practice.patch({volume:v}),setVerified:v=>{verified=v;},setRunVerified:v=>{runtime.runVerified=v;},config,persist,render,stop,openGuide,storage,onDone:()=>showPage('training')});
const playback=createPlayback({$,t,engine,runtime,drumBacking,getLang,getContext:()=>({page:navigation.page,planRun:plans.active,origin:navigation.practiceOrigin,showSticking:runtime.showSticking,referenceVolume:runtime.referenceVolume,referenceVoice:runtime.referenceVoice,verified,micBusy:microphone.busy,micConnecting:microphone.connecting}),config,setBpm,setActualBpm:value=>practice.patch({bpm:value}),showPage,loadPlanStep,openGuide,setGuideReturnProgress:navigation.setGuideReturnProgress,saveSession:results.saveSession,render,subdivisions,restoreConfig:cfg=>practice.apply(cfg),setBackingVolume:value=>{drumBacking.volume=value;if(navigation.practiceOrigin==='free'){freeBacking.volume=value;saveFreeExtras();}},setVolume:value=>{practice.patch({volume:value});microphone.reset();}});
function start(){drumReference.stop();return playback.start();}
function stop(){playback.stop();}
bindSettingsDialogs({$,t,tr,dialog,drumBacking,getLang,closeDialog,config,patchPractice:practice.patch,getContext:()=>({active:runtime.active,starting:runtime.starting,planRun:plans.active,micBusy:microphone.busy}),engine,persist,render,resetCal:microphone.reset,previewError:microphone.previewError});

const referenceButton=document.createElement('button');referenceButton.id='previewDrum';referenceButton.type='button';referenceButton.className='text-action';referenceButton.hidden=true;
const scoreActions=document.createElement('section');scoreActions.className='ensemble-controls';
const backingGroup=document.createElement('div');backingGroup.className='ensemble-select';const backingLabel=document.createElement('span');backingLabel.textContent='Сопровождение';const backingChoices=document.createElement('div');backingChoices.className='ensemble-options';const backingOff=document.createElement('button');backingOff.type='button';backingOff.className='ensemble-option';referenceButton.className='ensemble-preview';
const backingButton=document.createElement('button');backingButton.id='drumBacking';backingButton.type='button';backingButton.className='ensemble-option';
const bassMix=document.createElement('label');bassMix.className='drum-bass-mix';bassMix.innerHTML='<span id="bassMixLabel"></span><input id="drumBassLevel" type="range" min="0" max="100" aria-label="Bass volume"><output id="drumBassValue"></output>';backingChoices.append(backingOff,backingButton,bassMix);backingGroup.append(backingLabel,backingChoices);scoreActions.append(backingGroup,referenceButton);$('setup').querySelector('.score').insertAdjacentElement('beforebegin',scoreActions);
const sectionTask=()=>ensembleTask(drumBacking.task);
const footTask=()=>drumBacking.feet&&drumBacking.enabled&&config().mode==='steady'&&config().beats===4&&config().sub===4&&config().rudiment==='RL';
function renderBacking(){
 const available=supportsDrumBacking(config(),{planRun:plans.active,mic:engine.mic});
 backingGroup.hidden=!available;backingButton.hidden=!available;backingButton.disabled=backingOff.disabled=runtime.starting||runtime.active;
 backingLabel.textContent=lang==='ru'?'Басовое сопровождение':'Bass accompaniment';backingOff.textContent=lang==='ru'?'Без баса':'No bass';
 if(!plans.active&&navigation.page==='setup'&&navigation.practiceOrigin==='free')drumBacking.enabled=available&&freeBacking.enabled;
 else if(!available&&!plans.active&&navigation.page==='setup')drumBacking.enabled=false;
 backingOff.setAttribute('aria-pressed',String(!drumBacking.enabled));
 if(drumBacking.feet&&!footTask())drumBacking.feet=false;
 backingButton.textContent=sectionTask()?getBassExercise(sectionTask().exercise,4)[lang]:(lang==='ru'?'Басовый рифф E':'E bass riff');
 backingButton.setAttribute('aria-pressed',String(drumBacking.enabled));
 const foot=footTask(),ensemble=sectionTask();$('setup').classList.toggle('ensemble-setup',!!ensemble&&available);backingOff.hidden=foot||!!ensemble;backingButton.disabled=backingButton.disabled||foot||!!ensemble;bassMix.hidden=!available||!drumBacking.enabled;$('bassMixLabel').textContent=lang==='ru'?'Бас':'Bass';$('drumBassLevel').value=drumBacking.volume;$('drumBassValue').textContent=drumBacking.volume+'%';$('drumBassLevel').style.setProperty('--fill',drumBacking.volume+'%');
 $('drumBassLevel').disabled=runtime.starting||runtime.active;
 if(navigation.page==='setup'&&available&&(foot||ensemble)){$('settingsBtn').disabled=true;$('setupMic').disabled=true;for(const id of ['timeSignature','prevPattern','nextPattern','patternBtn'])$(id).disabled=true;$('choices').querySelectorAll('button').forEach(b=>b.disabled=true);}
 if(navigation.page==='setup'&&ensemble&&available){$('setup').querySelector('h1').textContent=ensemble[lang];$('setup').querySelector('[data-t=intro]').textContent=ensemble.cue[lang==='ru'?0:1];$('staff').innerHTML=ensembleGrid(ensemble.id,lang);$('setup').querySelector('.legend').textContent='';}
 if(navigation.page==='setup'&&footTask()){
  $('setup').querySelector('h1').textContent=lang==='ru'?'Двойная педаль под басовый рифф':'Double kick over bass riff';
  $('setup').querySelector('[data-t=intro]').textContent=lang==='ru'?'Играй шестнадцатые ногами R/L. Сохраняй ровную атаку независимо от риффа.':'Alternate R/L feet on sixteenths; keep the attacks even independently of the riff.';
 }
}
backingButton.onclick=()=>{if(backingButton.hidden||backingButton.disabled)return;drumBacking.enabled=true;if(navigation.practiceOrigin==='free'){freeBacking.enabled=true;saveFreeExtras();}render();};backingOff.onclick=()=>{drumBacking.enabled=false;if(navigation.practiceOrigin==='free'){freeBacking.enabled=false;saveFreeExtras();}render();};$('drumBassLevel').oninput=e=>{drumReference.stop();drumBacking.volume=Number(e.target.value);if(navigation.practiceOrigin==='free'){freeBacking.volume=drumBacking.volume;saveFreeExtras();}$('drumBassValue').textContent=drumBacking.volume+'%';};
const drumReference=createDrumReference({button:referenceButton,staff:$('staff'),getConfig:()=>({...config(),ensembleTask:drumBacking.task,referenceVoice:footTask()?'kick':navigation.practiceOrigin==='free'?runtime.referenceVoice:'snare'}),drumBacking,canUseBacking:()=>supportsDrumBacking(config(),{planRun:plans.active,mic:engine.mic}),getLang,canPreview:()=>navigation.page==='setup'&&(navigation.practiceOrigin==='exercise'||!!plans.active||runtime.showSticking)&&!runtime.active&&!runtime.starting&&!engine.mic&&!microphone.busy&&!microphone.connecting,onError:()=>{$('practiceError').textContent=getLang()==='ru'?'Звук образца недоступен. Метроном работает.':'Reference audio unavailable. Metronome remains available.';}});
document.addEventListener('pointerdown',e=>{if(drumReference.active&&!referenceButton.contains(e.target))drumReference.stop();},true);
document.addEventListener('keydown',e=>{if(drumReference.active&&e.target!==referenceButton)drumReference.stop();},true);
document.addEventListener('visibilitychange',()=>{if(document.hidden)drumReference.stop();});
window.addEventListener('pagehide',()=>drumReference.stop());
window.addEventListener('beforeunload',event=>{if(runtime.active||runtime.starting){event.preventDefault();event.returnValue='';}});

const clickMix=document.createElement('label');clickMix.className='drum-click-mix';clickMix.innerHTML='<span id="drumClickLabel"></span><input id="drumClickLevel" type="range" min="0" max="100"><output id="drumClickValue"></output>';scoreActions.insertBefore(clickMix,referenceButton);
$('drumClickLevel').oninput=e=>{drumReference.stop();const value=Number(e.target.value);practice.patch({volume:value});engine.configureSound(config());microphone.reset();persist();$('drumClickValue').textContent=value+'%';};
const freeModes=document.createElement('section');freeModes.id='drumFreeModes';freeModes.className='drum-free-modes';$('setup').querySelector('.setup-parameters').after(freeModes);
const referenceMix=document.createElement('section');referenceMix.id='drumReferenceSetup';referenceMix.className='drum-reference-setup';referenceMix.innerHTML='<div class="ensemble-options"><button type="button" id="drumRefSnare" class="ensemble-option"></button><button type="button" id="drumRefKick" class="ensemble-option"></button></div><label class="drum-click-mix"><span id="drumRefLabel"></span><input id="drumRefLevel" type="range" min="0" max="100"><output id="drumRefValue"></output></label><p id="drumRefHint" class="subtle"></p>';scoreActions.after(referenceMix);
$('drumRefSnare').onclick=()=>{runtime.referenceVoice='snare';render();};$('drumRefKick').onclick=()=>{runtime.referenceVoice='kick';render();};$('drumRefLevel').oninput=e=>{drumReference.stop();runtime.referenceVolume=Number(e.target.value);freeMaterial.referenceVolume=runtime.referenceVolume;saveFreeExtras();$('drumRefValue').textContent=runtime.referenceVolume+'%';$('drumRefLevel').style.setProperty('--fill',runtime.referenceVolume+'%');};
const stickingGuide=document.createElement('button');stickingGuide.type='button';stickingGuide.id='stickingGuide';stickingGuide.className='ensemble-option';$('setup').querySelector('.pattern-nav').before(stickingGuide);
stickingGuide.onclick=()=>{runtime.showSticking=true;render();};
const ownPart=document.createElement('button');ownPart.id='drumOwnPart';ownPart.type='button';ownPart.className='ensemble-option';stickingGuide.before(ownPart);ownPart.onclick=()=>{runtime.showSticking=false;render();};
const drumMaterial=document.createElement('div');drumMaterial.className='free-material-select';drumMaterial.id='drumFreeMaterial';const materialTitle=document.createElement('h2');const materialOptions=document.createElement('div');materialOptions.className='ensemble-options';materialOptions.append(ownPart,stickingGuide);drumMaterial.append(materialTitle,materialOptions);$('setup').querySelector('.setup-intro').append(drumMaterial);
// Use the same action strip and channel appearance as the bass workspace.
const drumActions=$('setup').querySelector('.action-area'),drumActionButtons=document.createElement('div');
drumActionButtons.className='workspace-action-buttons';drumActionButtons.append(referenceButton,$('start'));drumActions.append(drumActionButtons);
$('setup').querySelector('.setup-intro').append($('stageCue'));
for(const [label,input] of [[bassMix,$('drumBassLevel')],[clickMix,$('drumClickLevel')],[referenceMix.querySelector('label'),$('drumRefLevel')]]){
 label.classList.add('mix-channel');
 input.addEventListener('input',()=>input.style.setProperty('--fill',input.value+'%'));
}
const browse=document.createElement('button');browse.type='button';browse.id='drumBrowseExercises';browse.className='ensemble-preview exercise-browse';$('skillPath').after(browse);browse.onclick=()=>showPage('library');
function renderFreeControls(){
 const free=!plans.active&&navigation.practiceOrigin==='free',setupVisible=navigation.page==='setup';
 if(setupVisible){const panel=$('setup').querySelector('.setup-parameters'),score=$('setup').querySelector('.score'),strip=$('setup').querySelector('.setup-parameter-strip');if(free){if(strip.parentElement!==panel)panel.append(strip);if(score.nextElementSibling!==freeModes)freeModes.before(score);if(scoreActions.previousElementSibling!==freeModes)freeModes.after(scoreActions);if(referenceMix.previousElementSibling!==scoreActions)scoreActions.after(referenceMix);}else{if(score.nextElementSibling!==panel)panel.before(score);if(scoreActions.previousElementSibling!==panel)panel.after(scoreActions);if(referenceMix.previousElementSibling!==scoreActions)scoreActions.after(referenceMix);}}drumMaterial.hidden=!free;materialTitle.textContent=lang==='ru'?'Что играть':'What to play';freeModes.hidden=!free;stickingGuide.hidden=!free;ownPart.hidden=!free;referenceMix.hidden=!free||!runtime.showSticking||!setupVisible;$('setup').classList.toggle('free-drum-setup',free);
 $('setup').querySelector('.pattern-nav').hidden=free&&!runtime.showSticking;
 stickingGuide.textContent=lang==='ru'?'Готовый рисунок':'Ready-made pattern';ownPart.textContent=lang==='ru'?'Своя партия':'Own part';ownPart.setAttribute('aria-pressed',String(!runtime.showSticking));stickingGuide.setAttribute('aria-pressed',String(runtime.showSticking));
 browse.innerHTML='<span><strong>'+(lang==='ru'?'Отдельное упражнение':'Single exercise')+'</strong><small>'+(lang==='ru'?'Выбери любое упражнение из каталога и настрой его самостоятельно.':'Choose any exercise from the catalog and set it up yourself.')+'</small></span><span class="browse-arrow" aria-hidden="true"></span>';
 clickMix.hidden=!free||!setupVisible;
 if(!free||!setupVisible){if(setupVisible&&!plans.active&&navigation.practiceOrigin==='exercise')$('start').querySelector('span').textContent=config().mode==='adaptive'&&!(verified&&engine.mic)?t('checkMicToStart'):lang==='ru'?'Начать упражнение':'Start exercise';return;}
 $('drumClickLabel').textContent=lang==='ru'?'Метроном':'Metronome';$('drumClickLevel').value=config().volume;$('drumClickValue').textContent=config().volume+'%';$('drumClickLevel').style.setProperty('--fill',config().volume+'%');$('drumClickLevel').disabled=runtime.starting||runtime.active;
 $('setup').querySelector('.legend').textContent=runtime.showSticking?(runtime.referenceVoice==='kick'?(lang==='ru'?'R — правая нога · L — левая':'R — right foot · L — left foot'):t('legend')):(lang==='ru'?'Ритмическая сетка · играй свой рисунок':'Rhythm grid · play your own pattern');
 const cfg=config(),canReference=!engine.mic&&supportsLiveDrumReference(cfg);$('drumRefSnare').textContent=lang==='ru'?'Малый барабан':'Snare';$('drumRefKick').textContent=lang==='ru'?'Бочка':'Kick';$('drumRefSnare').setAttribute('aria-pressed',String(runtime.referenceVoice==='snare'));$('drumRefKick').setAttribute('aria-pressed',String(runtime.referenceVoice==='kick'));$('drumRefLabel').textContent=lang==='ru'?'Барабанный образец':'Drum guide';$('drumRefLevel').value=runtime.referenceVolume;$('drumRefValue').textContent=runtime.referenceVolume+'%';for(const id of ['drumRefLevel','drumRefSnare','drumRefKick'])$(id).disabled=!canReference||runtime.starting;$('drumRefHint').textContent=canReference?(lang==='ru'?'Играй вместе с образцом или убавь его до нуля.':'Play along or turn the guide down to zero.'):(lang==='ru'?'Звуковой образец недоступен при анализе ударов или в этом режиме.':'Audio guide is unavailable with hit analysis or in this mode.');$('setup').querySelector('h1').textContent=lang==='ru'?'Свободная практика':'Free practice';$('setup').querySelector('[data-t=intro]').textContent=lang==='ru'?'':' ';
 $('setup').querySelector('[data-t=intro]').hidden=true;
 $('start').querySelector('span').textContent=cfg.mode==='adaptive'&&!(verified&&engine.mic)?t('checkMicToStart'):lang==='ru'?'Начать играть':'Start playing';
 freeModes.innerHTML='<h2>'+(lang==='ru'?'Режим':'Mode')+'</h2><div class="drum-free-mode-grid">'+exercises.map(e=>'<button type="button" class="free-mode" data-free-mode="'+e.id+'" aria-pressed="'+(cfg.mode===e.id)+'">'+musicArt(e.id,cfg)+'<span>'+e[lang][0]+'</span></button>').join('')+'</div>';
 freeModes.querySelectorAll('button').forEach(b=>{b.disabled=runtime.starting;b.onclick=()=>{practice.patch({mode:b.dataset.freeMode});render();};});
 if(engine.mic){$('setupMic').textContent+=lang==='ru'?' · анализ по ритмической сетке':' · rhythm-grid analysis';}
}
function openFree(){if(runtime.active||runtime.starting||microphone.busy||microphone.connecting)return;drumBacking.enabled=freeBacking.enabled;drumBacking.volume=freeBacking.volume;drumBacking.feet=false;Object.assign(runtime,freeMaterial);navigation.openFree();}
function renderDrumLibrary(){
 renderLibrary({$,t,lang,musicArt});$('library').querySelector('h1').textContent=lang==='ru'?'Упражнения':'Exercises';
 let section=$('ensembleLibrary');if(!section){section=document.createElement('section');section.id='ensembleLibrary';section.className='music-library';$('exerciseLibrary').before(section);}
 section.innerHTML='<h2>'+(lang==='ru'?'Играть с басом':'Play with bass')+'</h2><div class="music-choices"><button class="music-choice" data-ensemble="double-kick"><span class="music-choice-copy"><strong>'+(lang==='ru'?'Двойная педаль под бас':'Double kick over bass')+'</strong><small>'+(lang==='ru'?'16-е · оригинальный рифф E':'16ths · original E riff')+'</small></span><span class="music-choice-art">'+lessonArt(getBassExercise('pedal-riff',4),4)+'</span></button>'+ensembleTasks.map(task=>'<button class="music-choice" data-ensemble="'+task.id+'"><span class="music-choice-copy"><strong>'+task[lang]+'</strong><small>'+getBassExercise(task.exercise,4)[lang]+'</small></span><span class="music-choice-art">'+lessonArt(getBassExercise(task.exercise,4),4,'steady',task.backing)+'</span></button>').join('')+'</div>';
 let modeHeading=$('drumModeHeading');if(!modeHeading){modeHeading=document.createElement('h2');modeHeading.id='drumModeHeading';modeHeading.className='music-mode-heading';$('exerciseLibrary').before(modeHeading);}modeHeading.textContent=lang==='ru'?'Ритмические режимы':'Rhythm modes';
 for(const tile of section.querySelectorAll('button')){tile.disabled=!!engine.mic;tile.onclick=()=>{if(tile.disabled||engine.mic)return;const task=ensembleTask(tile.dataset.ensemble);navigation.openExercise(()=>{practice.patch({mode:'steady',beats:4,sub:4,pattern:0,...(task?{bpm:ensembleScore(task.id).exercise.bpm}:{})});drumBacking.volume=65;if(task)drumBacking.task=task.id;else drumBacking.feet=true;});};}

 if(engine.mic){const p=document.createElement('p');p.className='subtle';p.textContent=lang==='ru'?'Для игры с басом отключи анализ в разделе звука.':'Disable microphone analysis to play with bass.';section.append(p);}
}
const views={library:renderDrumLibrary,results:results.render,training:training.render,progress:progress.render,lab:microphone.render};
function render(){
 drumReference.stop();
 renderStorageNotice();
 if(!runtime.active)persist();
 document.documentElement.lang=lang;
 renderThemeToggle($('themeToggle'),lang);
 const homeLabel=lang==='ru'?'К тренировкам':'Back to training';
 $('homeLogo').title=$('homeLogo').ariaLabel=homeLabel;
 $('homeLogo').disabled=runtime.active||runtime.starting||microphone.busy||microphone.connecting;
 $('catalogBack').textContent=lang==='ru'?'К тренировкам':'Back to training';
 $('labBack').textContent=lang==='ru'?'Назад':'Back';
 $('labBack').hidden=!!navigation.guidePurpose;
 $('labBack').disabled=runtime.active||runtime.starting||microphone.busy||microphone.connecting;
 renderInstrument($('instrumentSelect'),'drums',lang);setInstrumentDisabled($('instrumentSelect'),runtime.active||runtime.starting||microphone.busy||microphone.connecting);
 document.querySelectorAll('[data-t]').forEach(el=>el.textContent=t(el.dataset.t));
 ['ru','en'].forEach(l=>{$(l).classList.toggle('on',l===lang);$(l).setAttribute('aria-pressed',l===lang);});
 setup.renderFields();
 views[navigation.page]?.();
 $('setup').querySelector('.legend').textContent=t('legend');
 setBpm(practice.values.bpm,false);
 $('soundBtn').title=$('soundBtn').ariaLabel=t('sound');$('labBtn').title=$('labBtn').ariaLabel=t('micToolLabel');
 $('settingsBtn').title=$('settingsBtn').ariaLabel=t('settings');
 setup.renderGuided();renderFreeControls();renderBacking();drumReference.render();browserNav?.sync();
}

$('libraryBtn').onclick=openFree;
$('exerciseLibrary').onclick=e=>{const b=e.target.closest('[data-mode]');if(!b||b.disabled)return;navigation.openExercise(()=>{drumBacking.enabled=false;practice.patch({mode:b.dataset.mode});})};
$('repeatPractice').onclick=()=>{if(!runtime.session)return;const free=runtime.session.origin==='free';if(plans.active&&runtime.session.planRef===plans.active&&!runtime.session.completed){loadPlanStep(false);return;}plans.leave();practice.apply(runtime.session.cfg);showPage('setup');if(free)void start();};$('otherExercise').onclick=()=>{if(runtime.session?.origin==='free')openFree();else showPage('library');};$('adjustPractice').onclick=()=>{plans.leave();if(runtime.session)practice.apply(runtime.session.cfg);showPage('setup')};
$('trainingBtn').onclick=()=>showPage('training');$('homeLogo').onclick=$('catalogBack').onclick=()=>{if(runtime.active||runtime.starting||microphone.busy||microphone.connecting)return;showPage('training');};$('progressBtn').onclick=()=>showPage('progress');$('labBtn').onclick=navigation.showLab;$('labBack').onclick=()=>{if(!runtime.active&&!runtime.starting&&!microphone.busy&&!microphone.connecting)navigation.backFromLab();};$('progressPractice').onclick=openFree;
$('stageBack').onclick=()=>navigation.backFromPractice();
$('start').onclick=start;$('stop').onclick=playback.finish;$('pause').onclick=playback.togglePause;
['ru','en'].forEach(l=>$(l).onclick=()=>{lang=l;render();});
document.addEventListener('keydown',e=>{if(e.repeat||e.ctrlKey||e.metaKey||e.altKey||!$('overlay').hidden||['INPUT','SELECT','TEXTAREA'].includes(document.activeElement?.tagName)||document.activeElement?.isContentEditable)return;if(runtime.active){const action={Space:playback.togglePause,KeyR:playback.restart,KeyF:playback.fullscreen}[e.code];if(action){e.preventDefault();void action();}}else if(e.code==='Space'&&navigation.page==='setup'&&!['BUTTON','A'].includes(document.activeElement?.tagName)){e.preventDefault();void start();}});
document.addEventListener('visibilitychange',()=>{if(document.hidden){void playback.pauseForVisibility();}else if(!runtime.active){render();void microphone.onVisible();}});
window.addEventListener('resize',()=>{if(!runtime.active) render()});
bindInstrument($('instrumentSelect'),v=>{if(v==='drums'||runtime.active||runtime.starting||microphone.busy||microphone.connecting){renderInstrument($('instrumentSelect'),'drums',lang);return;}saveFreeExtras();rememberInstrument(v);engine.disableMic();location.assign(instrumentUrl(v,lang));});
function readBrowserRoute(){
 const page=navigation.page,origin=plans.active?'plan':navigation.practiceOrigin;
 if(page==='training')return {key:navigation.trainingDetail?'plan:'+focus.values.skill:'home',page,detail:navigation.trainingDetail,focus:focus.values};
 if(page==='lab')return {key:'lab:'+(navigation.guidePurpose??'manual'),page,purpose:navigation.guidePurpose,context:navigation.guideProbeContext};
 if(['setup','playing','results'].includes(page))return {key:page+':'+origin+(origin==='exercise'?':'+(drumBacking.task??practice.values.mode):''),page,origin,config:config(),feet:drumBacking.feet,backing:drumBacking.enabled,ensembleTask:drumBacking.task};
 return {key:page,page};
}
function restoreBrowserRoute(route){
 if(route.page==='training'){
  if(route.detail&&route.focus&&(!plans.checkpoint||plans.checkpoint.skill===route.focus.skill))focus.patch(route.focus);
  showPage('training',!!route.detail);return;
 }
 if(route.page==='lab'){if(route.purpose)navigation.openGuide(route.purpose,route.context);else navigation.showLab();return;}
 if(['setup','playing','results'].includes(route.page)){
  if(route.origin==='plan'){
   plans.leave();
   if(plans.checkpoint){plans.resume();loadPlanStep(false);}else showPage('training');
  }else if(route.origin==='exercise'){
   navigation.openExercise(()=>{practice.apply(route.config);drumBacking.feet=!!route.feet;drumBacking.enabled=!!route.backing;if(route.ensembleTask)drumBacking.task=route.ensembleTask;});
  }else openFree();
  return;
 }
 showPage(['progress','library','skills'].includes(route.page)?route.page:'training');
}
browserNav=createBrowserNavigation({
 readRoute:readBrowserRoute,restoreRoute:restoreBrowserRoute,
 isBusy:()=>runtime.active||runtime.starting||microphone.busy||microphone.connecting,
 isModalOpen:()=>!$('overlay').hidden,closeModal:closeDialog,
 onBusyBack:()=>{
  if(!runtime.active){dialog(lang==='ru'?'Операция ещё выполняется':'Operation in progress','<p>'+(lang==='ru'?'Дождитесь завершения текущей операции.':'Wait for the current operation to finish.')+'</p>');return;}
  dialog(lang==='ru'?'Завершить исполнение?':'Finish playing?','<p>'+(lang==='ru'?'Исполнение будет остановлено. Если игра уже началась и длилась не менее секунды, результат сохранится.':'Playback will stop. If at least one second of playing has elapsed, the result will be saved.')+'</p><button class="option" id="historyStay">'+(lang==='ru'?'Продолжить играть':'Keep playing')+'</button><button class="option" id="historyFinish">'+(lang==='ru'?'Завершить исполнение':'Finish session')+'</button>');
  $('historyStay').onclick=closeDialog;$('historyFinish').onclick=()=>{closeDialog();void playback.finish();};
 }
});
showPage('training');
