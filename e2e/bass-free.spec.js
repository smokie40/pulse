import {test,expect} from '@playwright/test';
test('free practice opens directly without a prescribed exercise or skill assessment',async({page})=>{
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto('/bass.html?instrument=bass5&lang=ru');
 await page.locator('#libraryBtn').click();
 await expect(page.locator('#free')).toBeVisible();
 await expect(page.locator('#setup')).toBeHidden();
 await expect(page.locator('#freeStart')).toHaveText('Начать играть');
 await expect(page.locator('#free [data-exercise]')).toHaveCount(0);
 await page.locator('#freeBpm').fill('180');await page.locator('#freeBpm').press('Tab');
 await page.locator('[data-free-param=beats]').click();await page.locator('[data-free-value="3"]').click();
 await page.locator('[data-free-param=sub]').click();await page.locator('[data-free-value="2"]').click();
 await page.locator('[data-free-param=countIn]').click();await page.locator('[data-free-value="0"]').click();
 await page.locator('#freeStart').click();
 await expect(page.locator('#playing')).toBeVisible();
 await expect(page.locator('#liveSig')).toHaveText('3/4');await expect(page.locator('#liveTitle')).toHaveText('Свободная практика');await expect(page.locator('#liveNoteValue')).toHaveText('Деление доли: Восьмые');await expect(page.locator('#beatLights')).toBeHidden();
 await expect(page.locator('#liveTab .free-live-grid .pulse-dot')).toHaveCount(6);
 await expect(page.locator('#liveTab .bass-tab')).toHaveCount(0);
 await expect.poll(async()=>Number((await page.locator('#liveTimer').textContent()).split(':')[1])).toBeGreaterThanOrEqual(2);
 await page.locator('#stop').click();await expect(page.locator('#results')).toBeVisible();
 await expect(page.locator('#resultAnalysis')).toBeHidden();await expect(page.locator('#resultSummary')).toContainText('Деление доли: Восьмые');
 const record=await page.evaluate(()=>JSON.parse(localStorage.getItem('pulse.bass.history.v1'))[0]);
 expect(record.kind).toBe('free');expect(record.exercise).toBeNull();expect(record.rating).toBeNull();expect(record.beats).toBe(3);
 await page.locator('#back').click();await expect(page.locator('#free')).toBeVisible();
 await page.locator('#trainingBtn').click();await page.locator('#browseExercises').click();await page.locator('[data-catalog-group=metal]').click();await page.locator('[data-exercise=low-b-gallop]').click();
 await expect(page.locator('#trainingBtn')).toHaveAttribute('aria-current','page');
 await expect(page.locator('#setupTab .cell b')).toHaveCount(12);
 await page.locator('[data-exercise-mode=ghost]').click();
 await expect(page.locator('#patternText')).toHaveText('Галоп на B');
 await page.locator('#libraryBtn').click();await expect(page.locator('#freeBpm')).toHaveValue('180');
 expect(errors).toEqual([]);
});
test('free bass can play with drums and no target recording or click',async({page})=>{
 test.skip(!process.env.PULSE_SOUND_BANKS,'Requires real recordings');
 await page.goto('/bass.html?instrument=bass4&lang=ru');await page.locator('#libraryBtn').click();
 await page.locator('[data-free-backing=double-kick]').click();
 await page.locator('#freeClickLevel').evaluate(el=>{el.value='0';el.dispatchEvent(new Event('input',{bubbles:true}));});
 await page.locator('[data-free-param=countIn]').click();await page.locator('[data-free-value="0"]').click();
 const files=[];page.on('response',r=>{if(r.url().includes('/soundbanks/prototype/')&&r.ok())files.push(r.url());});
 await page.locator('#freeStart').click();
 await expect(page.locator('#liveTab .pulse-dot.active')).toBeVisible({timeout:60000});await expect(page.locator('#liveTab .drum-mark.active')).toHaveCount(3);
 expect(files.some(u=>u.includes('/muldjord/'))).toBe(true);
 expect(files.some(u=>u.includes('/bass-pick/')||u.includes('/bass-finger/'))).toBe(false);
 await expect(page.locator('#liveBackingMix')).toBeVisible();await expect(page.locator('#liveVolume')).toHaveValue('0');await page.locator('#liveBackingVolume').evaluate(el=>{el.value='32';el.dispatchEvent(new Event('input',{bubbles:true}));});await expect(page.locator('#liveBackingValue')).toHaveText('32%');await expect(page.locator('#liveVolumeValue')).toHaveText('0%');
 await page.locator('#stop').click();
});
test('free setup and score catalog fit at phone and desktop widths',async({page})=>{
 for(const width of [390,1440]){
  await page.setViewportSize({width,height:900});await page.goto('/bass.html?instrument=bass4&lang=ru');await page.locator('#libraryBtn').click();
  await expect(page.locator('[data-free-backing=groove]')).toBeVisible();
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width+1);
  await page.screenshot({path:'test-results/free-bass-'+width+'.png',fullPage:true});
  await page.locator('#trainingBtn').click();await page.locator('#browseExercises').click();await page.locator('[data-catalog-group=hands]').click();
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width+1);
  await page.screenshot({path:'test-results/catalog-bass-'+width+'.png',fullPage:true});
 }
});

