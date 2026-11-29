// Shared instrument navigation. Only the active instrument owns its workspace.
const key='pulse.instrument.v1',stringsKey='pulse.bass.strings.v1';
export function readInstrument(){try{const v=localStorage.getItem(key);return ['drums','bass4','bass5'].includes(v)?v:'drums';}catch{return 'drums';}}
export function rememberInstrument(v){if(['drums','bass4','bass5'].includes(v))try{localStorage.setItem(key,v);if(v!=='drums')localStorage.setItem(stringsKey,v==='bass5'?'5':'4');}catch{}}
function preferredBass(){try{return localStorage.getItem(stringsKey)==='5'?'bass5':'bass4';}catch{return 'bass4';}}
export function instrumentUrl(v,lang){return (v==='drums'?'./index.html':'./bass.html')+'?instrument='+v+'&lang='+lang;}
export function renderInstrument(root,value,lang){
 const ru=lang==='ru',isBass=value!=='drums',drums=root.querySelector('#instrumentDrums'),bass=root.querySelector('#instrumentBass'),strings=root.querySelector('#bassStrings');
 root.dataset.instrument=value;
 root.querySelector('.instrument-segments').setAttribute('aria-label',ru?'Инструмент':'Instrument');
 drums.querySelector('span').textContent=ru?'Барабаны':'Drums';bass.querySelector('span').textContent=ru?'Бас':'Bass';
 drums.setAttribute('aria-pressed',String(!isBass));bass.setAttribute('aria-pressed',String(isBass));
 strings.hidden=!isBass;strings.setAttribute('aria-label',ru?'Количество струн':'Number of strings');
 strings.options[0].textContent=ru?'4 струны':'4 strings';strings.options[1].textContent=ru?'5 струн':'5 strings';
 strings.value=isBass?value:preferredBass();
}
export function setInstrumentDisabled(root,disabled){root.querySelectorAll('button,select').forEach(el=>el.disabled=!!disabled);}
export function bindInstrument(root,onChange){
 const drums=root.querySelector('#instrumentDrums'),bass=root.querySelector('#instrumentBass'),strings=root.querySelector('#bassStrings');
 drums.onclick=()=>{if(root.dataset.instrument!=='drums')onChange('drums');};
 bass.onclick=()=>{if(root.dataset.instrument==='drums')onChange(preferredBass());};
 strings.onchange=()=>{if(root.dataset.instrument!==strings.value)onChange(strings.value);};
}
