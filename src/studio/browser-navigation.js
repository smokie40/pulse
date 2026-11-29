// One history bridge for both workspaces. History describes preparation and
// navigation, never a running audio engine. A stale live entry is restored
// by the controller as preparation, not by starting playback.
export function createBrowserNavigation({readRoute,restoreRoute,isBusy,onBusyBack,isModalOpen,closeModal,win=window}){
 const token=String(Date.now())+'-'+Math.random().toString(36).slice(2);
 const history=win.history;
 let restoring=false,closingModal=false;
 const state=()=>history.state?.repettNavigation;
 const owned=s=>s?.token===token;
 function write(route,modal,replace){
  const next={token,route,modal};
  history[replace?'replaceState':'pushState']({...history.state,repettNavigation:next},'');
 }
 function sync(){
  if(restoring||closingModal)return;
  const route=readRoute(),modal=isModalOpen(),previous=state();
  if(!route)return;
  if(owned(previous)&&previous.modal===modal&&JSON.stringify(previous.route)===JSON.stringify(route))return;
  write(route,modal,!owned(previous)||(previous.route.key===route.key&&previous.modal===modal));
 }
 function modalOpened(){sync();}
 function modalClosed(){
  if(restoring||closingModal)return;
  if(owned(state())&&state().modal){
   closingModal=true;history.back();
  }else sync();
 }
 function onPop(event){
  const target=event.state?.repettNavigation;
  if(!owned(target))return;
  if(closingModal){closingModal=false;sync();return;}
  if(isModalOpen()){
   restoring=true;
   try{closeModal();}finally{restoring=false;}
   const route=readRoute();
   write(route,false,target.route.key===route.key);return;
  }
  if(isBusy()){
   // Keep the active session and create a new entry at its current route.
   // Only an explicit user action can finish playback or cancel calibration.
   write(readRoute(),false,false);onBusyBack();return;
  }
  restoring=true;
  try{restoreRoute(target.route);}
  finally{restoring=false;write(readRoute(),isModalOpen(),true);}
 }
 win.addEventListener('popstate',onPop);
 return {sync,modalOpened,modalClosed};
}