test('preview plays the selected drum recording without starting or saving a session',async({page})=>{
 test.skip(!process.env.PULSE_SOUND_BANKS,'Requires real recordings');
 await page.goto('/bass.html?instrument=bass5&lang=ru');await page.locator('#libraryBtn').click();
 await expect(page.locator('#freePreview')).toBeDisabled();
 await page.locator('[data-free-backing=groove]').click();await expect(page.locator('#freePreview')).toBeEnabled();
 const files=[];page.on('response',r=>{if(r.ok()&&r.url().includes('/muldjord/'))files.push(r.url());});
 await page.locator('#freePreview').click();await expect(page.locator('#freePreview')).toContainText('Остановить',{timeout:60000});
 expect(files.length).toBeGreaterThan(0);await expect(page.locator('#free')).toBeVisible();await expect(page.locator('#playing')).toBeHidden();
 await page.locator('[data-free-backing=double-kick]').click();await expect(page.locator('#freePreview')).toHaveAttribute('aria-pressed','false');
 await page.locator('#freePreview').click();await page.locator('#trainingBtn').click();await expect(page.locator('#training')).toBeVisible();
 expect(await page.evaluate(()=>localStorage.getItem('pulse.bass.history.v1'))).toBeNull();
});
test('consistent parameter dialogs, readable mode grid and visible start',async({page})=>{
 await page.setViewportSize({width:1440,height:900});await page.goto('/bass.html?instrument=bass5&lang=ru');await page.locator('#libraryBtn').click();
 await expect(page.locator('#freeParams select')).toHaveCount(0);await page.locator('[data-free-param=beats]').click();await expect(page.locator('#overlay')).toBeVisible();await page.locator('[data-free-value="7"]').click();await expect(page.locator('[data-free-param=beats]')).toContainText('7/8');
 await expect(page.locator('#freeStart')).toBeInViewport();
 await page.locator('#trainingBtn').click();await page.locator('[data-route=groove]').click();await page.locator('#planPattern').click();
 const selected=page.locator('.catalog-picker.selected');await expect(selected).toHaveCount(1);const svg=selected.locator('svg');await expect(svg).toHaveCSS('color','rgb(241, 240, 237)');expect((await svg.boundingBox()).width).toBeGreaterThan(300);
});

