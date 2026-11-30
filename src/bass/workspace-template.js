import {mountFreeWorkspace} from './free-workspace.js';
import source from '../../index.html?raw';
// The drum document is the canonical visual template. Reuse its actual DOM,
// not a second set of approximated layouts. Bass owns only instrument content.
export function mountBassWorkspace(){
 const doc=new DOMParser().parseFromString(source,'text/html'),shell=document.querySelector('.shell');
 const clone=id=>doc.getElementById(id).cloneNode(true);
 const header=doc.querySelector('.top').cloneNode(true);
 header.querySelector('#labBtn').remove();header.querySelector('#buildVersion').textContent=document.documentElement.dataset.version;
 header.querySelector('#buildVersion').title=document.documentElement.dataset.version;
 const training=clone('training');const plan=training.querySelector('#dailyPlan');
 for(const id of ['planPattern','planSub']){const el=plan.querySelector('#'+id),button=doc.createElement('button');button.id=id;button.type='button';button.className='plan-choice';button.setAttribute('aria-haspopup','dialog');el.replaceWith(button);}
 plan.querySelector('.focus-hero .kicker').remove();
 const length=plan.querySelector('#planLength'),lengthField=doc.createElement('label');lengthField.className='bass-plan-field';
 lengthField.innerHTML='<span id="planLengthLabel"></span><select id="planLength" class="plan-choice"></select>';length.replaceWith(lengthField);
 const tempo=plan.querySelector('#starterTempo'),tempoField=doc.createElement('label');tempoField.className='bass-plan-field bass-plan-tempo';
 tempoField.innerHTML='<span id="starterTempoLabel"></span><span class="plan-tempo-input"><input id="starterTempo" type="number" min="30" max="300" step="1" inputmode="numeric"><span>BPM</span></span>';tempo.replaceWith(tempoField);
 for(const id of ['planMic','probeAction','autoFocus','recommendationReason','levelInfo','planNotice','routeLegend'])plan.querySelector('#'+id)?.remove();
 const home=training.querySelector('#welcomeTempo');home.hidden=false;
 home.querySelector('.home-mic-line').remove();home.querySelector('.home-diagnostic').remove();
 home.querySelector('.home-goal-heading').insertAdjacentHTML('beforeend','<p id="routeProgressNote" class="subtle"></p>');
 const library=clone('library'),setup=clone('setup'),playing=clone('playing'),results=clone('results'),progress=clone('progress');
 setup.querySelector('#setupMic').remove();setup.querySelector('#drumGuidedMode').remove();
 setup.querySelector('#timeSignature').outerHTML='<span id="meter" class="tag"></span>';
 setup.querySelector('#staff').id='setupTab';setup.querySelector('.legend').id='setupLegend';
 setup.querySelector('.score').insertAdjacentHTML('beforebegin','<section class="ensemble-controls" aria-label="Сопровождение"><div class="ensemble-select"><span id="ensembleLabel"></span><div id="ensembleOptions" class="ensemble-options"></div></div><button id="previewBass" class="ensemble-preview" type="button" aria-pressed="false" hidden></button></section>');
 setup.querySelector('#practiceError').id='error';setup.querySelector('#tempoRange').id='bpmRange';
 setup.querySelector('.eyebrow').remove();setup.querySelector('h1').id='exerciseTitle';setup.querySelector('.setup-intro [data-t="intro"]').id='exerciseHint';
 setup.querySelector('.setup-intro').append(setup.querySelector('#stageCue'));
 setup.querySelector('.setup-intro').classList.add('score-first-intro');
 setup.querySelector('.setup-parameters').before(setup.querySelector('.score'));
 setup.querySelector('.setup-parameters').after(setup.querySelector('.ensemble-controls'));
 setup.querySelector('.ensemble-controls').insertAdjacentHTML('afterend','<section id="setupMix" class="mix-channels setup-mix" aria-label="Звук"></section>');
 const actions=setup.querySelector('.action-area');const buttons=doc.createElement('div');buttons.className='workspace-action-buttons';buttons.append(setup.querySelector('#previewBass'),setup.querySelector('#start'));actions.append(buttons);
 setup.querySelector('.ensemble-controls').insertAdjacentHTML('beforeend','<span id="guidedBacking" class="fixed-backing" hidden></span>');
 setup.querySelector('#setupModeLabel').insertAdjacentHTML('afterend','<div id="exerciseModes" class="ensemble-options exercise-modes"></div>');
 setup.querySelector('#choices').innerHTML='<button id="bassModeBtn" class="pattern-label" aria-haspopup="dialog"></button>';
 setup.querySelector('#modePreview').hidden=false;setup.querySelector('#modePreview').innerHTML='<p id="modeHint"></p>';
 playing.querySelector('h1').id='liveTitle';playing.querySelector('#liveBpm').id='liveTempo';
 playing.querySelector('#remaining').id='liveTimer';playing.querySelector('#timerLabel').id='timerCaption';
 playing.querySelector('#countdown').id='countIn';playing.querySelector('#silentStage').id='bassSilent';
 playing.querySelector('#liveScore').id='liveTabWrap';playing.querySelector('#liveStaff').id='liveTab';
 playing.querySelector('#liveAccuracy').id='liveHint';playing.querySelector('#liveHitCount').remove();
 results.querySelector('#resultAnalysis').innerHTML='<section class="skill-review"><p id="selfQuestion"></p><div class="bass-ratings"><button class="text-action" data-rating="clean"></button><button class="text-action" data-rating="okay"></button><button class="text-action" data-rating="hard"></button></div></section>';
 results.querySelector('#repeatPractice').id='retry';results.querySelector('#otherExercise').id='back';results.querySelector('#retry').before(results.querySelector('#adjustPractice'));
 results.querySelector('#resultExercise').id='resultSummary';results.querySelector('#nextRecommendation').id='recommendation';results.querySelector('#recommendation').hidden=false;
 for(const id of ['progressObservations','progressEmpty','progressTempoSection','progressComparisonSection','exportHistory','importHistory','historyImportFile','importStatus'])progress.querySelector('#'+id)?.remove();
 progress.querySelector('.analytics-filters').remove();
 progress.querySelector('#activitySection').after(progress.querySelector('#progressSkillSection'));
 progress.querySelector('#practiceTotals').insertAdjacentHTML('beforeend','<div id="bassActivitySplit" class="activity-split"></div>');progress.querySelector('[data-t="historyLimit"]').remove();
 progress.querySelector('.history-tools').remove();progress.querySelector('.history-section').insertAdjacentHTML('beforeend','<p id="storageWarning" role="status"></p>');
 progress.querySelector('.page-intro p').id='progressIntro';
 progress.querySelector('#storageWarning').className='subtle';
 const overlay=clone('overlay');
 shell.replaceChildren(header,training,library,mountFreeWorkspace(doc),setup,playing,results,progress);
 document.body.append(overlay);
 document.querySelectorAll('[data-t]').forEach(el=>el.removeAttribute('data-t'));
 document.body.classList.add('bass-workspace');
}
