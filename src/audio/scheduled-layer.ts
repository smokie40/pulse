import type {Note} from '../training';
export interface ScheduledLayer{
 readonly context:BaseAudioContext;
 step(note:Note,endTime:number):void;
 stop():void;
}
export class LayerGroup implements ScheduledLayer{
 constructor(readonly context:BaseAudioContext,private readonly layers:readonly ScheduledLayer[]){
  if(layers.some(layer=>layer.context!==context))throw new Error('Audio layers must share a context');
 }
 step(note:Note,endTime:number){for(const layer of this.layers)layer.step(note,endTime);}
 stop(){for(const layer of this.layers)layer.stop();}
}