test('ready bass pattern remains a free, ungraded session with three independent sounds',async({page})=>{
 test.skip(!process.env.PULSE_SOUND_BANKS,'Requires real recordings');test.setTimeout(90000);
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto('/bass.html?instrument=bass5&lang=ru');await page.locator('#libraryBtn').click();
 await page.locator('#freePattern').click();await page.locator('[data-free-group=metal]').click();await page.locator('[data-free-exercise=low-b-gallop]').click();
 await expect(page.locator('#freePatternName')).toHaveText('Галоп на B');await expect(page.locator('#freePatternScore .cell b')).toHaveCount(12);
 await expect(page.locator('[data-free-param=beats]')).toBeDisabled();await expect(page.locator('[data-free-param=sub]')).toBeDisabled();
 await expect(page.locator('[data-free-mode=burst]')).toHaveCount(0);await expect(page.locator('#freeReferenceLevel')).toHaveValue('70');
 await page.locator('[data-free-backing=double-kick]').click();await page.locator('[data-free-param=countIn]').click();await page.locator('[data-free-value="0"]').click();
 await page.locator('#freeBpm').fill('160');await page.locator('#freeBpm').press('Tab');
 const files=[];page.on('response',r=>{if(r.ok()&&r.url().includes('/soundbanks/prototype/'))files.push(r.url());});
 await page.locator('#freeStart').click();await expect(page.locator('#liveTab .cell.active')).toHaveCount(5,{timeout:60000});
 await expect(page.locator('#liveTab .cell b')).toHaveCount(12);await expect(page.locator('#liveTab .free-live-grid')).toHaveCount(0);
 await expect(page.locator('#liveModeLabel')).toContainText('Галоп на B');await expect(page.locator('#libraryBtn')).toHaveAttribute('aria-current','page');
 expect(files.some(u=>u.includes('/muldjord/'))).toBe(true);expect(files.some(u=>u.includes('/bass-pick/'))).toBe(true);
 for(const [id,v] of [['liveVolume','0'],['liveBackingVolume','25'],['liveReferenceVolume','0']])await page.locator('#'+id).evaluate((el,v)=>{el.value=v;el.dispatchEvent(new Event('input',{bubbles:true}));},v);
 await expect(page.locator('#liveVolumeValue')).toHaveText('0%');await expect(page.locator('#liveBackingValue')).toHaveText('25%');await expect(page.locator('#liveReferenceValue')).toHaveText('0%');
 await page.locator('#liveReferenceVolume').evaluate(el=>{el.value='70';el.dispatchEvent(new Event('input',{bubbles:true}));});await expect(page.locator('#liveReferenceValue')).toHaveText('70%');
 await expect.poll(async()=>Number((await page.locator('#liveTimer').textContent()).split(':')[1])).toBeGreaterThanOrEqual(3);
 await page.locator('#stop').click();await expect(page.locator('#resultSummary')).toContainText('Галоп на B');await expect(page.locator('#resultAnalysis')).toBeHidden();
 const row=await page.evaluate(()=>JSON.parse(localStorage.getItem('pulse.bass.history.v1'))[0]);expect(row.kind).toBe('free');expect(row.exercise).toBe('low-b-gallop');expect(row.rating).toBeNull();
 await page.locator('#back').click();await expect(page.locator('#freePatternName')).toHaveText('Галоп на B');await page.locator('#freeOwn').click();await expect(page.locator('#freePatternDetail')).toBeHidden();await expect(page.locator('[data-free-param=beats]')).toBeEnabled();await expect(page.locator('#freeReferenceLevel')).toHaveCount(0);expect(errors).toEqual([]);
});

test('selected phrase keeps Listen and Start together in the visible desktop workspace',async({page})=>{
 await page.setViewportSize({width:1440,height:900});
 await page.goto('/bass.html?instrument=bass5&lang=ru');await page.locator('#libraryBtn').click();
 await page.locator('#freePattern').click();await page.locator('[data-free-group=hands]').click();await page.locator('[data-free-exercise=reverse]').click();
 await expect(page.locator('#freePatternName')).toContainText('Хроматика');await expect(page.locator('#freePattern')).toContainText('Готовый рисунок');
 await expect(page.locator('#freePatternChange')).toBeHidden();
 await expect(page.locator('#freeMix .mix-channel')).toHaveCount(3);
 await expect(page.locator('#freeStart')).toBeInViewport();await expect(page.locator('#freePreview')).toBeInViewport();
});

 test('free practice cards and mixer stay readable and use all available channels',async({page})=>{
  await page.setViewportSize({width:1280,height:900});
  await page.goto('/bass.html?instrument=bass4&lang=ru');
  await page.locator('#libraryBtn').click();
  await expect(page.locator('#freeModes .free-choice-description')).toHaveCount(6);
  await expect(page.locator('[data-free-backing=off] svg')).toHaveCount(0);
  await expect(page.locator('#freeMix .free-mix-channel').first().locator('#freeSubClick')).toBeVisible();
  await expect(page.locator('#freeMix .free-mix-channel')).toHaveCount(2);
  const cols=await page.locator('#freeMix .mix-channels').evaluate(el=>getComputedStyle(el).gridTemplateColumns.split(' ').length);
  expect(cols).toBe(2);
  const click=page.locator('#freeSubClick'),before=await click.getAttribute('aria-pressed');
  await click.click();await expect(click).toHaveAttribute('aria-pressed',String(before!=='true'));
  await page.setViewportSize({width:390,height:844});
  expect(await page.locator('#freeMix .mix-channels').evaluate(el=>getComputedStyle(el).gridTemplateColumns.split(' ').length)).toBe(1);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true);
 });

