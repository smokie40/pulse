import {test,expect} from '@playwright/test';
test('real snare audition stays in setup and cancels on navigation',async({page})=>{
 test.skip(!process.env.PULSE_SOUND_BANKS,'Requires prepared recordings');
 await page.addInitScript(()=>{window.__snareStarts=0;const start=AudioBufferSourceNode.prototype.start;AudioBufferSourceNode.prototype.start=function(...args){if(this.buffer?.numberOfChannels===2)window.__snareStarts++;return start.apply(this,args);};});
 await page.goto('/?instrument=drums&lang=ru');
 await page.locator('#trainingBtn').click();await page.locator('#drumBrowseExercises').click();await page.locator('[data-mode=steady]').click();
 await page.locator('#bpm').fill('60');await page.locator('#bpm').press('Tab');
 const before=await page.evaluate(()=>JSON.stringify(localStorage));
 const recording=page.waitForResponse(r=>r.url().includes('/muldjord/snare-')&&r.ok());
 await page.locator('#previewDrum').click();await recording;
 await expect(page.locator('#previewDrum')).toHaveText('Остановить образец',{timeout:60000});
 await expect.poll(()=>page.evaluate(()=>window.__snareStarts)).toBeGreaterThan(0);
 await page.locator('#previewDrum').click();
 await expect(page.locator('#previewDrum')).toHaveText('Прослушать');
 await expect(page.locator('#setup')).toBeVisible();
 expect(await page.evaluate(()=>JSON.stringify(localStorage))).toBe(before);
});
