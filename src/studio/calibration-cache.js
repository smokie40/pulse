// Local, versioned calibration coefficients only; no audio or captured features.
export const CAL_VERSION=1;
const finite=(v,lo,hi)=>typeof v==='number'&&Number.isFinite(v)&&v>=lo&&v<=hi;
const keys=['sound','volume','accentVolume','beatVolume','subVolume','sensitivity'];
export function calibrationKey(config,device){
 if(!device?.input||!finite(device.rate,16000,192000)||typeof config.sound!=='string'||!keys.slice(1).every(k=>finite(config[k],0,100)))return null;
 return JSON.stringify([device.input,device.rate,device.output??'',device.processing??'',...keys.map(k=>config[k])]);
}
export function makeCalibration(profile,config,device){
 const key=calibrationKey(config,device);
 if(!key||!profile||!Array.isArray(profile.weights)||profile.weights.length!==6||!profile.weights.every(v=>finite(v,-1,1))||!profile.weights.some(v=>v>0)||!finite(profile.noise,0,10)||!finite(profile.sensitivity,0,100)||profile.sensitivity!==config.sensitivity)return null;
 return {version:CAL_VERSION,key,profile:{weights:[...profile.weights],noise:profile.noise,sensitivity:profile.sensitivity}};
}
export function restoreCalibration(saved,config,device){
 if(saved?.version!==CAL_VERSION)return null;
 const clean=makeCalibration(saved.profile,config,device);
 return clean&&saved.key===clean.key?clean.profile:null;
}
