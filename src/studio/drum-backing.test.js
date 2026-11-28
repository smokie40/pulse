import {test,expect} from 'vitest';
import {supportsDrumBacking,createDrumBacking} from './drum-backing.js';
test('bass accompaniment cannot contaminate measured or guided drum practice',()=>{
 const cfg={beats:4,sub:4,mode:'steady'};
 expect(supportsDrumBacking(cfg,{})).toBe(true);
 expect(supportsDrumBacking(cfg,{mic:true})).toBe(false);
 expect(supportsDrumBacking(cfg,{planRun:{}})).toBe(false);
 for(const change of [{beats:7},{sub:5},{mode:'adaptive'}])expect(supportsDrumBacking({...cfg,...change},{})).toBe(false);
 for(const sub of [1,2,3,4,6])for(const mode of ['steady','ghost','ladder','accent','burst','morph'])expect(supportsDrumBacking({...cfg,sub,mode},{})).toBe(true);
 const b=createDrumBacking();expect(b.enabled).toBe(false);b.enabled=true;expect(b.enabled).toBe(true);
});
test('bass gain is independent from click configuration',()=>{const b=createDrumBacking();b.volume=45;b.enabled=true;expect(b.volume).toBe(45);b.enabled=false;expect(b.volume).toBe(45);});
