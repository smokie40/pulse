// Use the same mutually exclusive classification for totals and history.
export const sessionCategory=x=>x.kind==='free'?'free':['exercise','plan','training'].includes(x.kind)||x.route?'training':'legacy';
// History-only filter. Totals and skill assessments remain independent.
export function createHistoryFilter({$,getLang,onChange}){
 let kind='all',allTime=false;
 const root=document.createElement('div');root.id='historyFilter';root.className='history-filter';root.setAttribute('role','group');$('historyRows').before(root);
 const category=sessionCategory;
 function source(rows,all){return allTime?all:rows;}
 function apply(rows,all=rows){const records=source(rows,all);return kind==='all'?records:records.filter(x=>category(x)===kind);}
 function render(rows,all=rows){
  const records=source(rows,all);
  const ru=getLang()==='ru';root.setAttribute('aria-label',ru?'Тип записи':'Session type');
  const options=[['all',ru?'Все':'All'],['free',ru?'Свободная практика':'Free practice'],['training',ru?'Тренировки':'Training'],['legacy',ru?'Прежние записи':'Earlier records']];
  root.replaceChildren();
  for(const [id,label] of options){
   if(id==='legacy'&&!records.some(x=>category(x)==='legacy')&&kind!==id)continue;
   const b=document.createElement('button');b.type='button';b.dataset.historyKind=id;b.textContent=label;b.setAttribute('aria-pressed',String(kind===id));
   b.onclick=()=>{kind=id;onChange();root.querySelector('[data-history-kind='+id+']')?.focus();};root.append(b);
  }
  const scope=document.createElement('button');scope.type='button';scope.id='historyAllTime';scope.textContent=ru?'За всё время':'All time';scope.setAttribute('aria-pressed',String(allTime));scope.onclick=()=>{allTime=!allTime;onChange();$('historyAllTime')?.focus();};root.append(scope);
 }
 return {apply,render};
}
