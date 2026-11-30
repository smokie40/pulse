import {ensembleTask} from '../music/ensemble-tasks.js';
import {createHistoryFilter,sessionCategory} from './history-filter.js';
import {practiceObservations} from './progress-observations.js';
import {currentModelHistory} from '../storage.js';
import {progressOverview,periodHistory,practiceSummary} from '../analytics';
import {renderTempoChart,renderActivityChart,renderComparisonChart} from '../studio-charts.js';
import {localDay,fmt} from '../studio-state.js';

export function createProgress({$,t,getState,initialRudiment,initialSub,stickings,subdivisions,patternNames,exercises,importBackup,exportBackup,renderStorageNotice,startProbe}){
let progressDays=30,progressRudiment=initialRudiment,progressSub=initialSub,comparisonBpm=null,trendKey=null,historyExpanded=false;
const historyFilter=createHistoryFilter({$,getLang:()=>getState().lang,onChange:()=>{historyExpanded=false;renderProgress();}});
const locale=()=>getState().lang==='ru'?'ru-RU':'en-GB';
const shortDay=d=>new Date(d+'T12:00:00').toLocaleDateString(locale(),{day:'numeric',month:'short'});
const delta=(n,suffix='')=>n==null?'—':(n>0?'+':'')+Number(n.toFixed(1))+suffix;
function tempoChart(data){return renderTempoChart(t,shortDay,data);}
function activityChart(data){return renderActivityChart(t,shortDay,data);}
function comparisonChart(points){return renderComparisonChart(t,shortDay,points);}
const metric=(v,unit='')=>v==null?'—':Number(v.toFixed(1))+unit;
const signed=v=>v==null?'—':v===0?t('resultOnGrid'):metric(Math.abs(v),' ms')+' '+t(v<0?'resultEarlier':'resultLater');
const scope=s=>s.recognitionVerified&&s.timingCalibrated?t('progressChecked'):t('progressProvisional');
const cell=(label,value)=>'<div><span>'+t(label)+'</span><strong>'+value+'</strong></div>';
function renderObservations(records){
 const o=practiceObservations(records,progressRudiment,progressSub),s=o.latest;
 $('progressObservations').hidden=!s;
 if(!s){for(const id of ['progressLatest','progressTempoMap','progressTrend'])$(id).innerHTML='';return;}
 const r=s.stats.rhythm;
 $('progressLatest').innerHTML='<div class="analytics-heading"><h2>'+t('progressLatestResult')+'</h2><small>'+scope(s)+'</small></div><p class="analytics-hint">'+shortDay(s.practiceDay??s.date.slice(0,10))+' · '+fmt(s.seconds)+' · '+s.bpm+((s.last??s.bpm)!==s.bpm?' → '+s.last:'')+' BPM</p><div class="observation-metrics">'+cell('rhythmScore',metric(s.stats.accuracy,'%'))+cell('resultNotesPlayed',s.stats.hits+' / '+s.stats.expected)+cell('resultEvenness',metric(r.intervalRmseMs,' ms'))+cell('resultPlacement',signed(s.stats.bias))+'</div>';
 const group=o.tempos.find(g=>g.key===trendKey)??o.tempos.find(g=>g.records.includes(s))??o.tempos[0];trendKey=group?.key??null;
 $('progressTempoMap').innerHTML=o.tempos.length?'<section class="observation-tempos"><h2>'+t('progressTempoMap')+'</h2><p class="analytics-hint">'+t('progressTempoMapHint')+'</p><div class="tempo-map">'+o.tempos.map((g,i)=>'<button class="tempo-observation" data-group="'+i+'" aria-pressed="'+(g.key===trendKey)+'"><span><strong>'+g.bpm+' BPM</strong><small>'+g.beats+'/4 · '+t(g.clickSub?'progressSubClick':'progressBeatClick')+' · '+scope(g.latest)+'</small></span><span class="observation-bar"><i style="width:'+g.latest.stats.accuracy+'%"></i></span><strong>'+metric(g.latest.stats.accuracy,'%')+'</strong><small>'+g.count+' '+t('progressSets')+'</small></button>').join('')+'</div></section>':'';
 $('progressTempoMap').querySelectorAll('[data-group]').forEach(b=>{b.onclick=()=>{trendKey=o.tempos[+b.dataset.group].key;renderObservations(records);$('progressTempoMap').querySelector('[data-group="'+b.dataset.group+'"]')?.focus();};});
 if(!group){$('progressTrend').innerHTML='';return;}
 const points=[...group.records].reverse().map(x=>({day:x.practiceDay??x.date.slice(0,10),accuracy:x.stats.accuracy}));
 const first=group.first.stats,last=group.latest.stats;
 // Use the existing date chart for different days; same-day sets remain distinct observations.
 const distinct=new Map(points.map(x=>[x.day,x]));
 const graph=distinct.size>1?comparisonChart([...distinct.values()]):'';
 $('progressTrend').innerHTML='<section class="observation-trend"><h2>'+t('progressTrend')+' · '+group.bpm+' BPM</h2><p class="analytics-hint">'+group.beats+'/4 · '+t(group.clickSub?'progressSubClick':'progressBeatClick')+' · '+scope(group.latest)+'</p>'+(group.count>1?'<div class="observation-metrics">'+cell('progressFirstLast',metric(first.accuracy,'%')+' → '+metric(last.accuracy,'%'))+cell('progressChange',delta(last.accuracy-first.accuracy,' '+t('percentagePoints')))+cell('resultEvenness',metric(first.rhythm.intervalRmseMs,' ms')+' → '+metric(last.rhythm.intervalRmseMs,' ms'))+'</div>'+graph+'<p class="analytics-hint">'+t('progressObservationHint')+'</p>':'<p class="analytics-empty">'+t('progressRepeatAtTempo')+'</p>')+'</section>';
}
function renderProgress(){
 const {historyData,lang,active,starting,calBusy}=getState();
 const data=progressOverview(currentModelHistory(historyData),progressRudiment,progressSub,localDay(),progressDays),p=practiceSummary(historyData,localDay(),progressDays);
 $('totalTime').textContent=p.seconds>0&&p.seconds<60?'<1':(p.seconds/60).toFixed(1);$('totalSessions').textContent=p.exercises;$('totalSessions').nextElementSibling.textContent=lang==='ru'?'сессий':'sessions';$('activeDays').textContent=p.days;
 $('progressRange').querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(+b.dataset.days===progressDays)));
 $('activityGraph').innerHTML=activityChart(p.activity);
 const rows=periodHistory(historyData,localDay(),progressDays);renderObservations(rows);const historyRows=historyFilter.apply(rows,historyData);historyFilter.render(rows,historyData);
 let split=$('drumActivitySplit');if(!split){split=document.createElement('div');split.id='drumActivitySplit';split.className='activity-split';$('practiceTotals').append(split);}
 const kinds=[['free',lang==='ru'?'Свободная практика':'Free practice'],['training',lang==='ru'?'Тренировки':'Training'],['legacy',lang==='ru'?'Прежние записи':'Earlier records']];
 const totals=kinds.map(([kind,label])=>({label,seconds:rows.filter(r=>sessionCategory(r)===kind).reduce((n,r)=>n+r.seconds,0)}));
 split.innerHTML=totals.filter(x=>x.seconds>0).map(x=>'<div><span>'+x.label+'</span><strong>'+fmt(x.seconds)+'</strong></div>').join('');split.hidden=!totals.some(x=>x.seconds>0);
 $('progressPattern').innerHTML=stickings.map((r,i)=>'<option value="'+r+'" '+(r===progressRudiment?'selected':'')+'>'+patternNames()[i]+'</option>').join('');
 $('progressSub').innerHTML=subdivisions.map((n,i)=>'<option value="'+n+'" '+(n===progressSub?'selected':'')+'>'+t('notes')[i]+'</option>').join('');
 $('workingMetric').textContent=data.profile.working??'—';$('confirmedMetric').textContent=data.profile.confirmed??'—';$('confirmedGain').textContent=data.confirmedGain==null?'':delta(data.confirmedGain,' BPM')+' · '+t('analyticsInPeriod');
 const hasTempo=data.profile.working!==null||data.profile.confirmed!==null,hasTimeline=data.timeline.some(x=>x.current!==null||x.confirmed!==null);$('progressTempoSection').hidden=!hasTempo&&!hasTimeline;$('progressWorking').hidden=data.profile.working===null;$('progressConfirmed').hidden=data.profile.confirmed===null;$('tempoGraph').hidden=!hasTimeline;$('tempoGraph').innerHTML=hasTimeline?tempoChart(data.timeline):'';$('tempoLegend').hidden=!hasTimeline;$('tempoLegend').children[0].hidden=!data.timeline.some(x=>x.current!==null);$('tempoLegend').children[1].hidden=!data.timeline.some(x=>x.confirmed!==null);
 const comps=data.comparisons;const choice=comps.find(c=>c.bpm===comparisonBpm)??comps[0];comparisonBpm=choice?.bpm??null;
 $('compareBpm').innerHTML=comps.map(c=>'<option value="'+c.bpm+'" '+(c===choice?'selected':'')+'>'+c.bpm+' BPM · '+c.points.length+' '+t('practiceDays')+'</option>').join('');$('compareBpm').hidden=!choice;$('progressComparisonSection').hidden=!choice;
 $('timingComparison').innerHTML=choice?'<div class="analytics-metrics"><div><span>'+t('rhythmScore')+'</span><strong>'+choice.points.at(-1).accuracy+'%</strong><small>'+delta(choice.accuracyDelta,' '+t('percentagePoints'))+'</small></div><div><span>'+t('timingDeviation')+'</span><strong>'+choice.points.at(-1).rms+' <small>ms</small></strong><small>'+delta(choice.rmsDelta,' ms')+'</small></div></div>'+(choice.points.length>=2?comparisonChart(choice.points):'<p class="analytics-empty">'+t('analyticsNeedTwoDays')+'</p>'):'<p class="analytics-empty">'+t('analyticsNoCompare')+'</p>';
 const assessed=data.skills.filter(x=>x.assessed);$('progressSkillSection').hidden=!assessed.length;$('progressEmpty').hidden=hasTempo||hasTimeline||!!choice||assessed.length>0;$('progressSkills').innerHTML=assessed.map(x=>'<div class="skill-progress-row"><div><strong>'+t('skill_'+x.skill)+'</strong><small>'+t(x.assessed?x.key:'analyticsUnassessed')+'</small></div><div class="skill-milestones">'+[1,2,3].map(n=>'<i class="'+(x.assessed&&(n<x.level||x.mastered)?'passed':x.assessed&&n===x.level?'current':'')+'"></i>').join('')+'<small>'+(x.assessed?(x.mastered?t('levelMastered'):t('level')+' '+x.level+' / 3'):'—')+'</small></div></div>').join('');
 $('activitySection').hidden=!p.exercises;
 $('historyRows').innerHTML=historyRows.length?historyRows.slice(0,historyExpanded?historyRows.length:8).map(x=>{
 const e=exercises.find(y=>y.id===x.mode),measured=x.stats&&x.stats.hits>=12&&x.stats.hits>=x.stats.expected*.5,r=x.stats?.rhythm;
 const pattern=patternNames()[stickings.indexOf(x.rudiment)]??'',sub=t('notes')[subdivisions.indexOf(x.sub)]??'';
 return '<details class="history-row"><summary><div><strong>'+(x.kind==='free'?(lang==='ru'?'Свободная практика':'Free practice'):ensembleTask(x.ensembleTask)?ensembleTask(x.ensembleTask)[lang]:x.footTask?(lang==='ru'?'Двойная педаль под бас':'Double kick over bass'):(e?.[lang][0]||'Repett'))+'</strong><p>'+new Date(x.date).toLocaleDateString(locale())+(pattern?' · '+pattern:'')+(x.accompaniment?(lang==='ru'?' · Бас':' · Bass'):'')+(sub?' · '+sub:'')+(measured?' · '+t(x.modelVersion==='pulse-rhythm-v3.0-experimental'?'rhythmVersion':x.modelVersion==='pulse-rhythm-v2.0-experimental'?'rhythmVersionOld':'legacyVersion')+' · '+scope(x):'')+'</p></div><span>'+fmt(x.seconds||0)+'</span><span>'+(x.bpm===(x.last??x.bpm)?String(x.bpm):x.bpm+' → '+x.last)+' BPM</span><strong class="history-score">'+(measured?metric(x.stats.accuracy,'%'):'—')+'</strong></summary><div class="history-detail">'+(measured?'<div class="observation-metrics">'+cell('resultNotesPlayed',x.stats.hits+' / '+x.stats.expected)+cell('resultEvenness',metric(r?.intervalRmseMs,' ms'))+cell('resultPlacement',signed(x.stats.bias))+cell('extra',x.stats.extra)+'</div>':'<p>'+t('noAnalysis')+'</p>')+'</div></details>';
 }).join('') :'<p class="history-empty">'+(historyData.length?(lang==='ru'?'Нет записей по выбранному фильтру.':'No sessions match this filter.'):t('emptyHistory'))+'</p>';
 $('historyMore').hidden=historyRows.length<=8;$('historyMore').textContent=t(historyExpanded?'progressLess':'progressMore')+' ('+historyRows.length+')';
 $('exportHistory').disabled=!historyData.length;$('importHistory').disabled=!!active||starting||calBusy;renderStorageNotice();
}
$('historyMore').onclick=()=>{historyExpanded=!historyExpanded;renderProgress();};
$('progressDiagnostic').onclick=()=>startProbe({rudiment:progressRudiment,sub:progressSub});
$('progressRange').onclick=e=>{const b=e.target.closest('[data-days]');if(b){progressDays=+b.dataset.days;historyExpanded=false;renderProgress()}};
$('progressPattern').onchange=e=>{progressRudiment=e.target.value;comparisonBpm=null;trendKey=null;renderProgress()};
$('progressSub').onchange=e=>{progressSub=+e.target.value;comparisonBpm=null;trendKey=null;renderProgress()};
$('compareBpm').onchange=e=>{comparisonBpm=+e.target.value;renderProgress()};
$('importHistory').onclick=()=>{$('historyImportFile').value='';$('historyImportFile').click()};
$('historyImportFile').onchange=async e=>{const file=e.target.files?.[0];if(!file)return;const status=$('importStatus');status.textContent='';try{if(file.size>50*1024*1024)throw Error('large');const merged=importBackup(await file.text());if(!merged){status.textContent=t('importNoSpace');return;}renderStorageNotice();renderProgress();status.textContent=t('importSuccess')+' · '+merged.added+' '+t('analyticsExercises')+' · '+t('importUpdated')+' '+merged.updated;}catch{status.textContent=t('importInvalid')}};
$('exportHistory').onclick=()=>{const blob=new Blob([exportBackup()],{type:'application/json'});const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='pulse-history-'+localDay()+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)};
return {render:renderProgress};
}
