// Shared instrument navigation. Only the active instrument owns its workspace.
const key='pulse.instrument.v1';
export function readInstrument(){try{const v=localStorage.getItem(key);return ['drums','bass4','bass5'].includes(v)?v:'drums';}catch{return 'drums';}}
export function rememberInstrument(v){if(['drums','bass4','bass5'].includes(v))try{localStorage.setItem(key,v);}catch{}}
export function instrumentUrl(v,lang){return (v==='drums'?'./index.html':'./bass.html')+'?instrument='+v+'&lang='+lang;}
export function renderInstrument(select,value,lang){select.setAttribute('aria-label',lang==='ru'?'Инструмент':'Instrument');const names=lang==='ru'?['Барабаны','Бас · 4 струны','Бас · 5 струн']:['Drums','Bass · 4 strings','Bass · 5 strings'];Array.from(select.options).forEach((o,i)=>o.textContent=names[i]);select.value=value;}
