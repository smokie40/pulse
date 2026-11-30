import {test,expect} from '@playwright/test';
import {mkdirSync} from 'node:fs';
const dir='test-results/screen-audit';
for(const instrument of ['drums','bass4','bass5'])for(const lang of ['ru','en'])for(const width of [390,1440]){
 test('light theme '+instrument+' '+lang+' '+width,async({page})=>{
  test.setTimeout(90000);const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.setViewportSize({width,height:900});await page.goto((instrument==='drums'?'/?instrument=drums':'/bass.html?instrument='+instrument)+'&lang='+lang);
  const root=page.locator('html'),prefix=dir+'/light-'+instrument+'-'+lang+'-'+width;
  mkdirSync(dir,{recursive:true});
  const shot=async name=>{await page.screenshot({path:prefix+'-'+name+'.png',fullPage:true,animations:'disabled'});expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width+1);};
  const color=async()=>page.evaluate(()=>getComputedStyle(document.body).backgroundColor);
  expect(await color()).toBe('rgb(17, 18, 20)');
  const toggle=page.locator('#themeToggle');
  await expect(toggle).toBeVisible();await expect(toggle).toHaveAccessibleName(lang==='ru'?'Светлая тема':'Light theme');
  await expect(toggle.locator('.theme-sun')).toBeVisible();await expect(toggle.locator('.theme-moon')).toBeHidden();
  await toggle.click();await expect(root).toHaveAttribute('data-theme','light');
  await expect(toggle.locator('.theme-moon')).toBeVisible();await expect(toggle.locator('.theme-sun')).toBeHidden();
  await expect(toggle).toHaveAccessibleName(lang==='ru'?'Тёмная тема':'Dark theme');
  await expect(page.locator('#overlay')).toBeHidden();expect(await color()).toBe('rgb(250, 249, 246)');
  await page.locator('#settingsBtn').click();await expect(page.locator('[data-theme-choice]')).toHaveCount(0);await shot('settings');
  await page.locator('#close').click();await shot('training');
  if(instrument==='drums'){
   await page.locator('#welcomeStart').click();await shot('plan');await page.locator('#beginPlan').click();await shot('guided');
   await page.locator('#stageBack').click();await page.locator('#trainingBtn').click();await page.locator('#drumBrowseExercises').click();await shot('catalog');
  }else{
   await page.locator('[data-route=metal]').click();await shot('plan');await page.locator('#beginPlan').click();await shot('guided');
  }
  await page.locator('#libraryBtn').click();await shot('free');
  const tempo=page.locator(instrument==='drums'?'#bpm':'#freeBpm');await tempo.fill('240');await tempo.press('Tab');
  await page.locator('#soundBtn').click();await shot('sound');await page.locator('#close').click();
  await page.locator(instrument==='drums'?'#start':'#freeStart').click();await expect(page.locator('#playing')).toBeVisible({timeout:60000});
  await page.waitForTimeout(3000);await shot('playing');await page.locator('#stop').click();await expect(page.locator('#results')).toBeVisible();await shot('results');
  await page.locator('#progressBtn').click();await shot('progress');
  if(instrument==='drums'){await page.locator('#labBtn').click();await shot('calibration');}
  await page.reload();await expect(root).toHaveAttribute('data-theme','light');expect(await color()).toBe('rgb(250, 249, 246)');
  await page.locator(instrument==='drums'?'#instrumentBass':'#instrumentDrums').click();await expect(root).toHaveAttribute('data-theme','light');
  await toggle.focus();await page.keyboard.press('Space');await expect(root).toHaveAttribute('data-theme','dark');
  await expect(toggle).toBeFocused();expect(await color()).toBe('rgb(17, 18, 20)');await page.reload();expect(await color()).toBe('rgb(17, 18, 20)');
  expect(errors).toEqual([]);
 });
}

for(const instrument of ['drums','bass4','bass5'])for(const lang of ['ru','en']){
 test('header theme action geometry '+instrument+' '+lang,async({page})=>{
  await page.goto((instrument==='drums'?'/?instrument=drums':'/bass.html?instrument='+instrument)+'&lang='+lang);
  const toggle=page.locator('#themeToggle');
  for(const width of [320,360,390,768,1024,1280,1440,1920]){
   await page.setViewportSize({width,height:844});
   await expect(toggle).toBeInViewport({ratio:1});
   const geometry=await page.evaluate(()=>{
    const r=document.querySelector('#themeToggle').getBoundingClientRect(),svg=document.querySelector('#themeToggle svg:not([style])');
    const others=[...document.querySelectorAll('.top button,.top select')].filter(e=>e.id!=='themeToggle'&&e.getClientRects().length&&!e.closest('[hidden]')).map(e=>e.getBoundingClientRect());
    return {w:r.width,h:r.height,overflow:document.documentElement.scrollWidth>innerWidth+1,overlap:others.some(o=>Math.min(r.right,o.right)-Math.max(r.left,o.left)>1&&Math.min(r.bottom,o.bottom)-Math.max(r.top,o.top)>1)};
   });
   expect(geometry.overflow).toBe(false);expect(geometry.overlap).toBe(false);
   if(width<=800){expect(geometry.w).toBeGreaterThanOrEqual(44);expect(geometry.h).toBeGreaterThanOrEqual(44);}
   if([320,390,1440].includes(width))await page.screenshot({path:dir+'/theme-header-'+instrument+'-'+lang+'-'+width+'-dark.png',animations:'disabled'});
   await toggle.click();await expect(page.locator('html')).toHaveAttribute('data-theme','light');
   if([320,390,1440].includes(width))await page.screenshot({path:dir+'/theme-header-'+instrument+'-'+lang+'-'+width+'-light.png',animations:'disabled'});
   await toggle.click();await expect(page.locator('html')).toHaveAttribute('data-theme','dark');
  }
  await page.locator(lang==='ru'?'#en':'#ru').click();await expect(toggle).toHaveAccessibleName(lang==='ru'?'Light theme':'Светлая тема');
 });
}