test('free accompaniment has a dedicated off control and nonoverlapping actions',async({page})=>{
 await page.goto('/bass.html?instrument=bass4&lang=ru');
 await page.locator('#libraryBtn').click();
 await expect(page.locator('#freeBackingTitle')).toHaveText('Барабанное сопровождение');
 await expect(page.locator('#freeBackingOff')).toHaveAttribute('aria-pressed','false');
 await expect(page.locator('#freeBacking [data-free-backing=off]')).toHaveCount(0);
 expect(await page.locator('#free .free-actions').evaluate(el=>getComputedStyle(el).position)).toBe('static');
 await page.setViewportSize({width:1440,height:900});
 await expect(page.locator('#freeStart')).toBeInViewport();
 await expect(page.locator('#free .free-scroll')).toHaveCount(0);
 expect(await page.locator('#free').evaluate(el=>getComputedStyle(el).overflowY)).toBe('visible');
 await expect(page.locator('#free .free-top #freeStart')).toBeVisible();
 await page.locator('[data-free-backing=groove]').click();
 await expect(page.locator('#freeBackingOff')).toHaveAttribute('aria-pressed','true');
 await page.locator('#freeBackingOff').click();
 await expect(page.locator('#freeBackingOff')).toHaveAttribute('aria-pressed','false');
 await expect(page.locator('#freeDrumLevel')).toBeDisabled();
});

test('free practice scrolls the page, retains the tempo and distinguishes selected cards',async({page})=>{
 await page.setViewportSize({width:1440,height:650});await page.goto('/bass.html?instrument=bass5&lang=ru');await page.locator('#libraryBtn').click();
 await page.locator('[data-free-mode=ghost]').click();
 await expect(page.locator('#freeModeSettings .free-mode-settings-title')).toHaveText('Клик и тишина');
 await expect(page.locator('[data-free-setting=audibleBars]')).toBeVisible();
 const hover=page.locator('[data-free-mode=morph]'),selected=page.locator('[data-free-mode=ghost]');
 await hover.hover();await expect(hover).toHaveAttribute('aria-pressed','false');await expect(selected).toHaveAttribute('aria-pressed','true');
 await expect(hover).not.toHaveCSS('color','rgb(255, 120, 64)');
 await page.evaluate(()=>window.scrollTo(0,document.documentElement.scrollHeight));
 expect(await page.evaluate(()=>window.scrollY)).toBeGreaterThan(0);
 await expect(page.locator('#freeBpm')).toBeInViewport();await expect(page.locator('#freeStart')).toBeInViewport();
 await expect(page.locator('#freeBackingLegend')).toContainText('HH — хай-хэт');
 await page.locator('#freeSubClick').click();await expect(page.locator('#freeSubClick')).toHaveAttribute('aria-pressed','true');
 await page.locator('[data-free-mode=morph]').click();await expect(page.locator('#freeModeSettings')).toBeHidden();
});

test('free pulse and all drum voices share the same timing columns',async({page})=>{
 await page.setViewportSize({width:1440,height:900});await page.goto('/bass.html?instrument=bass5&lang=ru');await page.locator('#libraryBtn').click();
 await page.locator('[data-free-backing=double-kick]').click();await page.locator('[data-free-param=countIn]').click();await page.locator('[data-free-value="0"]').click();await page.locator('#freeStart').click();
 await expect(page.locator('#liveTab .pulse-dot.active')).toBeVisible({timeout:60000});
 await expect(page.locator('#liveTab .drum-mark.active')).toHaveCount(3);
 const aligned=await page.locator('#liveTab .free-live-grid').evaluate(grid=>Array.from(grid.querySelectorAll('.pulse-dot')).every(dot=>Array.from(grid.querySelectorAll('.drum-mark[data-free-step="'+dot.dataset.freeStep+'"]')).every(mark=>Math.abs(dot.getBoundingClientRect().x+dot.getBoundingClientRect().width/2-mark.getBoundingClientRect().x-mark.getBoundingClientRect().width/2)<1)));
 expect(aligned).toBe(true);await page.locator('#stop').click();
});

test('zero accompaniment level remains distinct from off across toggle and reload',async({page})=>{
 await page.goto('/bass.html?instrument=bass5&lang=ru');await page.locator('#libraryBtn').click();
 await page.locator('[data-free-backing=groove]').click();
 const slider=page.locator('#freeDrumLevel'),toggle=page.locator('#freeBackingOff');
 await slider.fill('0');
 await expect(toggle).toHaveAttribute('aria-pressed','true');
 await expect(page.locator('[data-free-backing=groove]')).toHaveAttribute('aria-pressed','true');
 await expect(page.locator('#freePreview')).toBeDisabled();
 await expect(slider).toBeEnabled();
 await toggle.click();await expect(slider).toBeDisabled();await expect(slider).toHaveValue('0');
 await toggle.click();await expect(slider).toBeEnabled();await expect(slider).toHaveValue('0');
 await page.reload();await page.locator('#libraryBtn').click();
 await expect(toggle).toHaveAttribute('aria-pressed','true');await expect(slider).toHaveValue('0');
 await slider.fill('38');await expect(page.locator('#freePreview')).toBeEnabled();
});
