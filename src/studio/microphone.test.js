import {test,expect,vi} from 'vitest';
import {createMicrophone} from './microphone.js';
import {steps} from '../calibration';
import {translations} from '../studio-i18n.js';

function fixture({storage=null,connected=true,onDone=vi.fn()}={}){
 const nodes=new Map();
 const $=id=>{if(!nodes.has(id))nodes.set(id,{textContent:'',innerHTML:'',children:[],hidden:false,disabled:false,classList:{toggle(){}}});return nodes.get(id);};
 let verified=false,sensitivity=50,profile=null;const track=new EventTarget(),device={input:'mic-a',rate:48000,output:'',processing:'raw'};const stream={getAudioTracks:()=>[track]};
 const state=()=>({page:'lab',guidePurpose:null,guideReturnSetup:false,verified,volume:55,sensitivity,sound:'woodblock',accentVolume:100,beatVolume:100,subVolume:100});
 const engine={timingCalibration:null,measureLatency:vi.fn(async()=>{const v={offsetMs:77,jitterMs:1,trials:7,correlation:.9};engine.timingCalibration=v;return v;}),mic:connected,calibrationDevice:device,stream:connected?stream:null,enableMic:vi.fn(async()=>{engine.mic=true;engine.stream=stream;}),disableMic:vi.fn(()=>{engine.mic=false;engine.stream=null;engine.timingCalibration=null;}),configureSound:vi.fn(),stop:vi.fn(),meterRms:0,diagnosticLiveCount:0,setSensitivity:vi.fn(),setPadProfile:vi.fn(p=>{profile=p;}),capture:vi.fn(async(step,seconds,expected)=>{
  const frames=Array.from({length:1500},(_,i)=>[i*.002,0,0,1e-9,1,Array(6).fill(1e-9)]);
  const n=step==='leak'?8:expected;
  for(let i=0;i<n;i++){const bands=step==='leak'?[1e-9,1e-9,.003,1e-9,1e-9,1e-9]:[.005,.001,.0001,1e-9,1e-9,1e-9];frames[100+i*50][5]=bands;}
  if(profile)for(const f of frames){f[1]=f[5].reduce((s,v,i)=>s+v*profile.weights[i],0);f[2]=f[1];f[3]=profile.noise;}
  return {step,expected,liveCount:profile?expected:0,frames};
 })};
 const t=k=>translations.ru[k]??k;
 const mic=createMicrophone({$,t,tr:t,engine,getState:state,setSensitivity:v=>{sensitivity=v;},setVolume(){},setVerified:v=>{verified=v;},setRunVerified(){},config:()=>state(),persist(){},render(){mic.render();},stop(){},openGuide(){},storage,onDone});
 mic.render();return {$,engine,mic,track,onDone,verified:()=>verified};
}
test('pad profile requires a fresh click-only capture and two held-out tests before verification',async()=>{
 vi.useFakeTimers();vi.stubGlobal('window',{addEventListener(){}});
 try{const {$,engine,mic,verified}=fixture();
 expect($('calCurrent').innerHTML).toContain('id="calLive">0');expect($('exportCal').disabled).toBe(true);
 for(let i=0;i<4;i++)await $('calStart').onclick();
 expect($('calFeedback').textContent).toContain('Профиль построен');expect($('calStart').textContent).toContain('Проверка клика');
 expect(engine.setPadProfile).toHaveBeenCalledOnce();expect(verified()).toBe(false);expect($('calCounter').textContent).toBe('4 / 7');expect($('calCurrent').innerHTML).toContain('id="calLive">0');
 await $('calStart').onclick();expect(engine.measureLatency).toHaveBeenCalledOnce();await $('calStart').onclick();expect(verified()).toBe(false);
 await $('calStart').onclick();expect(verified()).toBe(true);expect(engine.capture.mock.calls.map(x=>x[0])).toEqual(['noise','leak','normal','quiet','leak','fast','mixed']);expect($('calCurrent').innerHTML).toContain('Калибровка завершена');expect($('calCounter').textContent).toBe('7 / 7');expect($('calStart').textContent).toBe('Готово');expect($('calFeedback').hidden).toBe(true);
 mic.reset();expect(verified()).toBe(false);expect(engine.setPadProfile).toHaveBeenLastCalledWith(null);
 }finally{vi.clearAllTimers();vi.useRealTimers();vi.unstubAllGlobals();}
});
test('insufficient spectral capture cannot certify recognition',async()=>{
 vi.useFakeTimers();vi.stubGlobal('window',{addEventListener(){}});
 try{const {$,engine,verified}=fixture();engine.capture.mockImplementationOnce(async(step,seconds,expected)=>({step,expected,liveCount:0,frames:[]}));
 await $('calStart').onclick();expect(verified()).toBe(false);expect(engine.setPadProfile).not.toHaveBeenCalled();expect($('calFeedback').textContent).toContain('Запись неполная');expect($('calStart').textContent).toContain('Повторить');expect(engine.capture.mock.calls.map(x=>x[0])).toEqual(['noise']);await $('calStart').onclick();expect(engine.capture.mock.calls.map(x=>x[0])).toEqual(['noise','noise']);
 }finally{vi.clearAllTimers();vi.useRealTimers();vi.unstubAllGlobals();}
});

