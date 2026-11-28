import {makeCalibration,restoreCalibration} from './calibration-cache.js';
import {steps,dbfs,detect} from '../calibration';
import {learnPadProfile,countProfile,spectralFrames,restoreTraining} from '../pad-profile';

export function createMicrophone({$,t,tr,engine,getState,setSensitivity,setVolume,setVerified,setRunVerified,config,persist,render,stop,openGuide,storage=null,onDone=()=>{}}){
let micConnecting=false,calBusy=false,stage=0,calResults=Array(6).fill(null),profile=null,trainingCaptures=[],learnFailed=false,calError='',calCountdown='',calLive=0,latencyBusy=false,latencyAttempted=false,restored=false,saved=storage?.readCalibration()??null,micWanted=storage?.readMicWanted()??false,connectionEpoch=0,feedback=null,profileSaved=false;
const targets=steps.map(s=>s.expected);
const eventCount=c=>c?.profileCount??c?.liveCount;
const stagePass=(c,i)=>!!profile&&!!c&&(c.cached===true&&restored&&[0,2,3].includes(i)||spectralFrames(c)&&eventCount(c)===targets[i]&&(c.profileCount!==undefined||detect(c.frames,profile.sensitivity)===targets[i]));
function resetCal(clearSaved=true){setVerified(false);engine.recognitionReady=false;engine.setPadProfile(null);profile=null;restored=false;trainingCaptures=[];learnFailed=false;calResults=Array(6).fill(null);stage=0;calError='';feedback=null;profileSaved=false;if(clearSaved!==false){saved=null;storage?.saveCalibration(null);}if(getState().page==='lab')renderLab();else if(!getState().active)render();}
function remember(){const next=makeCalibration(profile,config(),engine.calibrationDevice);profileSaved=false;if(next){saved=next;profileSaved=storage?.saveCalibration(next)===true;}return profileSaved;}
function want(value){micWanted=value;storage?.saveMicWanted(value);}
function restoreSaved(){const candidate=restoreCalibration(saved,config(),engine.calibrationDevice);if(!candidate)return false;profile=candidate;restored=true;profileSaved=true;setVerified(false);engine.setPadProfile(candidate);calResults=Array(6).fill(null);for(const i of [0,2,3])calResults[i]={cached:true,profileCount:targets[i]};stage=1;feedback={kind:'restored'};return true;}
function attachMicEnd(){const stream=engine.stream,track=stream?.getAudioTracks()[0];track?.addEventListener('ended',()=>{if(engine.stream!==stream)return;connectionEpoch++;if(getState().active){setRunVerified(false);stop()}engine.disableMic();resetCal(false);render();},{once:true});track?.addEventListener('mute',()=>{if(engine.stream!==stream)return;if(getState().active&&!engine.paused){setRunVerified(false);engine.recognitionReady=false;}if(!getState().active&&!calBusy)render();});track?.addEventListener('unmute',()=>{if(engine.stream===stream&&!getState().active&&!calBusy)render();});}
async function connectMic(onlyConnect=false){if(micConnecting||calBusy||getState().active||onlyConnect===true&&engine.mic)return;micConnecting=true;calError='';render();try{if(engine.mic){want(false);connectionEpoch++;engine.disableMic();resetCal(false)}else{const epoch=++connectionEpoch;await engine.enableMic(getState().sensitivity);if(epoch!==connectionEpoch)return;want(true);engine.configureSound(config());attachMicEnd();resetCal(false);restoreSaved()}}catch{calError='micError'}finally{micConnecting=false;render()}}
async function onVisible(){
 if(getState().active||calBusy||micConnecting)return;
 if(engine.mic&&engine.ctx?.state==='closed'){connectionEpoch++;engine.disableMic();resetCal(false);}
 if(engine.mic){if(engine.ctx?.state==='suspended')void engine.ctx.resume().catch(()=>{});render();return;}
 // Only reconnect automatically with an already running audio context and explicit prior consent.
 // Never show an unsolicited permission dialog on page load.
 if(!micWanted||engine.ctx?.state!=='running'||typeof navigator==='undefined'||!navigator.permissions?.query)return;
 const epoch=connectionEpoch;
 try{const permission=await navigator.permissions.query({name:'microphone'});if(permission.state==='granted'&&epoch===connectionEpoch&&micWanted&&!engine.mic&&!document.hidden)await connectMic(true);}catch{}
}
function renderLatency(){const v=engine.timingCalibration;const offset=config().offset??0;const status=latencyBusy?t('latencyMeasuring'):v?t('latencyMeasured')+' '+v.offsetMs+' ms · '+t('latencySpread')+' '+v.jitterMs+' ms · '+v.trials+'/7':(engine.micMuted?t('micTemporarilyMuted'):latencyAttempted?t('latencyFailed'):t('latency'))+' '+t('manualOffset')+' '+offset+' ms';if($('latencyStatus').textContent!==status)$('latencyStatus').textContent=status;$('measureLatency').disabled=calBusy||micConnecting||!engine.mic||!!engine.micMuted||!getState().volume;$('measureLatency').textContent=t(v?'latencyRepeat':'latencyStart');}
async function performLatency(){latencyBusy=true;latencyAttempted=true;renderLatency();$('calStart').textContent=t('latencyMeasuring');try{await engine.measureLatency(config());}catch{}finally{latencyBusy=false;renderLatency();}}
async function manualLatency(){if(calBusy||micConnecting||!engine.mic||getState().active)return;calBusy=true;renderLab();try{await performLatency();}finally{calBusy=false;renderLab();}}
function updateMeter(){if(getState().page!=='lab')return;renderLatency();const db=dbfs(engine.meterRms);$('meterDb').textContent=engine.mic?Math.round(db)+' dBFS':'— dBFS';Array.from($('signalMeter').children).forEach((el,i)=>el.classList.toggle('on',engine.mic&&i/32<(db+100)/100))}
function stageTitle(i){return i===1?t(profile?'calClickRecheck':'calClickLearn'):t('stageNames')[i];}
function renderFeedback(pass){
 const el=$('calFeedback');el.hidden=!feedback||pass;el.className='cal-feedback'+(feedback?' '+feedback.kind:'');
 if(!feedback||pass){el.textContent='';return;}
 const {kind,i,count,replay}=feedback;
 const title=kind==='learned'?t('calModelReady'):kind==='restored'?t('padRestorePhase'):kind==='learnFailed'?t('calModelFailed'):kind==='invalid'?t('calInvalidCapture'):kind==='interrupted'?t('calError'):stageTitle(i)+' · '+t(kind==='passed'?'calStagePassed':kind==='failed'?'calStageFailed':'calStageCaptured');
 let detail=Number.isInteger(count)?t(kind==='captured'||kind==='learnFailed'?'calPreliminary':'calDetected')+' '+count+' / '+targets[i]+'.':'';
 if(kind==='failed'&&Number.isInteger(replay)&&replay!==count)detail+=' '+t('calReplayCount')+' '+replay+' / '+targets[i]+'.';
 if(kind==='learned')detail=t('calLearnedDetail');
 if(kind==='learnFailed')detail=t('calLearnFailedDetail')+' '+t('calRetryStage')+': '+stageTitle(stage)+'.';
 if(kind==='invalid'||kind==='interrupted')detail=t('calRetryOnly');
 if(kind==='failed')detail+=' '+t('calRetryOnly');
 el.textContent=title+(detail?' — '+detail.trim():'');
}
function renderLab(){const {page,guidePurpose,guideReturnSetup,verified,volume,sensitivity,sound}=getState();if(page!=='lab')return;$('lab').classList.toggle('guided',!!guidePurpose);$('guideHead').hidden=!guidePurpose;$('guideContinue').hidden=!guidePurpose||!verified||!engine.mic||!engine.timingCalibration;$('guideContinue').disabled=calBusy||micConnecting;$('guideContinue').textContent=t(guidePurpose==='probe'?'goProbe':guideReturnSetup?'backSetup':'goPlan');$('guideHint').textContent=guidePurpose==='probe'&&verified?t('probeInstructions'):'';$('guideSkip').hidden=!guidePurpose;$('guideSkip').disabled=calBusy||micConnecting;$('guideStep').textContent=t(!engine.mic?'guide1':verified?'guide3':'guide2');$('guideTitle').textContent=t(!engine.mic?'guideMicTitle':verified?(guidePurpose==='probe'?'probeTitle':'guideReadyTitle'):'guideCalTitle');$('guideDesc').textContent=t(!engine.mic?'guideMicDesc':verified?(guidePurpose==='probe'?'probeDescription':'guideReadyDesc'):'guideCalDesc');$('guideMessage').textContent=guidePurpose&&!engine.mic&&calError?t(calError):'';$('micStatus').textContent=t(engine.mic?(engine.micMuted?'micTemporarilyMuted':verified?'verified':'micOn'):saved?'micProfileSaved':'micOff');$('micToggle').textContent=t(engine.mic?'disconnect':micWanted||saved?'micReconnect':'connect');$('micToggle').disabled=micConnecting||calBusy;$('labVol').value=volume;$('labVolNum').textContent=volume+'%';$('labVol').disabled=calBusy;$('previewClick').disabled=calBusy;$('sensitivity').value=sensitivity;$('sensNum').textContent=sensitivity;$('sensitivity').disabled=calBusy||!!profile;$('signalMeter').innerHTML='<i></i>'.repeat(32);$('soundName').textContent=tr('sound '+sound);updateMeter();
 const pass=calResults.every(Boolean)&&verified,ready=pass&&!!engine.timingCalibration;
 // Seven visible operations: the first click is a training recording, not a failed validation.
 const learningClick=profile?(trainingCaptures[1]??(restored?{cached:true}:null)):calResults[1];
 const rows=[0,1,2,3,1,4,5].map((i,k)=>{
  const learning=k<4,check=k===4,record=learning&&i===1?learningClick:check&&!profile?null:calResults[i];
  const current=stage===i&&(i!==1||check===!!profile)&&!pass;
  const done=learning?!!profile&&!!record:!!record&&stagePass(record,i);
  const failed=!!record&&!done&&(learning?!record.cached&&!spectralFrames(record):!!profile);
  const label=check?t('calClickRecheck'):i===1?t('calClickLearn'):t('stageNames')[i];
  const disabled=calBusy||learning&&!!profile||!record&&!current;
  const result=done?(learning&&i===1?t('padRecorded')+' ✓':record.cached?t('padSaved')+' ✓':eventCount(record)+'/'+targets[i]+' ✓'):record?(learning?t('padRecorded'):'')+(learning?' · ':'')+(eventCount(record)??'—')+'/'+targets[i]+(failed?' ×':''):'';
  return {i,current,done,failed,label,disabled,result,record};
 });
 const count=rows.filter(r=>r.record).length;
 renderFeedback(pass);
 $('calPhase').textContent=pass?'':t(profile?'padValidatePhase':'padLearnPhase');
 $('calCounter').textContent=(profile?rows.filter(r=>r.done).length:count)+' / 7';
 $('calSteps').innerHTML='<div class="cal-track cal-seven">'+rows.map((r,k)=>'<button data-stage="'+r.i+'" '+(r.disabled?'disabled':'')+' class="'+(r.current?'current ':'')+(r.done?'done':r.failed?'failed':'')+'">'+String(k+1).padStart(2,'0')+'<br>'+r.label+(r.result?'<span class="cal-stage-result">'+r.result+'</span>':'')+'</button>').join('')+'</div>';
 $('calCurrent').innerHTML=pass&&!calBusy?'<strong class="cal-complete">'+t(ready?'calComplete':'calRecognitionComplete')+'</strong><p>'+t(profileSaved?'calAutoSaved':'calNotSaved')+'</p>':'<span class="tag">'+stageTitle(stage)+'</span><strong id="calLive">'+(calBusy?calLive:targets[stage])+'</strong><span class="cal-count-label">'+t(calBusy?(profile?'calDetected':'calPreliminary'):'calExpected')+'</span><p>'+t('stageInstructions')[stage]+'</p>';
 $('calStart').textContent=calBusy?calCountdown:pass?t('calDone'):learnFailed||calResults[stage]||feedback?.kind==='interrupted'?t('calRetryStage')+' · '+stageTitle(stage):feedback?t('calNextStage')+' · '+stageTitle(stage):t('stageStart');
 $('calStart').hidden=pass&&!!guidePurpose&&!calBusy;
 $('calStart').disabled=calBusy||!engine.mic||!!engine.micMuted;
 $('lab').classList.toggle('guide-no-mic',!!guidePurpose&&!engine.mic);$('lab').classList.toggle('guide-verified',!!guidePurpose&&verified&&!!engine.mic&&!!engine.timingCalibration);
 $('calReset').disabled=calBusy||!count;$('exportCal').disabled=calBusy||!calResults.some(c=>c&&!c.cached);$('importCal').disabled=calBusy||micConnecting||!engine.mic;
 $('calMessage').textContent=calError?t(calError):!engine.mic?t(saved?'micReconnectHint':'needMic'):engine.micMuted?t('micTemporarilyMuted'):'';
 for(const id of ['trainingBtn','progressBtn','libraryBtn','labBtn','soundBtn','settingsBtn','ru','en'])$(id).disabled=calBusy||micConnecting;
}
function installProfile(learned){
 profile=learned;restored=false;setVerified(false);learnFailed=false;calError='';setSensitivity(learned.sensitivity);engine.setSensitivity(learned.sensitivity);engine.setPadProfile(learned);persist();
 calResults=Array(6).fill(null);
 for(let j=0;j<4;j++)calResults[j]={...trainingCaptures[j],profileCount:countProfile(trainingCaptures[j],learned)};
 calResults[1]=null;stage=1;feedback={kind:'learned'};remember();
}
async function restoreCalFile(file){
 if(!file||calBusy||micConnecting||!engine.mic||getState().active)return;
 const epoch=connectionEpoch;calBusy=true;renderLab();
 try{
  if(file.size>12_000_000)throw Error('large file');
  const raw=await file.text();if(epoch!==connectionEpoch)return;const captures=restoreTraining(raw,config());
  const learned=learnPadProfile(captures,getState().sensitivity);
  if(!learned)throw Error('unlearnable');
  trainingCaptures=captures;installProfile(learned);
 }catch{calError='padImportError'}finally{calBusy=false;renderLab();}
}
async function runStage(){
 if(!engine.mic||engine.micMuted||calBusy)return;
 if(getState().verified&&calResults.every(Boolean)){if(!profileSaved)remember();onDone();return;}
 const epoch=connectionEpoch,{volume,accentVolume,beatVolume,subVolume,sensitivity}=getState();
 if((stage===1||stage===5)&&(!volume||!accentVolume||!beatVolume||!subVolume)){calError='zeroVolume';renderLab();return;}
 const i=stage;calBusy=true;calError='';feedback=null;calLive=0;calCountdown=t('getReady');renderLab();
 const started=performance.now(),id=setInterval(()=>{
  const e=(performance.now()-started)/1000;calCountdown=e<1.5?t('getReady'):t('nowPlay')+' · '+Math.max(0,Math.ceil(steps[i].seconds+1.5-e))+' s';
  $('calStart').textContent=calCountdown;
  if(e>=1.5){calLive=engine.diagnosticLiveCount;const el=$('calLive');if(el)el.textContent=calLive;}
 },80);
 try{
  const capture=await engine.capture(steps[i].id,steps[i].seconds,steps[i].expected,config());
  if(epoch!==connectionEpoch)return;
  calResults[i]=capture;
  if(!spectralFrames(capture)){feedback={kind:'invalid',i};setVerified(false);return;}
  if(!profile){
   feedback={kind:'captured',i,count:capture.liveCount};
   if(calResults.slice(0,4).every(Boolean)){
    trainingCaptures=calResults.slice(0,4);
    const learned=learnPadProfile(trainingCaptures,sensitivity);
    if(!learned){
     learnFailed=true;setVerified(false);
     // A provisional count mismatch is a retry suggestion, not proof of which recording failed.
     const invalid=trainingCaptures.findIndex(c=>!spectralFrames(c));
     const mismatch=trainingCaptures.findIndex((c,j)=>Number.isInteger(c.liveCount)&&c.liveCount!==targets[j]);
     stage=invalid>=0?invalid:mismatch>=0?mismatch:i;
     feedback={kind:'learnFailed',i,count:capture.liveCount};return;
    }
    installProfile(learned);
   }else{learnFailed=false;stage=calResults.slice(0,4).findIndex(x=>!x);}
   return;
  }
  const passed=stagePass(capture,i);
  feedback={kind:passed?'passed':'failed',i,count:capture.liveCount,replay:detect(capture.frames,profile.sensitivity)};
  if(!passed){setVerified(false);return;}
  if(i===1&&!engine.timingCalibration){clearInterval(id);calCountdown=t('latencyMeasuring');renderLab();await performLatency();if(epoch!==connectionEpoch)return;}
  const next=calResults.findIndex((c,j)=>!stagePass(c,j));
  if(next>=0){stage=next;setVerified(false);}else{setVerified(true);remember();}
 }catch{if(epoch===connectionEpoch){feedback={kind:'interrupted',i};setVerified(false);}}finally{clearInterval(id);calBusy=false;renderLab();}
}
$('micToggle').onclick=()=>connectMic();$('setupMic').onclick=()=>{const {planRun,mode}=getState();openGuide(planRun?.probe?'probe':mode==='adaptive'&&!planRun?'adaptive':'plan');};$('calStart').onclick=runStage;$('measureLatency').onclick=manualLatency;$('calReset').onclick=()=>resetCal();
$('calSteps').onclick=e=>{const b=e.target.closest('[data-stage]');if(!b||calBusy||b.disabled)return;const selected=+b.dataset.stage;if(calResults[selected]?.cached||profile&&[0,2,3].includes(selected))return;stage=selected;feedback=null;calError='';setVerified(false);renderLab()};
$('sensitivity').oninput=e=>{const value=+e.target.value;setSensitivity(value);engine.setSensitivity(value);persist();resetCal()};
$('labVol').oninput=e=>{setVolume(+e.target.value);engine.configureSound(config());persist();resetCal()};
$('previewClick').onclick=async()=>{try{await engine.preview(config())}catch{calError='previewError';renderLab()}};
$('importCal').onclick=()=>{$('calFile').click()};$('calFile').onchange=async e=>{const file=e.target.files?.[0];e.target.value='';await restoreCalFile(file);};
$('exportCal').onclick=()=>{const url=URL.createObjectURL(new Blob([JSON.stringify({version:'pad-profile-1',settings:config(),timingCalibration:engine.timingCalibration,profile,trainingCaptures,cachedStages:calResults.flatMap((c,i)=>c?.cached?[steps[i].id]:[]),captures:calResults.filter(c=>c&&!c.cached)})],{type:'application/json'}));const a=document.createElement('a');a.href=url;a.download='pulse-diagnostic.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)};
setInterval(updateMeter,100);
window.addEventListener('pagehide',()=>{connectionEpoch++;if(getState().active){setRunVerified(false);stop();}engine.stop();engine.disableMic();setVerified(false);setRunVerified(false);});
window.addEventListener('pageshow',e=>{if(e.persisted){resetCal(false);render();void onVisible();}});
return {get connecting(){return micConnecting;},get busy(){return calBusy;},render:renderLab,onVisible,reset:resetCal,previewError(){calError='previewError';renderLab();}};
}
