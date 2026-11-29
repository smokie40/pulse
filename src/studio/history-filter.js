// History-only filter. Totals and skill assessments remain independent.
export function createHistoryFilter({$,getLang,onChange}){
 let kind='all';
 const root=document.createElement('div');root.id='historyFilter';root.className='history-filter';root.setAttribute('role','group');$('historyRows').before(root);
 const category=x=>x.kind==='free'?'free':['exercise','plan','training'].includes(x.kind)||x.route?'training':'legacy';
 function apply(rows){return kind==='all'?rows:rows.filter(x=>category(x)===kind);}
 function render(rows){
  const ru=getLang()==='ru';root.setAttribute('aria-label',ru?'Тип записи':'Session type');
  const options=[['all',ru?'Все':'All'],['free',ru?'Свободная практика':'Free practice'],['training',ru?'Тренировки':'Training'],['legacy',ru?'Прежние записи':'Earlier records']];
  root.replaceChildren();
  for(const [id,label] of options){
   if(id==='legacy'&&!rows.some(x=>category(x)==='legacy')&&kind!==id)continue;
   const b=document.createElement('button');b.type='button';b.dataset.historyKind=id;b.textContent=label;b.setAttribute('aria-pressed',String(kind===id));
   b.onclick=()=>{kind=id;onChange();root.querySelector('[data-history-kind='+id+']')?.focus();};root.append(b);
  }
 }
 return {apply,render};
}