test('temporary mute preserves profile and completed calibration; pagehide restores profile without retraining',async()=>{
 vi.useFakeTimers();const handlers={};vi.stubGlobal('window',{addEventListener:(k,fn)=>{handlers[k]=fn;}});
 let saved=null,wanted=false;const storage={readCalibration:()=>saved,saveCalibration:v=>{saved=v;return true;},readMicWanted:()=>wanted,saveMicWanted:v=>{wanted=v;}};
 try{
 const {$,engine,track,verified}=fixture({storage,connected:false});await $('micToggle').onclick();
 for(let i=0;i<7;i++)await $('calStart').onclick();
 expect(verified()).toBe(true);expect($('calCurrent').innerHTML).toContain('Профиль сохранён автоматически.');expect(saved.profile.weights).toHaveLength(6);expect(wanted).toBe(true);
 const original=saved,applied=engine.setPadProfile.mock.calls.length;track.dispatchEvent(new Event('mute'));track.dispatchEvent(new Event('unmute'));
 expect(verified()).toBe(true);expect(engine.setPadProfile.mock.calls.length).toBe(applied);expect(engine.disableMic).not.toHaveBeenCalled();
 handlers.pagehide();handlers.pageshow({persisted:true});expect(saved).toEqual(original);expect(verified()).toBe(false);expect($('micToggle').textContent).toBe('Подключить снова');
 await $('micToggle').onclick();expect(engine.setPadProfile).toHaveBeenLastCalledWith(original.profile);expect($('calCounter').textContent).toBe('4 / 7');expect($('calSteps').innerHTML).toContain('Сохранено');expect(verified()).toBe(false);
 for(let i=0;i<3;i++)await $('calStart').onclick();expect(verified()).toBe(true);expect(engine.capture.mock.calls.slice(-3).map(x=>x[0])).toEqual(['leak','fast','mixed']);
 await $('micToggle').onclick();expect(wanted).toBe(false);expect(saved).not.toBeNull();
 const fresh=fixture({storage,connected:false});await fresh.$('micToggle').onclick();expect(fresh.engine.setPadProfile).toHaveBeenLastCalledWith(saved.profile);expect(fresh.$('calCounter').textContent).toBe('4 / 7');expect(fresh.verified()).toBe(false);
 }finally{vi.clearAllTimers();vi.useRealTimers();vi.unstubAllGlobals();}
});

test('failed joint learning retains all captures and retries just one stage',async()=>{
 vi.useFakeTimers();vi.stubGlobal('window',{addEventListener(){}});
 try{
 const {$,engine,verified}=fixture(),normalCapture=engine.capture.getMockImplementation();
 engine.capture.mockImplementation(async(step,seconds,expected)=>{
  const c=await normalCapture(step,seconds,expected);
  if(step==='quiet'&&!engine.capture.mock.calls.some((x,i,a)=>x[0]==='quiet'&&i<a.length-1)){
   c.frames=c.frames.map(f=>[f[0],0,0,1e-9,1,Array(6).fill(1e-9)]);c.liveCount=0;
  }else c.liveCount=expected;
  return c;
 });
 for(let i=0;i<4;i++)await $('calStart').onclick();
 expect(verified()).toBe(false);expect($('calCounter').textContent).toBe('4 / 7');expect($('calFeedback').textContent).toContain('Не удалось разделить');expect($('calStart').textContent).toContain('Повторить');
 await $('calStart').onclick();expect(engine.capture.mock.calls.map(x=>x[0])).toEqual(['noise','leak','normal','quiet','quiet']);expect($('calFeedback').textContent).toContain('Профиль построен');
 }finally{vi.clearAllTimers();vi.useRealTimers();vi.unstubAllGlobals();}
},20000);
test('a failed validation stays on that step and shows the actual and expected count',async()=>{
 vi.useFakeTimers();vi.stubGlobal('window',{addEventListener(){}});
 try{
 const {$,engine,verified}=fixture();
 for(let i=0;i<4;i++)await $('calStart').onclick();
 const capture=engine.capture.getMockImplementation();
 engine.capture.mockImplementationOnce(async(...args)=>({...await capture(...args),liveCount:2}));
 await $('calStart').onclick();expect($('calFeedback').textContent).toContain('Этап не пройден');expect($('calFeedback').textContent).toContain('2 / 0');expect($('calStart').textContent).toContain('Повторить');expect(verified()).toBe(false);expect(engine.measureLatency).not.toHaveBeenCalled();
 await $('calStart').onclick();expect($('calFeedback').textContent).toContain('Этап пройден');expect(engine.capture.mock.calls.slice(-2).map(x=>x[0])).toEqual(['leak','leak']);
 }finally{vi.clearAllTimers();vi.useRealTimers();vi.unstubAllGlobals();}
});

