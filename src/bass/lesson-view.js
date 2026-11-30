import {routeProgress} from './routes.js';
import {learningTask} from './curriculum.js';
import {lessonLengths,techniques,makeLesson,lessonCriterion,lessonOptions,currentApproach} from './lesson.js';
import {groups,getExercise} from './catalog.js';
import {barTicks} from '../music/timing';
import {bassMaterial} from './material.js';
import {drumPartFor} from './practice-sound.js';

const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
// Compact, real attack/hold/rest diagram. No decorative or invented notes.
export function lessonArt(exercise,strings,mode='steady',backing=null){
 const sub=['burst','morph'].includes(mode)?2:exercise.sub;
 const {part,slots:allSlots}=bassMaterial(exercise,strings,{mode,sub});
 const slots=allSlots.slice(0,exercise.beats*sub),length=barTicks(part.meter);
 const fixedAccents=exercise.accents?.length>0,extra=fixedAccents?12:0;
 const height=strings*16+23+extra;const width=340,left=22,right=334;
 const dx=(right-left)/slots.length;const beats=Array.from({length:exercise.beats},(_,i)=>'<text class="beat-number" x="'+(left+(i*sub+.5)*dx)+'" y="10" text-anchor="middle" font-size="10" fill="currentColor" opacity=".65">'+(i+1)+'</text>').join('');
 const lines=Array.from({length:strings},(_,i)=>'<path d="M'+left+' '+(20+i*16)+'H'+right+'" stroke="currentColor" opacity=".55"/>').join('');
 const names=(strings===5?['G','D','A','E','B']:['G','D','A','E']).map((n,i)=>'<text x="0" y="'+(24+i*16)+'" font-size="11" fill="currentColor" opacity=".8">'+n+'</text>').join('');
 const notes=slots.map((slot,i)=>{
  if(slot.kind==='attack'){const x=left+(i+.5)*dx,y=20+(strings-1-slot.event.string)*16;return '<text x="'+x+'" y="'+y+'" dominant-baseline="central" text-anchor="middle" font-size="'+Math.min(17,dx*.9)+'" font-weight="600" stroke="var(--score-bg,var(--bg))" stroke-width="4" paint-order="stroke" fill="currentColor">'+slot.event.fret+'</text>';}
  const x=left+(i+.5)*dx;
  if(slot.kind==='hold'){const y=20+(strings-1-slot.event.string)*16;return '<path d="M'+(x-dx*.26)+' '+y+'h'+dx*.52+'" stroke="currentColor" stroke-width="1.5" opacity=".8"/>';}
  return '<text x="'+x+'" y="'+(height-extra-2)+'" text-anchor="middle" font-size="10" fill="currentColor" opacity=".7">×</text>';
 }).join('');
 const accents=fixedAccents?slots.map((slot,i)=>slot.kind==='attack'&&slot.event.accent?'<text x="'+(left+(i+.5)*dx)+'" y="'+(height-3)+'" text-anchor="middle" font-size="11" fill="currentColor">&gt;</text>':'').join(''):'';
 const kicks=backing?drumPartFor(exercise,strings,mode,0,sub,backing).events.filter(e=>e.voice==='kick'&&e.tick<length).map(e=>'<circle cx="'+(left+e.tick/length*(right-left)+dx/2)+'" cy="'+(height+6)+'" r="2.5" fill="var(--accent)"/>').join(''):'';
 return '<svg class="lesson-score" viewBox="0 0 '+width+' '+(height+(backing?13:0))+'" aria-hidden="true">'+beats+lines+names+notes+accents+kicks+(part.bars>1?'<text x="334" y="'+(height-extra-2)+'" text-anchor="end" font-size="8" fill="currentColor" opacity=".7">1/'+part.bars+'</text>':'')+'</svg>';
}
const objectives={pulse:['Равные интервалы и одинаковая атака','Even attacks and intervals'],density:['Чередование пальцев или штрихов','Alternate fingers or pick strokes'],subdivision:['Ровные шестнадцатые без напряжения','Even, relaxed sixteenths'],'inner-pulse':['Сохранять пульс в тишине','Maintain the pulse during silence'],mute:['Глушение соседних струн','Mute unused strings'],fretted:['Чистота нот и экономные движения','Clear notes and economical movement'],crossing:['Ровный ритм при смене струны','Steady rhythm during crossings'],phrase:['Связная фраза без потери пульса','A continuous phrase without losing pulse'],length:['Контроль длины нот и пауз','Control note lengths and rests'],offbeat:['Точные атаки между долями','Accurate offbeat attacks'],lock:['Совпадение атак с бочкой','Match bass attacks to the kick'],independent:['Сохранить рисунок под грув','Maintain the phrase over the groove'],even:['Ровные атаки и свободная рука','Even attacks and relaxed hand'],gallop:['Длинная и две короткие ноты','One long and two short notes'],reverse:['Две короткие и длинная нота','Two short and one long note'],riff:['Сохранить рисунок под двойную педаль','Keep the phrase over double kick']};
export function stageObjective(stage,e,lang){return (stage.mode==='burst'?(lang==='ru'?'Сохраняй пульс при смене восьмых и шестнадцатых':'Keep the beat when switching eighths and sixteenths'):stage.mode==='ghost'?objectives['inner-pulse'][lang==='ru'?0:1]:stage.accompaniment==='lock'||stage.accompaniment==='double-kick'?lessonCriterion(stage,lang):learningTask(e.id)?.focus[lang==='ru'?0:1]??objectives[stage.id]?.[lang==='ru'?0:1])||(lessonCriterion(stage,lang)||learningTask(e.id)?.focus[lang==='ru'?0:1]||e[lang+'Hint']);}
export function renderLesson({$,draft,checkpoint,history=[],lang,onChange,onStart,onCancel,onBack}){
 const ru=lang==='ru',l=(a,b)=>ru?a:b,stages=lessonOptions(draft.route,draft.strings,checkpoint?.version??draft.version??4),plan=checkpoint??makeLesson(draft,history),locked=!!checkpoint,done=locked&&plan.index===plan.items.length;
 $('welcomeTempo').hidden=true;$('dailyPlan').hidden=false;
 $('planBack').textContent=l('← К направлениям','← Directions');$('planBack').onclick=onBack;
 $('focusTitle').textContent=plan.block==='gallop'?l('Галоп','Gallop'):groups[draft.route][ru?0:1];$('focusTitleBtn').onclick=onBack;
 $('focusDesc').textContent=done?l('Занятие завершено','Lesson completed'):locked?l('Продолжение занятия','Resume lesson'):l('Выбери упражнение, с которого начнёшь.','Choose your starting exercise.');
 let blockChoice=$('gallopBlockChoice');if(!blockChoice){blockChoice=document.createElement('button');blockChoice.id='gallopBlockChoice';blockChoice.type='button';blockChoice.className='text-action';$('focusDesc').after(blockChoice);}
 blockChoice.hidden=locked||draft.route!=='metal';blockChoice.textContent=plan.block==='gallop'?l('К общему маршруту металла','Back to metal route'):l('Тренировка галопа','Gallop practice');blockChoice.onclick=()=>onChange('block',plan.block==='gallop'?null:'gallop');
 if(plan.block==='gallop'&&!locked)$('focusDesc').textContent=l('От ритмического рисунка до риффа под двойную педаль.','From the rhythmic pattern to a riff over double kick.');
 $('planLengthLabel').textContent=plan.block==='gallop'?l('Подходы','Sets'):l('Время игры','Playing time');$('starterTempoLabel').textContent=l('Темп первого этапа','First stage tempo');
 $('planLength').setAttribute('aria-label',l('Продолжительность тренировки','Training duration'));$('starterTempo').setAttribute('aria-label',l('Исходный темп','Starting tempo'));
 const choices=(plan.block?[5,10]:lessonLengths).map(n=>{const preview=makeLesson({...draft,minutes:n},history),seconds=preview.items.reduce((sum,s)=>sum+s.seconds,0);return {n,seconds,key:preview.items.map(s=>s.id+':'+s.seconds).join('|')};});
 const distinct=choices.filter((choice,i)=>choices.findIndex(x=>x.key===choice.key)===i||choice.n===plan.minutes).filter((choice,i,all)=>all.findIndex(x=>x.key===choice.key&&x.n===plan.minutes)>=0?choice.n===plan.minutes:all.findIndex(x=>x.key===choice.key)===i);
 $('planLength').innerHTML=distinct.map(({n,seconds})=>'<option value="'+n+'">'+(plan.block?(n===5?l('Основной','Core'):l('Два подхода','Two sets'))+' · ':'')+Math.floor(seconds/60)+':'+String(seconds%60).padStart(2,'0')+'</option>').join('');
 $('planLength').value=String(plan.minutes);$('planLength').disabled=locked||distinct.length===1;$('planLength').onchange=event=>onChange('minutes',Number(event.target.value));
 const focusLabel=s=>getExercise(s.exercise,draft.strings)[lang]+(plan.block==='gallop'&&s.id==='gallop-riff-solo'?' · '+l('без барабанов','no drums'):plan.block==='gallop'&&s.id==='gallop-riff'?' · '+l('с барабанами','with drums'):'')+(s.mode==='ghost'?' · '+l('без клика','silent bars'):s.mode==='burst'?' · '+l('смена деления','subdivision changes'):s.accompaniment==='lock'?' · '+l('с бочкой','kick lock'):'');
 $('planPattern').previousElementSibling.textContent=l('Первое упражнение','First exercise');
 $('planPattern').textContent=focusLabel(stages[draft.focus]);
 $('planPattern').disabled=locked||!!plan.block;$('planPattern').onclick=()=>onChange('focus',stages.map((s,i)=>({value:i,label:focusLabel(s)})));
 $('planSub').previousElementSibling.textContent=l('Техника','Technique');
 $('planSub').textContent=(draft.bank==='bass-finger'?l('Пальцы','Fingers'):l('Медиатор','Pick'));
 $('planSub').disabled=locked;$('planSub').onclick=()=>onChange('bank',techniques.map((v,i)=>({value:v,label:i?l('Медиатор','Pick'):l('Пальцы','Fingers')})));
 $('starterTempo').disabled=locked;$('starterTempo').value=String(plan.bpm);
 $('starterTempo').onchange=event=>{const input=event.target,v=Number(input.value);if(!input.value||!Number.isInteger(v)||v<30||v>300){input.value=String(plan.bpm);return;}onChange('bpm',v);};
 $('starterTempo').onkeydown=event=>{if(event.key==='Enter'){event.preventDefault();event.target.blur();}};
 $('dailySteps').innerHTML=plan.items.map((s,i)=>{
  const e=getExercise(s.exercise,plan.strings),state=locked&&i<plan.index?(plan.results[i]?.deferred||plan.results[i]?.seconds<s.seconds?'':'done'):locked&&i===plan.index?'current':'';
  const min=Math.floor(s.seconds/60),sec=s.seconds%60,duration=min+':'+String(sec).padStart(2,'0'),sets=s.approaches?.length>1?' · '+(locked&&i===plan.index?(plan.approachIndex+1)+' / ':'')+s.approaches.length+' '+l('подх.','sets'):'';
  const backing=s.accompaniment?(e.chords?l('Аккорды + ','Chords + '):'')+{lock:l('Бочка с басом','Kick follows bass'),groove:l('Барабанный грув','Drum groove'),'double-kick':l('Двойная педаль','Double kick'),'half-time':l('Half-time','Half-time')}[s.accompaniment]:l('Метроном','Metronome');
  return '<article class="route-card bass-plan-step '+state+'"><span class="step-index">'+String(i+1).padStart(2,'0')+'</span><div class="step-score">'+lessonArt(e,plan.strings,s.mode,s.accompaniment)+'</div><div class="step-copy"><h2>'+esc(focusLabel(s))+'</h2><p class="step-objective">'+esc(stageObjective(s,e,lang)||e[lang+'Hint']||'')+'</p><p class="step-backing">'+esc(plan.results[i]?(plan.results[i].deferred?l('Пропущено','Skipped'):plan.results[i].seconds<s.seconds?l('Частично · ','Partial · ')+Math.floor(plan.results[i].seconds/60)+':'+String(plan.results[i].seconds%60).padStart(2,'0'):({clean:l('Чисто и уверенно','Clean and confident'),okay:l('Есть ошибки','Some mistakes'),hard:l('Слишком сложно','Too difficult')})[plan.results[i].rating]??l('Без оценки','Not rated')):backing+(s.mode==='ghost'?l(' · клик и тишина',' · click and silence'):'')+sets)+'</p></div><div class="route-bpm">'+(plan.results[i]?.approaches?.length?(()=>{const bpms=plan.results[i].approaches.map(r=>r.bpm),lo=Math.min(...bpms),hi=Math.max(...bpms);return lo===hi?lo:lo+'–'+hi;})():locked&&i===plan.index?currentApproach(plan).bpm:s.bpm)+' <small>BPM</small></div><span class="step-time">'+duration+'</span></article>';
 }).join('');
 $('beginPlan').textContent=done?l('К тренировкам','Back to training'):locked?l('Продолжить тренировку','Continue training'):l('Начать тренировку','Start training');$('beginPlan').onclick=onStart;
 const active=plan.items.reduce((n,s)=>n+s.seconds,0),time=Math.floor(active/60)+':'+String(active%60).padStart(2,'0');
 $('planBasis').textContent=done?l('Занятие завершено. Результаты в истории.','Practice finished. Results saved in history.'):l('Активная игра: ','Active playing: ')+time+'. '+l('Отдых отдельно.','Rest is separate.')+(plan.items.some(s=>s.compare)?' '+l('Связанные рисунки сохраняют выбранный темп.','Related patterns keep the chosen tempo.'):'');
 $('chooseDirection').hidden=true;
 $('cancelPlan').hidden=!locked||done;$('cancelPlan').textContent=l('Завершить план','End lesson');$('cancelPlan').onclick=onCancel;
}
export function renderSkillProgress({$,strings,history,lang,bank}){
 const ru=lang==='ru';
 $('progressSkillSection').querySelector('h2').textContent=ru?'Отработанные упражнения':'Exercises practised';
 $('progressSkillSection').querySelector('p').textContent=ru?'Отмечены завершённые упражнения, независимо от самооценки.':'Completed exercises, regardless of self-rating.';
 const root=$('progressSkills');root.replaceChildren();
 for(const [id,title] of Object.entries(groups)){
  const progress=routeProgress(id,strings,history,{bank}),row=document.createElement('div');row.className='bass-skill-progress';
  const name=document.createElement('strong');name.textContent=title[ru?0:1];
  const marks=document.createElement('span');marks.className='bass-route-steps';
  for(let i=0;i<progress.stages.length;i++){const m=document.createElement('i');m.classList.toggle('done',progress.done[i]);const range=progress.achievedRange[i],bpm=range?(range[0]===range[1]?range[0]:range.join('–')):null;m.title=getExercise(progress.stages[i].exercise,strings)[lang]+(bpm!==null?' · '+bpm+' BPM':'');marks.append(m);}marks.setAttribute('aria-label',Array.from(marks.children).map(m=>m.title).join('; '));
  const score=document.createElement('span');score.textContent=progress.passed+' / '+progress.stages.length;row.append(name,marks,score);root.append(row);
 }
}
