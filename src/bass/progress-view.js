import {createHistoryFilter} from '../studio/history-filter.js';
import {practiceSummary,periodHistory} from '../analytics';
import {renderActivityChart} from '../studio-charts.js';
import {localDay,fmt} from '../studio-state.js';
import {getExercise} from './catalog.js';
import {modeLabel,noteLabel} from '../studio/music-labels.js';

export function createBassProgress({$,getState,t,name,accompanimentName,renderSkillProgress}){
 let days=30,expanded=false;
 const filter=createHistoryFilter({$,getLang:()=>getState().lang,onChange:()=>{expanded=false;render();}});
 const el=(tag,value,cls)=>{const node=document.createElement(tag);if(value!==undefined)node.textContent=value;if(cls)node.className=cls;return node;};
 function render(){
  const {strings,history,lang,storageFailed}=getState(),ru=lang==='ru',l=(a,b)=>ru?a:b,locale=ru?'ru-RU':'en-GB',today=localDay();
  const all=history.filter(x=>x.strings===strings&&Number.isFinite(new Date(x.at).getTime())).map(x=>({...x,date:new Date(x.at).toISOString(),practiceDay:localDay(new Date(x.at))}));
  const rows=periodHistory(all,today,days),p=practiceSummary(all,today,days);
  $('practiceTotals').querySelector('h2').textContent=l('Вся практика за период','All practice in period');
  $('totalTime').textContent=p.seconds>0&&p.seconds<60?'<1':(p.seconds/60).toFixed(1);
  $('totalSessions').textContent=p.exercises;$('activeDays').textContent=p.days;
  for(const b of $('progressRange').querySelectorAll('button')){b.querySelector('span').textContent=l('дн.','d');b.setAttribute('aria-pressed',String(Number(b.dataset.days)===days));}
  const split=$('bassActivitySplit');split.replaceChildren();
  for(const [kind,label] of [['free',l('Свободная практика','Free practice')],['training',l('Тренировки','Training')],['legacy',l('Прежние записи','Earlier records')]]){
   const seconds=rows.filter(x=>kind==='free'?x.kind==='free':kind==='training'?x.kind==='exercise'||x.kind==='plan'||x.route:!x.kind&&!x.route).reduce((n,x)=>n+x.seconds,0);
   if(!seconds)continue;const row=el('div');row.append(el('span',label),el('strong',fmt(seconds)));split.append(row);
  }
  split.hidden=!split.children.length;
  $('activitySection').querySelector('h2').textContent=l('Практика по дням','Practice by day');
  $('activitySection').hidden=!p.exercises;
  $('activityGraph').innerHTML=p.exercises?renderActivityChart(t,d=>new Date(d+'T12:00:00').toLocaleDateString(locale,{day:'numeric',month:'short'}),p.activity):'';
  renderSkillProgress({$,strings,history,lang});
  $('progressSkillSection').querySelector('h2').textContent=l('Навыки · самооценка за всё время','Skills · all-time self-ratings');
  $('progressSkillSection').querySelector('p').textContent=l('Отмечены успешно выполненные этапы, а не измеренный уровень владения.','Completed self-rated stages, not measured mastery.');
  filter.render(rows,all);const visible=filter.apply(rows,all),root=$('historyRows');root.replaceChildren();
  if(!visible.length)root.append(el('p',l('Нет записей по выбранному фильтру.','No sessions match this filter.'),'history-empty'));
  for(const item of visible.slice(0,expanded?visible.length:8)){
   const free=item.kind==='free',exercise=item.exercise?getExercise(item.exercise,strings):null,row=el('details',undefined,'history-row'),summary=el('summary'),copy=el('div');
   copy.append(el('strong',free?l('Свободная практика','Free practice'):exercise?name(exercise):l('Упражнение','Exercise')),el('p',[new Date(item.at).toLocaleDateString(locale),free&&exercise?name(exercise):'',modeLabel(item.mode??'steady',lang)].filter(Boolean).join(' · ')));
   const rating=free?l('Без анализа','No analysis'):item.rating?t(item.rating):t('unrated');
   summary.append(copy,el('span',fmt(item.seconds)),el('span',(item.initialBpm&&item.initialBpm!==item.bpm?item.initialBpm+' → ':'')+item.bpm+' BPM'),el('strong',rating,'history-score self-rating'));
   const detail=el('div',undefined,'history-detail');
   if(item.beats&&item.sub)detail.append(el('p',item.beats+'/'+(item.beats===7?8:4)+' · '+noteLabel(item.sub,lang,item.beats)));
   detail.append(el('p',l('Сопровождение: ','Backing: ')+accompanimentName(item.accompaniment)),el('p',free?l('Звуковой анализ не проводился.','No audio analysis was performed.'):l('Самооценка: ','Self-rating: ')+rating));
   if(item.completed===false&&!free)detail.append(el('p',l('Остановлено до завершения.','Stopped before completion.')));
   row.append(summary,detail);root.append(row);
  }
  $('historyMore').hidden=visible.length<=8;$('historyMore').textContent=(expanded?l('Свернуть','Show less'):l('Показать все','Show all'))+' ('+visible.length+')';
  $('storageWarning').classList.toggle('storage-failed',storageFailed);
  $('storageWarning').textContent=storageFailed?t('storageError'):l('История хранится в этом браузере: до 200 последних сессий бас-гитары.','History is stored in this browser: up to 200 most recent bass sessions.');
 }
 $('progressRange').onclick=e=>{const b=e.target.closest('[data-days]');if(b){days=Number(b.dataset.days);expanded=false;render();}};
 $('historyMore').onclick=()=>{expanded=!expanded;render();};
 return {render};
}
