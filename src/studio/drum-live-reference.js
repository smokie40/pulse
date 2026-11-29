import {barSpec} from '../training';
import {loadManifest,prepareBank} from '../audio/sample-loader';
import {SamplePlayer} from '../audio/sample-player';
import {ScorePlayback} from '../audio/score-playback';
import {drumReferencePart,supportsLiveDrumReference} from './drum-reference-part.js';

// The live guide uses the same musical events as the existing audition.
export async function prepareLiveDrumReference(engine,cfg,volume,signal){
 if(!supportsLiveDrumReference(cfg))throw new Error('Unsupported drum reference');
 await engine.init();signal.throwIfAborted();
 const ctx=engine.ctx,base=new URL('soundbanks/prototype/',document.baseURI);
 const manifest=await loadManifest(new URL('manifest.json',base),signal),bank=manifest.banks.find(b=>b.id==='muldjord');
 if(!bank)throw new Error('Missing drum reference recordings');
 const bars=cfg.mode==='accent'?cfg.sub:cfg.mode==='burst'?4:cfg.mode==='morph'?2*(cfg.morphSequence?.length||4):1;
 const provider=(bar,sub)=>drumReferencePart(cfg,bar,sub);
 const events=Array.from({length:bars},(_,bar)=>provider(bar,barSpec(cfg,bar).sub).events).flat();
 const loaded=await prepareBank(ctx,base,bank,events,{signal});signal.throwIfAborted();
 const player=new SamplePlayer(ctx,loaded,ctx.destination,.42*volume/100);
 return {layer:new ScorePlayback(player,provider),dispose:()=>player.dispose(),setVolume:v=>player.setVolume(.42*v/100)};
}
