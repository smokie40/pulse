import {routeProgress} from './routes.js';
import {lessonLengths,techniques,makeLesson,lessonCriterion,lessonOptions} from './lesson.js';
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
 const height=strings*14+17;const width=340,left=22,right=334;
 const lines=Array.from({length:strings},(_,i)=>'<path d="M'+left+' '+(12+i*14)+'H'+right+'" stroke="currentColor" opacity=".38"/>').join('');
 const names=(strings===5?['G','D','A','E','B']:['G','D','A','E']).map((n,i)=>'<text x="0" y="'+(16+i*14)+'" font-size="11" fill="currentColor" opacity=".8">'+n+'</text>').join('');
 const dx=(right-left)/slots.length;
 const notes=slots.map((slot,i)=>{
  if(slot.kind==='attack'){const x=left+(i+.5)*dx,y=12+(strings-1-slot.event.string)*14;return '<text x="'+x+'" y="'+(y+4)+'" text-anchor="middle" font-size="'+Math.min(14,dx*.85)+'" font-weight="600" stroke="var(--score-bg,var(--bg))" stroke-width="4" paint-order="stroke" fill="currentColor">'+slot.event.fret+'</text>';}
  const x=left+(i+.5)*dx;
  if(slot.kind==='hold'){const y=12+(strings-1-slot.event.string)*14;return '<path d="M'+(x-dx*.26)+' '+y+'h'+dx*.52+'" stroke="currentColor" stroke-width="1.5" opacity=".8"/>';}
  return '<text x="'+x+'" y="'+(height-2)+'" text-anchor="middle" font-size="10" fill="currentColor" opacity=".7">×</text>';
 }).join('');
 const kicks=backing?drumPartFor(exercise,strings,mode,0,sub,backing).events.filter(e=>e.voice==='kick'&&e.tick<length).map(e=>'<circle cx="'+(left+e.tick/length*(right-left)+dx/2)+'" cy="'+(height+6)+'" r="2.5" fill="var(--accent)"/>').join(''):'';
 return '<svg class="lesson-score" viewBox="0 0 '+width+' '+(height+(backing?13:0))+'" aria-hidden="true">'+lines+names+notes+kicks+(part.bars>1?'<text x="334" y="'+(height-2)+'" text-anchor="end" font-size="8" fill="currentColor" opacity=".7">1/'+part.bars+'</text>':'')+'</svg>';
}
export function renderLesson({$,draft,checkpoint,lang,onChange,onStart,onCancel,onBack}){
 const ru=lang==='ru',l=(a,b)=>ru?a:b,stages=lessonOptions(draft.route,draft.strings),plan=checkpoint??makeLesson(draft),locked=!!checkpoint,done=locked&&plan.index===plan.items.length;
 $('welcomeTempo').hidden=true;$('dailyPlan').hidden=false;
 $('planBack').textContent=l('← К направлениям','← Directions');$('planBack').onclick=onBack;
 $('focusTitle').textContent=groups[draft.route][ru?0:1];$('focusTitleBtn').onclick=onBack;
 $('focusDesc').textContent=done?l('Занятие завершено','Lesson completed'):locked?l('Продолжение занятия','Resume lesson'):l('Выбери упражнение, с которого начнёшь.','Choose your starting exercise.');
 $('planLength').setAttribute('aria-label',l('Продолжительность занятия','Lesson duration'));$('starterTempo').setAttribute('aria-label',l('Исходный темп','Starting tempo'));$('planLengthText').textContent=plan.minutes+' '+l('мин','min');$('planLength').disabled=locked;
 $('planLength').onclick=()=>onChange('minutes',lessonLengths);
 const focusLabel=s=>getExercise(s.exercise,draft.strings)[lang]+(s.mode==='ghost'?' · '+l('без клика','silent bars'):'');
 $('planPattern').previousElementSibling.textContent=l('Первое упражнение','First exercise');
 $('planPattern').textContent=focusLabel(stages[draft.focus])+' ⌄';
 $('planPattern').disabled=locked;$('planPattern').onclick=()=>onChange('focus',stages.map((s,i)=>({value:i,label:focusLabel(s)})));
 $('planSub').previousElementSibling.textContent=l('Техника','Technique');
 $('planSub').textContent=(draft.bank==='bass-finger'?l('Пальцы','Fingers'):l('Медиатор','Pick'))+' ⌄';
 $('planSub').disabled=locked;$('planSub').onclick=()=>onChange('bank',techniques.map((v,i)=>({value:v,label:i?l('Медиатор','Pick'):l('Пальцы','Fingers')})));
 $('starterTempo').hidden=false;$('starterTempo').disabled=locked;$('starterTempo').textContent=plan.bpm+' BPM ⌄';$('starterTempo').onclick=()=>onChange('bpm');
 $('dailySteps').innerHTML=plan.items.map((s,i)=>{
  const e=getExercise(s.exercise,plan.strings),state=locked&&i<plan.index?'done':locked&&i===plan.index?'current':'';
  const min=Math.floor(s.seconds/60),sec=s.seconds%60,duration=min+':'+String(sec).padStart(2,'0');
  const backing=s.accompaniment?{lock:l('Бочка с басом','Kick follows bass'),groove:l('Барабанный грув','Drum groove'),'double-kick':l('Двойная педаль','Double kick')}[s.accompaniment]:l('Метроном','Metronome');
  return '<article class="route-card bass-plan-step '+state+'"><span class="step-index">'+String(i+1).padStart(2,'0')+'</span><div class="step-score">'+lessonArt(e,plan.strings,s.mode,s.accompaniment)+'</div><div class="step-copy"><h2>'+esc(e[lang])+'</h2><p>'+esc(plan.results[i]?({clean:l('Чисто и уверенно','Clean and confident'),okay:l('Есть ошибки','Some mistakes'),hard:l('Слишком сложно','Too difficult')})[plan.results[i].rating]:backing+(s.mode==='ghost'?l(' · клик с паузами',' · silent bars'):''))+'</p></div><div class="route-bpm">'+s.bpm+' <small>BPM</small></div><span class="step-time">'+duration+'</span></article>';
 }).join('');
 $('beginPlan').textContent=done?l('К тренировкам','Back to training'):locked?l('Продолжить занятие','Resume lesson'):l('Начать занятие','Start lesson');$('beginPlan').onclick=onStart;
 $('planBasis').textContent=done?plan.results.length+' / '+plan.items.length+' · '+l('Самооценки сохранены','Self-ratings saved'):l('После каждого этапа — самооценка.','Self-rate each stage.');
 $('chooseDirection').hidden=true;
 $('cancelPlan').hidden=!locked||done;$('cancelPlan').textContent=l('Завершить план','End lesson');$('cancelPlan').onclick=onCancel;
}
export function renderSkillProgress({$,strings,history,lang}){
 const ru=lang==='ru';
 $('progressSkillSection').querySelector('h2').textContent=ru?'Навыки · самооценка':'Skills · self-rated';
 $('progressSkillSection').querySelector('p').textContent=ru?'Отмечены успешно выполненные этапы, а не измеренный уровень владения.':'Completed self-rated stages, not measured mastery.';
 const root=$('progressSkills');root.replaceChildren();
 for(const [id,title] of Object.entries(groups)){
  const progress=routeProgress(id,strings,history),row=document.createElement('div');row.className='bass-skill-progress';
  const name=document.createElement('strong');name.textContent=title[ru?0:1];
  const marks=document.createElement('span');marks.className='bass-route-steps';
  for(let i=0;i<progress.stages.length;i++){const m=document.createElement('i');m.classList.toggle('done',progress.done[i]);marks.append(m);}
  const score=document.createElement('span');score.textContent=progress.passed+' / '+progress.stages.length;row.append(name,marks,score);root.append(row);
 }
}
