import {test,expect} from '@playwright/test';
async function openBass(page,strings=4){await page.goto('/bass.html?instrument=bass'+strings);await page.locator('#browseExercises').click();await page.locator('[data-catalog-group=rhythm]').click();await page.locator('[data-exercise=quarters]').click();}
async function pattern(page,id){await page.locator('#patternBtn').click();await page.locator('[data-pattern="'+id+'"]').click();}
test('bass shares Pulse navigation and setup composition',async({page})=>{
 await page.goto('/');await page.locator('#instrumentBass').click();
 await expect(page).toHaveURL(/bass\.html/);await expect(page.locator('#training')).toBeVisible();
 await page.locator('#libraryBtn').click();await expect(page.locator('#free')).toBeVisible();
 await expect(page.locator('[data-free-mode]')).toHaveCount(6);
 await page.locator('#trainingBtn').click();await page.locator('#browseExercises').click();await page.locator('[data-catalog-group=rhythm]').click();await page.locator('[data-exercise=quarters]').click();await pattern(page,'chromatic');
 await expect(page.locator('#patternText')).toHaveText('Хроматика 1–2–3–4');
 await expect(page.locator('#setupTab .cell b')).toHaveCount(16);
 await page.locator('#plus').click();await expect(page.locator('#bpm')).toHaveValue('61');
 await page.locator('#en').click();await expect(page.locator('#patternText')).toHaveText('Chromatic 1–2–3–4');
 await page.locator('#instrumentDrums').click();await expect(page.locator('#trainingBtn')).toBeVisible();
});
test('desktop setup keeps start visible without sidebar',async({page})=>{
 await page.setViewportSize({width:1440,height:900});await openBass(page,5);
 await expect(page.locator('#start')).toBeVisible();await expect(page.locator('[data-backing=groove]')).toBeInViewport();
 await expect(page.locator('.bass-layout,.bass-library,.bass-settings')).toHaveCount(0);
 await expect(page.locator('#setup .setup-parameters')).toBeVisible();
 await expect(page.locator('#setup .setup-parameter-strip')).toBeVisible();
 await page.screenshot({path:'test-results/bass-desktop-setup.png'});
});
test('mobile bass uses the same pattern dialog',async({page})=>{
 await page.setViewportSize({width:390,height:844});await openBass(page);await pattern(page,'gallop');
 await expect(page.locator('#setupTab .rest').filter({hasText:'—'})).toHaveCount(4);
 await expect(page.locator('#patternText')).toHaveText('Галоп');
 await expect(page.locator('#start')).toBeVisible();
});
test('live tempo, pause and history without microphone',async({page})=>{
 await openBass(page);await page.locator('#bpm').fill('240');await page.locator('#start').click();
 await expect(page.locator('#liveTab .active').first()).toBeVisible({timeout:10000});
 await expect(page.locator('#instrumentDrums')).toBeDisabled();await expect(page.locator('#instrumentBass')).toBeDisabled();await expect(page.locator('#bassStrings')).toBeDisabled();
 await page.locator('#livePlus').click();await expect(page.locator('#liveTempo')).toHaveText('241');
 await page.locator('#pause').click();await expect(page.locator('#pause')).toHaveAttribute('aria-pressed','true');
 await expect(page.locator('#livePlus')).toBeDisabled();await page.locator('#pause').click();
 await expect(page.locator('#pause')).toHaveAttribute('aria-pressed','false');
 await expect(page.locator('#liveTimer')).not.toHaveText('1:00',{timeout:10000});
 await page.locator('#stop').click();await expect(page.locator('#results')).toBeVisible();
 await page.locator('[data-rating="clean"]').click();await expect(page.locator('#recommendation')).toContainText('241 BPM');await page.locator('#retry').click();await expect(page.locator('#bpm')).toHaveValue('241');
 await page.reload();await page.locator('#progressBtn').click();await expect(page.locator('#historyRows')).toContainText('Чисто и уверенно');
});
test('five strings and instrument preference persist',async({page})=>{
 await openBass(page,5);await expect(page.locator('#setupTab .string')).toHaveText(['G','D','A','E','B']);
 await pattern(page,'five-chromatic');await expect(page.locator('#setupTab .cell b')).toHaveCount(32);
 await page.goto('/');await expect(page.locator('#bassStrings')).toHaveValue('bass5');
 await page.locator('#browseExercises').click();await page.locator('[data-catalog-group=rhythm]').click();await page.locator('[data-exercise=quarters]').click();
 await pattern(page,'low-b-gallop');await expect(page.locator('#setupTab .rest').filter({hasText:'—'})).toHaveCount(4);
 await page.locator('#bassStrings').selectOption('bass4');await page.locator('#browseExercises').click();await page.locator('[data-catalog-group=rhythm]').click();await page.locator('[data-exercise=quarters]').click();
 await expect(page.locator('#setupTab .string')).toHaveCount(4);await page.locator('#patternBtn').click();
 await expect(page.locator('[data-pattern=low-b-gallop]')).toHaveCount(0);
});
test('legacy history stays separate',async({page})=>{
 await openBass(page);await page.evaluate(()=>localStorage.setItem('pulse.bass.history.v1',JSON.stringify([{id:'old',exercise:'quarters',bpm:70,seconds:60,at:1,rating:'clean'},{id:'new',exercise:'quarters',strings:5,bpm:100,seconds:60,at:2,rating:'hard'}])));
 await page.reload();await page.locator('#progressBtn').click();await expect(page.locator('#historyRows')).not.toContainText('70 BPM');await page.locator('#historyAllTime').click();await expect(page.locator('#historyRows')).toContainText('70 BPM');await expect(page.locator('#historyRows')).not.toContainText('100 BPM');
 await page.locator('#bassStrings').selectOption('bass5');await page.locator('#progressBtn').click();await page.locator('#historyAllTime').click();await expect(page.locator('#historyRows')).toContainText('100 BPM');await expect(page.locator('#historyRows')).not.toContainText('70 BPM');
});
test('mode settings reuse shared modal',async({page})=>{
 await openBass(page);await page.locator('[data-exercise-mode=ghost]').click();await page.locator('#setupModeSettings').click();
 await expect(page.locator('#setting-audibleBars')).toBeVisible();await page.locator('#close').click();await page.locator('[data-exercise-mode=ladder]').click();await page.locator('#setupModeSettings').click();await expect(page.locator('#setting-ladderMax')).toBeVisible();
});
test('moving accents require subdivisions and change on the second bar',async({page})=>{
 await openBass(page);await pattern(page,'sixteenths');await page.locator('[data-exercise-mode=accent]').click();
 await expect(page.locator('#patternText')).toHaveText('Шестнадцатые');
 await expect(page.locator('#setupTab .accent-mark').filter({hasText:'>'})).toHaveCount(4);
 await page.locator('#patternBtn').click();await expect(page.locator('[data-pattern=quarters]')).toHaveCount(0);
 await expect(page.locator('[data-pattern=gallop]')).toHaveCount(0);await page.locator('#close').click();
 await page.locator('#bpm').fill('240');await page.locator('#start').click();
 await expect(page.locator('#barLabel')).toHaveText('Такт 1',{timeout:10000});
 await expect(page.locator('#liveTab .accent-mark[data-step="0"]')).toHaveText('>');
 await expect(page.locator('#barLabel')).toHaveText('Такт 2',{timeout:10000});
 await expect(page.locator('#liveTab .accent-mark[data-step="1"]')).toHaveText('>');
 await expect(page.locator('#liveTab .accent-mark[data-step="0"]')).toHaveText('');
 await page.locator('#stop').click();
});
test('note length uses distinct hold and rest slots',async({page})=>{
 await openBass(page);await pattern(page,'note-length');
 await expect(page.locator('#setupTab .rest').filter({hasText:'—'})).toHaveCount(8);
 await expect(page.locator('#setupTab .rest').filter({hasText:'×'})).toHaveCount(4);
});

