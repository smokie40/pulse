// One mixer row for preparation and free practice. IDs are supplied by the caller.
export function mixerChannel(id,label,value,{disabled=false,min=0}={}){
 return '<label class="mix-channel" for="'+id+'"><span>'+label+'</span><input id="'+id+'" type="range" min="'+min+'" max="100" value="'+value+'" '+(disabled?'disabled':'')+' style="--fill:'+value+'%"><output for="'+id+'">'+value+'%</output></label>';
}
export function bindMixerChannel(input,onChange){
 input.oninput=()=>{const value=Number(input.value);input.style.setProperty('--fill',value+'%');input.nextElementSibling.textContent=value+'%';onChange(value);};
}