test('failed final mixed stage keeps its instructions and retries without resetting',async()=>{
 vi.useFakeTimers();vi.stubGlobal('window',{addEventListener(){}});
 try{
 const {$,engine,verified}=fixture();
 for(let i=0;i<6;i++)await $('calStart').onclick();
 const capture=engine.capture.getMockImplementation();
 engine.capture.mockImplementationOnce(async(...args)=>({...await capture(...args),liveCount:8}));
 await $('calStart').onclick();
 expect(verified()).toBe(false);expect($('calCounter').textContent).toBe('6 / 7');expect($('calFeedback').textContent).toContain('8 / 10');
 expect($('calCurrent').innerHTML).toContain('id="calLive">10');expect($('calStart').textContent).toContain('Повторить');
 await $('calStart').onclick();expect(verified()).toBe(true);expect(engine.capture.mock.calls.slice(-2).map(x=>x[0])).toEqual(['mixed','mixed']);
 }finally{vi.clearAllTimers();vi.useRealTimers();vi.unstubAllGlobals();}
});

test('training click is a distinct green operation before latency and Done exits without disconnecting',async()=>{
 vi.useFakeTimers();vi.stubGlobal('window',{addEventListener(){}});
 try{
 const {$,engine,onDone,verified}=fixture();for(let i=0;i<4;i++)await $('calStart').onclick();
 expect($('calSteps').innerHTML).toContain('Запись клика');expect($('calSteps').innerHTML).toContain('Проверка клика');expect(($('calSteps').innerHTML.match(/class="done"/g)||[]).length).toBe(4);
 let finish;engine.measureLatency.mockImplementationOnce(()=>new Promise(resolve=>{finish=()=>{engine.timingCalibration={offsetMs:68,jitterMs:0,trials:7};resolve(engine.timingCalibration);};}));
 const pending=$('calStart').onclick();await Promise.resolve();await Promise.resolve();expect($('calSteps').innerHTML).toContain('0/0 ✓');expect(($('calSteps').innerHTML.match(/done/g)||[]).length).toBe(5);expect(verified()).toBe(false);finish();await pending;
 await $('calStart').onclick();await $('calStart').onclick();expect(verified()).toBe(true);
 await $('calStart').onclick();expect(onDone).toHaveBeenCalledOnce();expect(engine.disableMic).not.toHaveBeenCalled();expect(verified()).toBe(true);
 }finally{vi.clearAllTimers();vi.useRealTimers();vi.unstubAllGlobals();}
});

test('failed storage write does not claim the profile was saved',async()=>{
 vi.useFakeTimers();vi.stubGlobal('window',{addEventListener(){}});
 try{
 const storage={readCalibration:()=>null,saveCalibration:vi.fn(()=>false),readMicWanted:()=>false,saveMicWanted:()=>true};
 const {$,verified}=fixture({storage});for(let i=0;i<7;i++)await $('calStart').onclick();
 expect(verified()).toBe(true);expect($('calCurrent').innerHTML).toContain('Профиль действует до закрытия страницы.');expect($('calCurrent').innerHTML).not.toContain('Профиль сохранён автоматически.');
 }finally{vi.clearAllTimers();vi.useRealTimers();vi.unstubAllGlobals();}
});
