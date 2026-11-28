import {test,expect} from '@playwright/test';
test('bass library opens from Pulse and renders standard tablature',async({page})=>{
 await page.goto('/');await page.locator('#libraryBtn').click();await page.locator('#bassLibraryLink').click();
 await expect(page).toHaveURL(/bass\.html/);
 await page.getByRole('button',{name:'Хроматика 1–2–3–4',exact:true}).click();
 await expect(page.locator('#exerciseTitle')).toHaveText('Хроматика 1–2–3–4');
 await expect(page.locator('#setupTab .cell b')).toHaveCount(16);
 await expect(page.locator('#bpm')).toHaveValue('60');
 await page.locator('#plus').click();await expect(page.locator('#bpm')).toHaveValue('61');
 await page.locator('#en').click();await expect(page.locator('#exerciseTitle')).toHaveText('Chromatic 1–2–3–4');
 await page.locator('#drumLink').click();await expect(page.locator('#trainingBtn')).toBeVisible();
});
test('mobile bass exercise selection',async({page})=>{
 await page.setViewportSize({width:390,height:844});await page.goto('/bass.html');
 await page.locator('#exerciseSelect').selectOption('gallop');
 await expect(page.locator('#setupTab .rest').filter({hasText:'—'})).toHaveCount(4);
 await expect(page.locator('#exerciseTitle')).toHaveText('Галоп');
});
test('bass self-rating does not require microphone',async({page})=>{
 await page.goto('/bass.html');await page.locator('#bpm').fill('250');
 await page.locator('#start').click();await expect(page.locator('#bassPlaying')).toBeVisible();
 await expect(page.locator('#liveTab .active').first()).toBeVisible({timeout:10000});
 await expect(page.locator('#liveTimer')).not.toHaveText('1:00',{timeout:10000});
 await page.locator('#stop').click();await expect(page.locator('#bassResult')).toBeVisible();
 await page.locator('[data-rating="clean"]').click();await expect(page.locator('#recommendation')).toContainText('250 BPM');
 await page.reload();await expect(page.locator('#historyRows')).toContainText('Чисто и уверенно');
});
test('five-string selection persists and exposes low-B patterns',async({page})=>{
 await page.goto('/bass.html');await page.locator('[data-strings="5"]').click();
 await expect(page.locator('#setupTab .string')).toHaveText(['G','D','A','E','B']);
 await page.getByRole('button',{name:'Хроматика по пяти струнам',exact:true}).click();
 await expect(page.locator('#setupTab .cell b')).toHaveCount(32);
 await expect(page.locator('#meter')).toHaveText('4/4 × 2');
 await page.reload();await expect(page.locator('[data-strings="5"]')).toHaveAttribute('aria-pressed','true');
 await page.getByRole('button',{name:'Галоп на B',exact:true}).click();
 await expect(page.locator('#setupTab .rest').filter({hasText:'—'})).toHaveCount(4);
 await page.locator('[data-strings="4"]').click();
 await expect(page.locator('#setupTab .string')).toHaveCount(4);
 await expect(page.getByRole('button',{name:'Галоп на B',exact:true})).toHaveCount(0);
});
test('legacy four-string history stays separate from five-string history',async({page})=>{
 await page.goto('/bass.html');
 await page.evaluate(()=>localStorage.setItem('pulse.bass.history.v1',JSON.stringify([
 {id:'old',exercise:'quarters',bpm:70,seconds:60,at:1,rating:'clean'},
 {id:'new',exercise:'quarters',strings:5,bpm:100,seconds:60,at:2,rating:'hard'}
 ])));
 await page.reload();await expect(page.locator('#historyRows')).toContainText('70 BPM');
 await expect(page.locator('#historyRows')).not.toContainText('100 BPM');
 await page.locator('[data-strings="5"]').click();await expect(page.locator('#historyRows')).toContainText('100 BPM');
 await expect(page.locator('#bpm')).toHaveValue('95');
});
