import {test,expect} from '@playwright/test';
test('drums open a direct workspace without compulsory sticking or exercise selection',async({page})=>{
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto('/?instrument=drums&lang=ru');
 await page.locator('#libraryBtn').click();await expect(page.locator('#setup')).toBeVisible();await expect(page.locator('#library')).toBeHidden();
 await expect(page.locator('#libraryBtn')).toHaveAttribute('aria-current','page');
 await expect(page.locator('#setup h1')).toHaveText('Свободная практика');
 await expect(page.locator('#stickingGuide')).toHaveAttribute('aria-pressed','false');
 await expect(page.locator('#patternBtn')).toBeHidden();await expect(page.locator('#staff .pulse-grid')).toBeVisible();
 await page.locator('#stickingGuide').click();await expect(page.locator('#patternBtn')).toBeVisible();await expect(page.locator('#staff .pulse-grid')).toHaveCount(0);
 await page.locator('#stickingGuide').click();
 await page.locator('#bpm').fill('157');await page.locator('#bpm').press('Tab');
 await page.locator('[data-free-mode=ghost]').click();await expect(page.locator('#modePreview')).toBeVisible();
 await page.locator('#trainingBtn').click();await page.locator('#drumBrowseExercises').click();
 await expect(page.locator('#trainingBtn')).toHaveAttribute('aria-current','page');
 await page.locator('[data-ensemble=double-kick]').click();await expect(page.locator('#setup h1')).toContainText('Двойная педаль');await expect(page.locator('#trainingBtn')).toHaveAttribute('aria-current','page');
 await expect(page.locator('#timeSignature')).toBeDisabled();await page.locator('#bpm').fill('90');await page.locator('#bpm').press('Tab');
 await page.locator('#libraryBtn').click();await expect(page.locator('#bpm')).toHaveValue('157');await expect(page.locator('[data-free-mode=ghost]')).toHaveAttribute('aria-pressed','true');
 await expect(page.locator('#drumBacking')).toHaveAttribute('aria-pressed','false');
 expect(errors).toEqual([]);
});
test('bass backing remains audible when click volume is zero, without measuring microphone',async({page})=>{
 test.skip(!process.env.PULSE_SOUND_BANKS,'requires recordings');
 await page.goto('/?instrument=drums&lang=ru');await page.locator('#libraryBtn').click();await page.locator('[data-free-mode=steady]').click();await page.locator('#drumBacking').click();
 await page.locator('#drumBassLevel').evaluate(el=>{el.value='45';el.dispatchEvent(new Event('input',{bubbles:true}));});
 await page.locator('#soundBtn').click();await page.locator('#vol').evaluate(el=>{el.value='0';el.dispatchEvent(new Event('input',{bubbles:true}));});await page.locator('#close').click();
 await page.locator('#setupCount').click();await page.locator('[data-count-in="0"]').click();
 const files=[];page.on('response',r=>{if(r.ok()&&r.url().includes('/bass-pick/'))files.push(r.url());});
 await page.locator('#start').click();await expect(page.locator('#playing')).toBeVisible({timeout:60000});await expect(page.locator('#liveStaff .note-current')).toHaveCount(1);
 expect(files.length).toBeGreaterThan(0);await expect(page.locator('#liveVolume')).toHaveValue('0');await expect(page.locator('#liveBackingMix')).toBeVisible();await expect(page.locator('#playing h1')).toHaveText('Свободная практика');await expect(page.locator('#beatLights')).toBeHidden();await page.locator('#liveBackingVolume').evaluate(el=>{el.value='22';el.dispatchEvent(new Event('input',{bubbles:true}));});await expect(page.locator('#liveBackingValue')).toHaveText('22%');await expect(page.locator('#liveVolumeValue')).toHaveText('0%');await page.waitForTimeout(1600);await page.locator('#stop').click();
 await expect(page.locator('#results')).toBeVisible();await expect(page.locator('#resultExercise')).toContainText('Свободная практика');await expect(page.locator('#resultExercise')).toContainText('Бас');
 await expect(page.locator('#libraryBtn')).toHaveAttribute('aria-current','page');await page.locator('#otherExercise').click();await expect(page.locator('#drumBassLevel')).toHaveValue('45');
});

test('neutral free grid keeps Start in the desktop viewport',async({page})=>{await page.setViewportSize({width:1440,height:900});await page.goto('/?instrument=drums&lang=ru');await page.locator('#libraryBtn').click();await expect(page.locator('#staff .pulse-grid')).toBeVisible();await expect(page.locator('#start')).toBeInViewport({ratio:1});});

test('ready drum pattern can play snare and bass together without measurement',async({page})=>{
 test.skip(!process.env.PULSE_SOUND_BANKS,'Requires recordings');test.setTimeout(90000);const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto('/?instrument=drums&lang=ru');await page.locator('#libraryBtn').click();await page.locator('#stickingGuide').click();
 await expect(page.locator('#drumReferenceSetup')).toBeVisible();await page.locator('#drumRefSnare').click();await expect(page.locator('#drumRefLevel')).toHaveValue('70');
 await page.locator('#drumBacking').click();await page.locator('#setupCount').click();await page.locator('[data-count-in="0"]').click();
 const files=[];page.on('response',r=>{if(r.ok()&&r.url().includes('/soundbanks/prototype/'))files.push(r.url());});
 await page.locator('#start').click();await expect(page.locator('#liveReferenceMix')).toBeVisible({timeout:60000});await expect(page.locator('#liveBackingMix')).toBeVisible();
 expect(files.some(u=>u.includes('/muldjord/'))).toBe(true);expect(files.some(u=>u.includes('/bass-pick/'))).toBe(true);
 await expect(page.locator('#beatLights')).toBeHidden();await expect(page.locator('#liveStaff .note-current')).toHaveCount(1);
 await page.locator('#liveReferenceVolume').evaluate(el=>{el.value='0';el.dispatchEvent(new Event('input',{bubbles:true}));});await expect(page.locator('#liveReferenceValue')).toHaveText('0%');await expect(page.locator('#liveBackingValue')).toHaveText('65%');
 await page.waitForTimeout(1800);await page.locator('#stop').click();await expect(page.locator('#results')).toBeVisible();await expect(page.locator('#resultExercise')).toContainText('Свободная практика');expect(errors).toEqual([]);
});
