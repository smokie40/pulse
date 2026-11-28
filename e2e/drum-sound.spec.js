import {test,expect} from '@playwright/test';

test('drum free practice loads a real bass riff',async({page})=>{
 test.skip(!process.env.PULSE_SOUND_BANKS,'Run with real recordings');
 await page.goto('/?instrument=drums&lang=ru');
 await page.locator('#libraryBtn').click();
 await page.locator('[data-free-mode=steady]').click();
 await page.locator('#drumBacking').click();
 await expect(page.locator('#drumBacking')).toHaveAttribute('aria-pressed','true');
 await page.locator('#start').click();
 await expect(page.locator('#playing')).toBeVisible({timeout:60000});
 await expect(page.locator('#liveMicStatus')).not.toHaveText('');
 await page.locator('#stop').click();
});

test('bass accompaniment works on quarter-note drum practice',async({page})=>{
 test.skip(!process.env.PULSE_SOUND_BANKS,'Requires real recordings');
 await page.goto('/?instrument=drums&lang=ru');
 await page.locator('#libraryBtn').click();await page.locator('[data-free-mode=steady]').click();
 await page.locator('[data-sub="1"]').click();
 await page.locator('#drumBacking').click();
 const response=page.waitForResponse(r=>r.url().includes('/bass-pick/')&&r.ok());
 await page.locator('#start').click();await response;
 await expect(page.locator('#playing')).toBeVisible({timeout:60000});
 await page.locator('#stop').click();
});
test('incompatible meter hides backing without blocking practice',async({page})=>{
 await page.goto('/?instrument=drums&lang=ru');
 await page.locator('#libraryBtn').click();await page.locator('[data-free-mode=steady]').click();
 await page.locator('#drumBacking').click();
 await page.locator('#timeSignature').click();await page.locator('[data-meter="3"]').click();
 await expect(page.locator('#drumBacking')).toBeHidden();
 await page.locator('#start').click();await expect(page.locator('#playing')).toBeVisible();
 await page.locator('#stop').click();
});

test('double pedal is discoverable as a concrete exercise and has real kick and bass audition',async({page})=>{
 test.skip(!process.env.PULSE_SOUND_BANKS,'Requires real recordings');
 await page.goto('/?instrument=drums&lang=ru');
 await page.locator('#trainingBtn').click();await page.locator('#drumBrowseExercises').click();await page.locator('[data-ensemble=double-kick]').click();
 await expect(page.locator('#setup h1')).toContainText('Двойная педаль');
 await expect(page.locator('#drumBacking')).toHaveAttribute('aria-pressed','true');
 const kick=page.waitForResponse(r=>r.url().includes('/muldjord/kick-')&&r.ok());
 const bass=page.waitForResponse(r=>r.url().includes('/bass-pick/')&&r.ok());
 await page.locator('#previewDrum').click();await Promise.all([kick,bass]);
 await expect(page.locator('#previewDrum')).toHaveText('Остановить образец',{timeout:60000});
 await page.locator('#previewDrum').click();await expect(page.locator('#setup')).toBeVisible();
});
