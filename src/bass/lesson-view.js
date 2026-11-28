import {routeProgress} from './routes.js';
import {lessonLengths,techniques,makeLesson,lessonCriterion,lessonOptions} from './lesson.js';
import {groups,getExercise} from './catalog.js';
import {bassMaterial} from './material.js';
import {drumPartFor} from './practice-sound.js';

const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
// Compact, real attack/hold/rest diagram. No decorative or invented notes.
export function lessonArt(exercise,strings,mode='steady',backing=null){
 const sub=['burst','morph'].includes(mode)?2:exercise.sub;
 const {part,slots}=bassMaterial(exercise,strings,{mode,sub});
 const width=240,step=width/slots.length;
 const notes=slots.map((s,i)=>s.kind==='attack'?'<rect x="'+(i*step+2)+'" y="9" width="'+Math.max(1,step-4)+'" height="13" rx="1.5" fill="currentColor"/>':s.kind==='hold'?'<path d="M'+(i*step)+' 15h'+step+'" stroke="currentColor" stroke-width="2"/>':'').join('');
 const lines=slots.map((_,i)=>i%sub===0?'<path d="M'+(i*step)+' 3V28" stroke="currentColor" opacity=".25"/>':'').join('');
 const kicks=backing?drumPartFor(exercise,strings,mode,0,sub,backing).events.filter(e=>e.voice==='kick').map(e=>'<circle cx="'+(e.tick/part.length*width+2)+'" cy="36" r="2" fill="var(--accent)"/>').join(''):'';
 return '<svg viewBox="0 0 240 '+(backing?42:32)+'" aria-hidden="true">'+lines+notes+kicks+'</svg>';
}
export function renderLesson({$,draft,checkpoint,lang,onChange,onStart,onCancel,onBack}){
 const ru=lang==='ru',l=(a,b)=>ru?a:b,stages=lessonOptions(draft.route,draft.strings),plan=checkpoint??makeLesson(draft),locked=!!checkpoint,done=locked&&plan.index===plan.items.length;
 $('welcomeTempo').hidden=true;$('dailyPlan').hidden=false;
 $('planBack').textContent=l('← Направления','← Directions');$('planBack').onclick=onBack;
 $('focusTitle').textContent=groups[draft.route][ru?0:1];$('focusTitleBtn').onclick=onBack;
 $('focusDesc').textContent=done?l('Занятие завершено','Lesson completed'):locked?l('Продолжение занятия','Resume lesson'):l('Выбери исходный уровень и продолжительность занятия.','Choose your starting point and lesson length.');
 $('planLengthText').textContent=plan.minutes+' '+l('мин','min');$('planLength').disabled=locked;
 $('planLength').onclick=()=>onChange('minutes',lessonLengths);
 $('planPattern').previousElementSibling.textContent=l('Начать с','Start with');
 $('planPattern').replaceChildren(...stages.map((s,i)=>new Option(getExercise(s.exercise,draft.strings)[lang]+(s.mode==='ghost'?' · '+l('без клика','silent bars'):''),String(i),false,i===draft.focus)));
 $('planPattern').disabled=locked;$('planPattern').onchange=e=>onChange('focus',Number(e.target.value));
 $('planSub').previousElementSibling.textContent=l('Техника','Technique');
 $('planSub').replaceChildren(...techniques.map((v,i)=>new Option(i?l('Медиатор','Pick'):l('Пальцы','Fingers'),v,false,v===draft.bank)));
 $('planSub').disabled=locked;$('planSub').onchange=e=>onChange('bank',e.target.value);
 $('starterTempo').hidden=false;$('starterTempo').disabled=locked;$('starterTempo').textContent=l('Исходный темп','Starting tempo')+' · '+plan.bpm+' BPM ↗';$('starterTempo').onclick=()=>onChange('bpm');
 $('dailySteps').innerHTML=plan.items.map((s,i)=>{
  const e=getExercise(s.exercise,plan.strings),state=locked&&i<plan.index?'done':locked&&i===plan.index?'current':'';
  const min=Math.floor(s.seconds/60),sec=s.seconds%60,duration=min+':'+String(sec).padStart(2,'0');
  const backing=s.accompaniment?{lock:l('Бочка с басом','Kick follows bass'),groove:l('Барабанный грув','Drum groove'),'double-kick':l('Двойная педаль','Double kick')}[s.accompaniment]:l('Метроном','Metronome');
  return '<article class="route-card '+state+'" style="--weight:'+s.seconds+'"><div class="route-top"><span>'+String(i+1).padStart(2,'0')+'</span><span>'+duration+'</span></div>'+lessonArt(e,plan.strings,s.mode,s.accompaniment)+'<h2>'+esc(e[lang])+'</h2><div class="route-bpm">'+s.bpm+' BPM</div><div class="route-pattern">'+esc(backing)+'</div><p>'+esc(plan.results[i]?({clean:l('Чисто и уверенно','Clean and confident'),okay:l('Есть ошибки','Some mistakes'),hard:l('Слишком сложно','Too difficult')})[plan.results[i].rating]:lessonCriterion(s,lang)||e[lang+'Hint'])+'</p></article>';
 }).join('');
 $('beginPlan').textContent=done?l('К тренировкам','Back to training'):locked?l('Продолжить занятие','Resume lesson'):l('Начать занятие','Start lesson');$('beginPlan').onclick=onStart;
 $('planBasis').textContent=done?plan.results.length+' / '+plan.items.length+' · '+l('Самооценки сохранены','Self-ratings saved'):l('После каждого этапа — самооценка.','Self-rate each stage.');
 $('chooseDirection').textContent=l('Изменить направление','Change direction')+' ↗';$('chooseDirection').onclick=onBack;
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
