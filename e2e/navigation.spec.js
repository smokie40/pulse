import {test,expect} from '@playwright/test';

test('feature controllers navigate without uncaught page errors',async({page})=>{const errors=[];page.on('pageerror',error=>errors.push(error.message));await page.goto('./');await page.locator('#homeMic').click();await expect(page.locator('#lab')).toBeVisible();await expect(page.locator('#guideHead')).toBeVisible();await page.locator('#guideSkip').click();await expect(page.locator('#training')).toBeVisible();await page.locator('#progressBtn').click();await expect(page.locator('#progress')).toBeVisible();await page.locator('#libraryBtn').click();await page.locator('[data-free-mode="steady"]').click();await expect(page.locator('#setup')).toBeVisible();expect(errors).toEqual([])});

test('old classic URL opens the maintained studio and retains saved settings',async({page})=>{
 await page.addInitScript(()=>{if(!sessionStorage.getItem('legacy-seeded')){localStorage.setItem('pulse-settings',JSON.stringify({bpm:137,mode:'steady'}));sessionStorage.setItem('legacy-seeded','1');}});
 await page.goto('./legacy.html');
 await expect(page).toHaveURL(/\/$/);
 await expect(page.locator('#training')).toBeVisible();
 await page.locator('#libraryBtn').click();
 await page.locator('[data-free-mode="steady"]').click();
 await expect(page.locator('#bpm')).toHaveValue('137');
});

test('logo and explicit catalog back return home without switching instruments',async({page})=>{
 for(const instrument of ['drums','bass5']){
  await page.goto(instrument==='drums'?'/index.html?instrument=drums&lang=ru':'/bass.html?instrument=bass5&lang=ru');
  await page.locator('#progressBtn').click();await page.locator('#homeLogo').click();await expect(page.locator('#welcomeTempo')).toBeVisible();
  await page.locator(instrument==='drums'?'#drumBrowseExercises':'#browseExercises').click();await expect(page.locator('#catalogBack')).toBeVisible();await page.locator('#catalogBack').click();await expect(page.locator('#welcomeTempo')).toBeVisible();
  await page.locator(instrument==='drums'?'[data-skill=speed]':'[data-route=hands]').click();await expect(page.locator('#dailyPlan')).toBeVisible();
  await page.locator('#beginPlan').click();await expect(page.locator('#setup')).toBeVisible();await page.locator('#stageBack').click();await expect(page.locator('#dailyPlan')).toBeVisible();await page.locator('#planBack').click();await expect(page.locator('#welcomeTempo')).toBeVisible();
  await page.locator('#libraryBtn').click();await page.locator('#homeLogo').click();await expect(page.locator('#welcomeTempo')).toBeVisible();
  await expect(page.locator('#instrumentSelect')).toHaveAttribute('data-instrument',instrument);
 }
 await page.goto('/index.html?instrument=drums&lang=ru');await page.locator('#labBtn').click();await expect(page.locator('#labBack')).toBeVisible();await page.locator('#labBack').click();await expect(page.locator('#welcomeTempo')).toBeVisible();
});

test('calibration returns to its originating workspace',async({page})=>{
 await page.goto('/index.html?instrument=drums&lang=ru');
 await page.locator('#progressBtn').click();
 await page.locator('#labBtn').click();await expect(page.locator('#lab')).toBeVisible();
 await page.locator('#labBack').click();await expect(page.locator('#progress')).toBeVisible();
 await page.locator('#libraryBtn').click();
 await page.locator('#bpm').fill('137');await page.locator('#bpm').press('Tab');
 await page.locator('#labBtn').click();await page.locator('#labBack').click();
 await expect(page.locator('#setup')).toBeVisible();await expect(page.locator('#bpm')).toHaveValue('137');
});

test('free-practice preferences and accompaniment volume survive instrument switches',async({page})=>{
 await page.goto('/bass.html?instrument=bass5&lang=ru');await page.locator('#libraryBtn').click();
 await page.locator('#freeBpm').fill('137');await page.locator('#freeBpm').press('Tab');
 await page.locator('[data-free-backing=double-kick]').click();
 await page.locator('#freeBackingOff').click();
 await expect(page.locator('#freeBackingOff')).toHaveAttribute('aria-pressed','false');
 await expect(page.locator('#freeDrumLevel')).toBeDisabled();
 await page.locator('#instrumentDrums').click();await expect(page.locator('#instrumentSelect')).toHaveAttribute('data-instrument','drums');
 await page.locator('#instrumentBass').click();await expect(page.locator('#instrumentSelect')).toHaveAttribute('data-instrument','bass5');
 await page.locator('#libraryBtn').click();
 await expect(page.locator('#freeBpm')).toHaveValue('137');
 await expect(page.locator('#freeBackingOff')).toHaveAttribute('aria-pressed','false');
 await expect(page.locator('#freePreview')).toBeDisabled();
 await page.locator('#freeBackingOff').click();
 await expect(page.locator('[data-free-backing=double-kick]')).toHaveAttribute('aria-pressed','true');
 await expect(page.locator('#freeDrumLevel')).toHaveValue('65');
 await page.locator('#bassStrings').selectOption('bass4');await expect(page.locator('#instrumentSelect')).toHaveAttribute('data-instrument','bass4');
 await page.locator('#libraryBtn').click();await expect(page.locator('#freeBpm')).toHaveValue('80');
});

