// Modal focus ownership and keyboard containment. Browser history hooks are
// optional so dialogs can be tested independently of the workspace.
export function createDialog($,{onOpen=()=>{},onClose=()=>{}}={}){
 let lastFocus=null;
 const overlay=$('overlay'),content=$('dialogContent'),shell=document.querySelector('.shell');
 function dialog(title,html){
  const wasOpen=!overlay.hidden;
  if(!wasOpen)lastFocus=document.activeElement;
  $('dialogTitle').textContent=title;
  $('close').setAttribute('aria-label',document.documentElement.lang==='ru'?'Закрыть':'Close');
  content.innerHTML=html;overlay.hidden=false;
  if(shell)shell.inert=true;
  overlay.querySelector('.dialog').scrollTop=0;
  $('close').focus();
  if(!wasOpen)onOpen();
 }
 function closeDialog(){
  if(overlay.hidden)return;
  overlay.hidden=true;
  if(shell)shell.inert=false;
  const opener=lastFocus?.isConnected?lastFocus:lastFocus?.id?document.getElementById(lastFocus.id):null;
  if(opener&&!opener.disabled&&opener.getClientRects().length)opener.focus();
  else if($('homeLogo')&&!$('homeLogo').disabled)$('homeLogo').focus();
  lastFocus=null;onClose();
 }
 $('close').onclick=closeDialog;
 overlay.onclick=e=>{if(e.target===overlay)closeDialog();};
 document.addEventListener('keydown',e=>{
  if(overlay.hidden)return;
  if(e.key==='Escape'){e.preventDefault();e.stopImmediatePropagation();closeDialog();return;}
  if(e.key!=='Tab')return;
  const nodes=[...overlay.querySelectorAll('button:not(:disabled),input:not(:disabled),select:not(:disabled),textarea:not(:disabled),a[href],[tabindex="0"]')].filter(x=>x.getClientRects().length);
  const first=nodes[0],last=nodes.at(-1);
  if(!first)return;
  if(e.shiftKey&&(document.activeElement===first||!overlay.contains(document.activeElement))){e.preventDefault();last.focus();}
  else if(!e.shiftKey&&(document.activeElement===last||!overlay.contains(document.activeElement))){e.preventDefault();first.focus();}
 });
 return {open:dialog,close:closeDialog};
}
