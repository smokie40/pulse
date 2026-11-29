import {test,expect} from '@playwright/test';
import {writeFileSync,mkdirSync} from 'node:fs';
const dir='test-results/screen-audit';
async function capture(page,name,selector,width){
 const visible=page.locator(selector);
 await expect(visible).toBeVisible();
 expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width+1);
 const duplicates=await page.evaluate(()=>{const ids=[...document.querySelectorAll('[id]')].map(e=>e.id);return ids.filter((id,i)=>ids.indexOf(id)!==i);});
 expect(duplicates).toEqual([]);
 await page.screenshot({path:dir+'/'+name+'-'+width+'.png',fullPage:true,animations:'disabled'});
 mkdirSync(dir,{recursive:true});
 const geometry=await page.evaluate(()=>({viewport:{width:innerWidth,height:innerHeight},documentWidth:document.documentElement.scrollWidth,controls:[...document.querySelectorAll('button,select,input,a[href]')].filter(e=>e.getClientRects().length&&!e.closest('[hidden]')).map(e=>{const r=e.getBoundingClientRect(),s=getComputedStyle(e);return {id:e.id||null,text:(e.getAttribute('aria-label')||e.textContent||'').trim().slice(0,100),x:r.x,y:r.y,width:r.width,height:r.height,disabled:!!e.disabled,overflow:e.scrollWidth>e.clientWidth+2,display:s.display};})}));
 writeFileSync(dir+'/'+name+'-'+width+'.json',JSON.stringify(geometry,null,2));
}
for(const [instrument,width,lang] of [...['bass4','bass5','drums'].flatMap(i=>[390,1440].map(w=>[i,w,'ru'])),['bass5',1440,'en'],['drums',390,'en'],['bass5',390,'en'],['drums',1440,'en']]){
 test('screen audit '+instrument+' '+width+' '+lang,async({page})=>{
  test.setTimeout(150000);
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.setViewportSize({width,height:900});
  await page.goto((instrument==='drums'?'/?instrument=drums':'/bass.html?instrument='+instrument)+'&lang='+lang);
  const shot=(name,selector)=>capture(page,instrument+'-'+lang+'-'+name,selector,width);
  await shot('training','#training');
  if(instrument==='drums'){
   await page.locator('#welcomeStart').click();await shot('plan','#dailyPlan');
   await page.locator('#beginPlan').click();await shot('guided-preparation','#setup');await page.locator('#stageBack').click();
   await page.locator('#trainingBtn').click();await page.locator('#drumBrowseExercises').click();await shot('library','#library');
   await page.locator('[data-mode=steady]').click();await shot('exercise','#setup');
   await page.locator('#libraryBtn').click();await shot('free','#setup');await page.locator('#stickingGuide').click();await shot('free-sticking','#setup');
   await page.locator('#soundBtn').click();await shot('sound','#overlay');await page.locator('#close').click();
   await page.locator('#settingsBtn').click();await shot('settings','#overlay');await page.locator('#close').click();
   await page.locator('#bpm').fill('240');await page.locator('#bpm').press('Tab');await page.locator('#start').click();await expect(page.locator('#playing')).toBeVisible({timeout:60000});
   await page.waitForTimeout(3000);await shot('live','#playing');await page.locator('#stop').click();await shot('results','#results');
   await page.locator('#progressBtn').click();await shot('progress','#progress');
   await page.locator('#labBtn').click();await shot('calibration','#lab');
  }else{
   await page.locator('[data-route=metal]').click();await shot('plan','#dailyPlan');
   await page.locator('#planPattern').click();await shot('focus-picker','#overlay');await page.locator('#close').click();
   await page.locator('#beginPlan').click();await shot('guided-preparation','#setup');await page.locator('#stageBack').click();
   await page.locator('#trainingBtn').click();await page.locator('#browseExercises').click();await page.locator('[data-catalog-group=metal]').click();await shot('catalog','#library');
   await page.locator('[data-exercise=gallop]').click();await shot('exercise','#setup');
   await page.locator('#soundBtn').click();await shot('sound','#overlay');await page.locator('#close').click();
   await page.locator('#patternBtn').click();await shot('exercise-picker','#overlay');await page.locator('#close').click();
   await page.locator('#bpm').fill('240');await page.locator('#bpm').press('Tab');await page.locator('#start').click();
   await expect(page.locator('#liveTab .active').first()).toBeVisible({timeout:10000});await page.waitForTimeout(2000);await shot('exercise-live','#playing');
   await page.locator('#stop').click();await expect(page.locator('#results')).toBeVisible();await page.locator('[data-rating=clean]').click();await shot('exercise-results','#results');
   await page.locator('#libraryBtn').click();await shot('free','#free');await page.locator('[data-free-backing=double-kick]').click();await shot('free-backing','#free');
   await page.locator('#settingsBtn').click();await shot('free-settings','#overlay');await page.locator('#close').click();
   await page.locator('[data-free-param=countIn]').click();await page.locator('[data-free-value="0"]').click();await page.locator('#freeStart').click();await expect(page.locator('#liveTab .pulse-dot.active')).toBeVisible();await page.waitForTimeout(2000);await shot('free-live-with-drums','#playing');
   await page.locator('#stop').click();await shot('free-results','#results');
   await page.locator('#back').click();await page.locator('#freePattern').click();await page.locator('[data-free-group=metal]').click();await shot('free-pattern-picker','#overlay');
   await page.locator('[data-free-exercise=gallop]').click();await shot('free-pattern','#free');
   await page.locator('[data-free-backing=double-kick]').click();await shot('free-ensemble','#free');
   await page.locator('#freeStart').click();await expect(page.locator('#liveTab .cell.active').first()).toBeVisible({timeout:60000});await shot('free-pattern-live','#playing');
   await page.waitForTimeout(1500);await page.locator('#stop').click();await shot('free-pattern-results','#results');
   await page.locator('#progressBtn').click();await shot('progress','#progress');
  }
  expect(errors).toEqual([]);
 });
}
