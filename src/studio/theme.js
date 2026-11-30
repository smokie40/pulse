// Theme is a global visual preference, not part of any instrument or session.
export const themeKey='repett.theme.v1';
export function readTheme(root=document.documentElement){return root.dataset.theme==='light'?'light':'dark';}
export function setTheme(value,{doc=document,storage}={}){
 const theme=value==='light'?'light':'dark';
 doc.documentElement.dataset.theme=theme;
 const meta=doc.querySelector('meta[name="theme-color"]');
 if(meta)meta.content=theme==='light'?'#faf9f6':'#111214';
 try{(storage??localStorage).setItem(themeKey,theme);}catch{}
 return theme;
}
const icons={light:'<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M4.9 4.9l1.4 1.4m11.4 11.4 1.4 1.4M19.1 4.9l-1.4 1.4M6.3 17.7l-1.4 1.4"/></svg>',dark:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20.8 14.8A9 9 0 0 1 9.2 3.2a9 9 0 1 0 11.6 11.6Z"/></svg>'};
export function appendThemeSettings(root,lang){
 const ru=lang==='ru',group=document.createElement('fieldset');
 group.className='theme-settings';
 group.innerHTML='<legend>'+(ru?'Оформление':'Appearance')+'</legend><div class="theme-options">'+['dark','light'].map(theme=>'<button type="button" data-theme-choice="'+theme+'" aria-pressed="'+(readTheme()===theme)+'">'+icons[theme]+'<span>'+(theme==='dark'?(ru?'Тёмное':'Dark'):(ru?'Светлое':'Light'))+'</span></button>').join('')+'</div>';
 root.prepend(group);
 for(const button of group.querySelectorAll('button'))button.onclick=()=>{
  const chosen=setTheme(button.dataset.themeChoice);
  for(const option of group.querySelectorAll('button'))option.setAttribute('aria-pressed',String(option.dataset.themeChoice===chosen));
 };
}
