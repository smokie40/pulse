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
// The icon describes the action: sun opens the light theme, moon opens dark.
export function renderThemeToggle(button,lang){
 const light=readTheme()==='light',ru=lang==='ru';
 const label=light?(ru?'Тёмная тема':'Dark theme'):(ru?'Светлая тема':'Light theme');
 button.title=label;button.setAttribute('aria-label',label);
 // The accessible name describes the action, so do not also expose it as a pressed-state toggle.
 button.onclick=()=>{setTheme(light?'dark':'light');renderThemeToggle(button,lang);};
}