test('browser Back and Forward restore workspaces without losing practice settings',async({page})=>{
 for(const instrument of ['drums','bass5']){
  await page.goto(instrument==='drums'?'/?instrument=drums&lang=ru':'/bass.html?instrument=bass5&lang=ru');
  await page.locator('#libraryBtn').click();
  const free=page.locator(instrument==='drums'?'#setup':'#free'),bpm=page.locator(instrument==='drums'?'#bpm':'#freeBpm');
  await bpm.fill('143');await bpm.press('Tab');
  await page.locator('#progressBtn').click();await expect(page.locator('#progress')).toBeVisible();
  await page.goBack();await expect(free).toBeVisible();await expect(bpm).toHaveValue('143');
  await page.goForward();await expect(page.locator('#progress')).toBeVisible();
  await page.goBack();await expect(free).toBeVisible();
  await page.goBack();await expect(page.locator('#welcomeTempo')).toBeVisible();
 }
});
test('browser Back closes a dialog, restores focus, and does not leave the workspace',async({page})=>{
 for(const instrument of ['drums','bass5']){
  await page.goto(instrument==='drums'?'/?instrument=drums&lang=ru':'/bass.html?instrument=bass5&lang=ru');
  await page.locator('#libraryBtn').click();await page.locator('#soundBtn').click();
  await expect(page.locator('#overlay')).toBeVisible();
  await page.goBack();await expect(page.locator('#overlay')).toBeHidden();
  await expect(page.locator('#soundBtn')).toBeFocused();
  await expect(page.locator(instrument==='drums'?'#setup':'#free')).toBeVisible();
  await page.locator('#soundBtn').click();await page.keyboard.press('Escape');
  await expect(page.locator('#overlay')).toBeHidden();await expect(page.locator('#soundBtn')).toBeFocused();
 }
});
test('browser Back during playing requires confirmation and never restarts a session',async({page})=>{
 for(const instrument of ['drums','bass5']){
  await page.goto(instrument==='drums'?'/?instrument=drums&lang=ru':'/bass.html?instrument=bass5&lang=ru');
  await page.locator('#libraryBtn').click();
  if(instrument==='drums'){await page.locator('#durationBtn').click();await page.locator('[data-min="0"]').click();await page.locator('#setupCount').click();await page.locator('[data-count-in="0"]').click();}else{await page.locator('[data-free-param=seconds]').click();await page.locator('[data-free-value="0"]').click();await page.locator('[data-free-param=countIn]').click();await page.locator('[data-free-value="0"]').click();}
  await page.locator(instrument==='drums'?'#start':'#freeStart').click();
  await expect(page.locator('#playing')).toBeVisible();
  await expect(page.locator(instrument==='drums'?'#liveStaff .note-current':'#liveTab .pulse-dot.active')).toBeVisible();
  await page.goBack();await expect(page.locator('#historyStay')).toBeVisible();
  await page.locator('#historyStay').click();await expect(page.locator('#playing')).toBeVisible();
  await expect(page.locator('#overlay')).toBeHidden();await expect(page.locator(instrument==='drums'?'#timerLabel':'#timerCaption')).not.toContainText('Осталось');await expect.poll(async()=>{const v=await page.locator(instrument==='drums'?'#remaining':'#liveTimer').textContent();return v.split(':').reduce((n,x)=>n*60+Number(x),0);},{message:instrument+' elapsed playing time'}).toBeGreaterThanOrEqual(2);
  await page.goBack();await expect(page.locator('#historyFinish')).toBeVisible();
  await page.locator('#historyFinish').click();await expect(page.locator('#playing')).toBeHidden();
  await expect(page.locator('#results')).toBeVisible();
  await page.goBack();await expect(page.locator('#playing')).toBeHidden();
  await expect(page.locator(instrument==='drums'?'#setup':'#free')).toBeVisible();
 }
});
