import {test,expect} from 'vitest';
import {makeCalibration,restoreCalibration} from './calibration-cache.js';
const config={sound:'woodblock',volume:100,accentVolume:100,beatVolume:100,subVolume:100,sensitivity:65,bpm:50,sub:4};
const device={input:'mic-a',rate:48000,output:'speaker-a',processing:'raw'};
const profile={weights:[1,0,-.25,0,0,0],noise:1e-9,sensitivity:65};
test('same acoustic profile is reusable at different tempos and subdivisions',()=>{const saved=makeCalibration(profile,config,device);expect(restoreCalibration(JSON.parse(JSON.stringify(saved)),{...config,bpm:140,sub:8},device)).toEqual(profile);expect(Object.keys(saved)).toEqual(['version','key','profile']);});
test('different device, output, sample rate, processing or sound levels invalidate cached coefficients',()=>{const saved=makeCalibration(profile,config,device);for(const patch of [{input:'mic-b'},{output:'speaker-b'},{rate:44100},{processing:'agc'}])expect(restoreCalibration(saved,config,{...device,...patch})).toBeNull();for(const patch of [{sound:'rimshot'},{volume:70},{sensitivity:50},{subVolume:80}])expect(restoreCalibration(saved,{...config,...patch},device)).toBeNull();});
test('invalid cache never installs a profile',()=>{const saved=makeCalibration(profile,config,device);expect(restoreCalibration({...saved,profile:{...profile,weights:[1]}},config,device)).toBeNull();expect(restoreCalibration({...saved,version:99},config,device)).toBeNull();expect(makeCalibration(profile,config,{...device,input:''})).toBeNull();});
