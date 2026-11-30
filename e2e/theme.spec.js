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
  await page.locator('#settingsBtn').click();await expect(page.locator('[data-theme-choice=dark]')).toHaveAttribute('aria-pressed','true');
  await page.locator('[data-theme-choice=light]').click();await expect(root).toHaveAttribute('data-theme','light');
  await expect(page.locator('[data-theme-choice=light]')).toHaveAttribute('aria-pressed','true');
  expect(await color()).toBe('rgb(250, 249, 246)');await shot('settings');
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
  await page.locator('#settingsBtn').click();await page.locator('[data-theme-choice=dark]').click();await expect(root).toHaveAttribute('data-theme','dark');
  expect(await color()).toBe('rgb(17, 18, 20)');await page.locator('#close').click();await page.reload();expect(await color()).toBe('rgb(17, 18, 20)');
  expect(errors).toEqual([]);
 });
}