test('bass performance prioritizes large notation and keeps live controls operable',async({page})=>{
 await page.setViewportSize({width:1440,height:900});
 await page.goto('/bass.html?instrument=bass5&lang=ru');
 await page.locator('[data-route=rhythm]').click();await page.locator('#beginPlan').click();
 await page.locator('#start').click();
 await expect(page.locator('#liveTab .active').first()).toBeVisible({timeout:15000});
 await expect(page.locator('.live-metrics #liveTempo')).toBeVisible();
 await expect(page.locator('.live-metrics #beatLights')).toBeVisible();
 await expect(page.locator('.live-metrics #liveTimer')).toBeVisible();
 const font=await page.locator('#liveTab .bass-tab').evaluate(el=>parseFloat(getComputedStyle(el).fontSize));
 expect(font).toBeGreaterThanOrEqual(22);
 await expect(page.locator('#liveMicStatus')).toContainText('самостоятельно');
 await page.locator('#stop').click();
});

test('instrument switch is explicit, aligned, responsive and remembers five strings',async({page})=>{
 await page.goto('/?instrument=drums&lang=ru');
 await expect(page.locator('#instrumentDrums')).toHaveAttribute('aria-pressed','true');
 await expect(page.locator('#instrumentBass')).toHaveAttribute('aria-pressed','false');
 await expect(page.locator('#bassStrings')).toBeHidden();
 await page.locator('#instrumentBass').click();await expect(page).toHaveURL(/instrument=bass4/);
 await page.locator('#bassStrings').selectOption('bass5');await expect(page).toHaveURL(/instrument=bass5/);
 await page.locator('#instrumentDrums').click();await expect(page).toHaveURL(/instrument=drums/);
 await page.locator('#instrumentBass').click();await expect(page).toHaveURL(/instrument=bass5/);
 await expect(page.locator('#instrumentBass')).toHaveAttribute('aria-pressed','true');
 await expect(page.locator('#bassStrings')).toHaveValue('bass5');
 for(const width of [320,390,768,1024,1440]){
  await page.setViewportSize({width,height:900});
  for(const lang of ['ru','en']){
   await page.locator('#'+lang).click();
   const a=await page.locator('#instrumentDrums').boundingBox(),b=await page.locator('#instrumentBass').boundingBox(),strings=await page.locator('#bassStrings').boundingBox();
   expect(Math.abs(a.y-b.y)).toBeLessThan(1);expect(Math.abs(a.height-b.height)).toBeLessThan(1);expect(Math.abs(a.width-b.width)).toBeLessThan(1);
   expect(a.x+a.width).toBeLessThanOrEqual(b.x+1);expect(b.x+b.width).toBeLessThanOrEqual(strings.x+1);
   expect(strings.x+strings.width).toBeLessThanOrEqual(width);
   const icons=await page.locator('.instrument-symbol').evaluateAll(nodes=>nodes.map(n=>{const r=n.getBoundingClientRect(),b=n.getBBox();return {w:r.width,h:r.height,x:b.x,y:b.y,right:b.x+b.width,bottom:b.y+b.height};}));
   expect(icons[0].w).toBe(icons[1].w);expect(icons[0].h).toBe(icons[1].h);
   for(const icon of icons){expect(icon.x).toBeGreaterThanOrEqual(0);expect(icon.y).toBeGreaterThanOrEqual(0);expect(icon.right).toBeLessThanOrEqual(36);expect(icon.bottom).toBeLessThanOrEqual(28);}
   expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width+1);
  }
 }
 await page.screenshot({path:'test-results/instrument-switch-desktop.png'});
});

test('exercise accompaniment toggle and sound dialog share one independent mixer state',async({page})=>{
 await page.goto('/bass.html?instrument=bass4&lang=ru');
 await page.locator('#browseExercises').click();await page.locator('[data-exercise]').first().click();
 const slider=page.locator('#setupDrumLevel'),groove=page.locator('[data-backing=groove]'),off=page.locator('[data-backing=off]');
 await groove.click();await slider.fill('0');
 await expect(groove).toHaveAttribute('aria-pressed','true');await expect(slider).toBeEnabled();
 await off.click();await expect(slider).toBeDisabled();await expect(slider).toHaveValue('0');
 await groove.click();await expect(slider).toHaveValue('0');await expect(slider).toBeEnabled();
 await page.locator('#soundBtn').click();await page.locator('#drumLevel').fill('38');
 await page.locator('#close').click();await expect(slider).toHaveValue('38');
 await expect(slider.locator('..').locator('output')).toHaveText('38%');
 await expect(groove).toHaveAttribute('aria-pressed','true');
});
