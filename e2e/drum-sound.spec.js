import {test,expect} from '@playwright/test';

test('drum free practice loads a real bass riff',async({page})=>{
 test.skip(!process.env.PULSE_SOUND_BANKS,'Run with real recordings');
 await page.goto('/?instrument=drums&lang=ru');
 await page.locator('#libraryBtn').click();
 await page.locator('[data-mode=steady]').click();
 await page.locator('#soundBtn').click();await page.locator('#drumBacking').click();
 await expect(page.locator('#drumBacking')).toHaveAttribute('aria-pressed','true');
 await page.locator('#close').click();
 await page.locator('#start').click();
 await expect(page.locator('#playing')).toBeVisible({timeout:60000});
 await expect(page.locator('#liveMicStatus')).not.toHaveText('');
 await page.locator('#stop').click();
});

test('bass accompaniment works on quarter-note drum practice',async({page})=>{
 test.skip(!process.env.PULSE_SOUND_BANKS,'Requires real recordings');
 await page.goto('/?instrument=drums&lang=ru');
 await page.locator('#libraryBtn').click();await page.locator('[data-mode=steady]').click();
 await page.locator('[data-sub="1"]').click();
 await page.locator('#soundBtn').click();await page.locator('#drumBacking').click();await page.locator('#close').click();
 const response=page.waitForResponse(r=>r.url().includes('/bass-pick/')&&r.ok());
 await page.locator('#start').click();await response;
 await expect(page.locator('#playing')).toBeVisible({timeout:60000});
 await page.locator('#stop').click();
});
test('incompatible meter hides backing without blocking practice',async({page})=>{
 await page.goto('/?instrument=drums&lang=ru');
 await page.locator('#libraryBtn').click();await page.locator('[data-mode=steady]').click();
 await page.locator('#soundBtn').click();await page.locator('#drumBacking').click();await page.locator('#close').click();
 await page.locator('#timeSignature').click();await page.locator('[data-meter="3"]').click();
 await page.locator('#soundBtn').click();await expect(page.locator('#drumBacking')).toHaveCount(0);await page.locator('#close').click();
 await page.locator('#start').click();await expect(page.locator('#playing')).toBeVisible();
 await page.locator('#stop').click();
});
