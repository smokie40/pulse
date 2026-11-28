import {test,expect} from '@playwright/test';
test('the visual kick row follows the selected musical accompaniment',async({page})=>{
 await page.goto('/bass.html?instrument=bass4&lang=ru');
 await page.locator('#libraryBtn').click();await page.locator('[data-mode=steady]').click();
 await page.locator('#patternBtn').click();await page.locator('[data-pattern=gallop]').click();
 await expect(page.locator('#setupTab .kick-mark')).toHaveCount(0);
 await page.locator('#soundBtn').click();
 await page.locator('#drumLevel').evaluate(el=>{el.value='60';el.dispatchEvent(new Event('input',{bubbles:true}));});
 await page.locator('[data-accomp=lock]').click();await page.locator('#close').click();
 await expect(page.locator('#setupTab .kick-mark').filter({hasText:'●'})).toHaveCount(12);
 const attacks=await page.locator('#setupTab .cell:has(b)').evaluateAll(xs=>xs.map(x=>x.dataset.step));
 const kicks=await page.locator('#setupTab .kick-mark').filter({hasText:'●'}).evaluateAll(xs=>xs.map(x=>x.dataset.step));
 expect(kicks).toEqual(attacks);
 await page.locator('#soundBtn').click();await page.locator('[data-accomp=groove]').click();await page.locator('#close').click();
 await expect(page.locator('#setupTab .kick-mark').filter({hasText:'●'})).toHaveCount(2);
});
test('reference preview loads real accompaniment as well as bass',async({page})=>{
 test.skip(!process.env.PULSE_SOUND_BANKS,'Run with real recordings');
 await page.goto('/bass.html?instrument=bass4&lang=ru');
 await page.locator('#libraryBtn').click();await page.locator('[data-mode=steady]').click();
 await page.locator('#soundBtn').click();
 await page.locator('#drumLevel').evaluate(el=>{el.value='60';el.dispatchEvent(new Event('input',{bubbles:true}));});
 await page.locator('#close').click();
 await page.locator('#bpm').fill('60');await page.locator('#bpm').press('Tab');
 const drum=page.waitForResponse(r=>r.url().includes('/muldjord/')&&r.ok());
 await page.locator('#previewBass').click();await drum;
 await expect(page.locator('#previewBass')).toHaveText('Остановить образец',{timeout:60000});
 await page.locator('#previewBass').click();
 await expect(page.locator('#setup')).toBeVisible();
});

test('quarter-note bass shows all independent double-kick subdivisions',async({page})=>{
 await page.goto('/bass.html?instrument=bass4&lang=ru');
 await page.locator('#libraryBtn').click();await page.locator('[data-mode=steady]').click();
 await page.locator('#patternBtn').click();await page.locator('[data-pattern=quarters]').click();
 await page.locator('#soundBtn').click();
 await page.locator('#drumLevel').evaluate(el=>{el.value='60';el.dispatchEvent(new Event('input',{bubbles:true}));});
 await page.locator('[data-accomp=double-kick]').click();await page.locator('#close').click();
 await expect(page.locator('#setupTab .kick-mark')).toHaveCount(4);
 await expect(page.locator('#setupTab .kick-between')).toHaveCount(12);
 expect(await page.locator('#setupTab .kick-mark').evaluateAll(rows=>rows.map(row=>row.textContent.length))).toEqual([4,4,4,4]);
});
