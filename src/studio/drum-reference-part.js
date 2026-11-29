import {barSpec,rudiments} from '../training';
import {compileDrumGrid} from '../music/score';

// The existing drum workspace trains sticking on one surface (snare).
// R/L labels specify the player's hands, not different instrument pitches.
export function drumReferencePart(cfg,bar,sub){
 const meter={numerator:cfg.beats,denominator:4,tempoUnit:4};
 const accent=cfg.mode==='accent'?barSpec(cfg,bar).accent:-1;
 return compileDrumGrid(meter,sub,1,Array.from({length:cfg.beats*sub},(_,slot)=>({
  slot,voice:cfg.referenceVoice==='kick'?'kick':'snare',velocity:slot%sub===accent?112:76,accent:slot%sub===accent
 })));
}
export function referenceConfig(cfg){
 if(!rudiments.some(r=>r.id===cfg.rudiment)||cfg.mode==='adaptive')return null;
 const mode=['accent','burst','morph'].includes(cfg.mode)?cfg.mode:'steady';
 const sub=barSpec({...cfg,mode},0).sub;
 if(96%sub!==0||mode==='morph'&&(cfg.morphSequence??[2,3,4,6]).some(n=>96%n!==0))return null;
 const bars=mode==='accent'?sub:mode==='burst'?4:mode==='morph'?2*(cfg.morphSequence?.length||4):1;
 return {...cfg,mode,sub,minutes:bars*cfg.beats/cfg.bpm,countIn:0,volume:0,clickSub:false};
}

export function supportsLiveDrumReference(cfg){
 return cfg.mode!=='adaptive'&&!!referenceConfig(cfg);
}
