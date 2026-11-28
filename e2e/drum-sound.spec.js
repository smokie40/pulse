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
