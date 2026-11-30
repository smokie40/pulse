import {test,expect} from '@playwright/test';
test('paired tasks use identical bass and kick attacks on both workspaces',async({page})=>{
 for(const [task,exercise,style,bars] of [['syncopated-lock','syncopation','lock',1],['half-time-pocket','half-time-pocket','half-time',2],['gallop-riff','gallop-riff','double-kick',1],...['rock','funk','thrash','death','prog'].map(s=>['section-'+s,'section-'+s,'groove',1])]){
  await page.setViewportSize({width:390,height:844});
  await page.goto('/bass.html?instrument=bass4&lang=ru');await page.locator('#browseExercises').click();await page.locator('[data-catalog-group='+ (['gallop-riff','section-thrash','section-death','section-prog'].includes(exercise)?'metal':'groove')+']').click();await page.locator('[data-exercise='+exercise+']').click();
  await expect(page.locator('[data-backing='+style+']')).toHaveAttribute('aria-pressed','true');
  const read=async(selector,sub)=>page.locator(selector).evaluateAll((xs,sub)=>xs.map(x=>Number(x.dataset.step)*4/sub).sort((a,b)=>a-b),sub);
  const bass=await read('#setupTab .cell:has(b)',4),kick=await read('#setupTab .kick-mark:has-text("●")',4);
  await page.goto('/?instrument=drums&lang=ru');await page.locator('#trainingBtn').click();await page.locator('#drumBrowseExercises').click();await page.locator('[data-ensemble='+task+']').click();
  await expect(page.locator('#staff .ensemble-bar')).toHaveCount(bars);
  await expect(page.locator('#setup .pattern-nav')).toBeHidden();
  await expect(page.locator('#setupMic')).toBeDisabled();
  const grid=async voice=>page.locator('#staff .ensemble-bar').evaluateAll((els,voice)=>els.flatMap((el,b)=>Array.from(el.querySelectorAll('[data-voice="'+voice+'"][data-hit=true]')).map(n=>b*16+Number(n.dataset.step))),voice);
  expect(await grid('bass')).toEqual(bass);expect(await grid('kick')).toEqual(kick);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true);
  await page.screenshot({path:'test-results/screen-audit/rc35-'+task+'.png',fullPage:true});
  await page.locator('#stageBack').click();await expect(page.locator('[data-ensemble='+task+']')).toBeVisible();
  await page.locator('[data-mode=steady]').click();await expect(page.locator('#staff .ensemble-grid')).toHaveCount(0);await expect(page.locator('#setup .pattern-nav')).toBeVisible();
 }
});
test('half-time audition plays bass and full kit; live practice plays bass only',async({page})=>{
 test.skip(!process.env.PULSE_SOUND_BANKS,'Requires real recordings');
 await page.goto('/?instrument=drums&lang=ru');await page.locator('#trainingBtn').click();await page.locator('#drumBrowseExercises').click();await page.locator('[data-ensemble=half-time-pocket]').click();
 await page.locator('#bpm').fill('180');await page.locator('#bpm').press('Tab');
 const bass=page.waitForResponse(r=>r.url().includes('/bass-pick/')&&r.ok()),kick=page.waitForResponse(r=>r.url().includes('/muldjord/kick-')&&r.ok());
 await page.locator('#previewDrum').click();await Promise.all([bass,kick]);await expect(page.locator('#previewDrum')).toHaveText('Остановить образец',{timeout:60000});await page.locator('#previewDrum').click();
 await expect(page.locator('#staff .ensemble-bar')).toHaveCount(2);
 const kit=[];page.on('request',r=>{if(r.url().includes('/muldjord/'))kit.push(r.url());});
 await page.locator('#start').click();await expect(page.locator('#playing')).toBeVisible({timeout:60000});await expect(page.locator('#liveStaff .ensemble-grid')).toBeVisible({timeout:15000});
 await expect(page.locator('#liveStaff .ensemble-bar')).toHaveCount(1);await page.waitForTimeout(1600);await page.locator('#stop').click();expect(kit).toEqual([]);
 await expect(page.locator('#resultExercise')).toContainText('Half-time');
});
