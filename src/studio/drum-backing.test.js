import {test,expect} from 'vitest';
import {supportsDrumBacking,createDrumBacking} from './drum-backing.js';
test('bass accompaniment cannot contaminate measured or guided drum practice',()=>{
 const cfg={beats:4,sub:4,mode:'steady'};
 expect(supportsDrumBacking(cfg,{})).toBe(true);
 expect(supportsDrumBacking(cfg,{mic:true})).toBe(false);
 expect(supportsDrumBacking(cfg,{planRun:{}})).toBe(false);
 for(const change of [{beats:7},{sub:3},{mode:'adaptive'},{mode:'ghost'}])expect(supportsDrumBacking({...cfg,...change},{})).toBe(false);
 const b=createDrumBacking();expect(b.enabled).toBe(false);b.enabled=true;expect(b.enabled).toBe(true);
});