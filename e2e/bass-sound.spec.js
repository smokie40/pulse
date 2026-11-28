import {test,expect} from '@playwright/test';

test.describe('real bass soundbank',()=>{
 test.skip(!process.env.PULSE_SOUND_BANKS,'Run with the generated soundbank');
 test('audition uses decoded recordings, stays on setup and does not save practice',async({page})=>{
  await page.addInitScript(()=>{
   window.__recordingStarts=[];
   const original=AudioBufferSourceNode.prototype.start;
   AudioBufferSourceNode.prototype.start=function(...args){
    if(this.buffer?.duration>.2)window.__recordingStarts.push({duration:this.buffer.duration,time:args[0],channels:this.buffer.numberOfChannels});
    return original.apply(this,args);
   };
  });
  await page.goto('/bass.html?instrument=bass4&lang=ru');
  await page.locator('#libraryBtn').click();await page.locator('[data-mode=steady]').click();
  await page.locator('#patternBtn').click();await page.locator('[data-pattern=gallop]').click();
  await page.locator('#bpm').fill('60');await page.locator('#bpm').press('Tab');
  const downloaded=[];
  page.on('response',r=>{if(r.url().includes('/soundbanks/prototype/')&&r.ok())downloaded.push(r.url());});
  await page.locator('#previewBass').click();
  await expect(page.locator('#previewBass')).toHaveText('Остановить образец',{timeout:60000});
  await expect(page.locator('#setupTab .active').first()).toBeVisible({timeout:5000});
  await expect.poll(()=>page.evaluate(()=>window.__recordingStarts.length)).toBeGreaterThan(0);
  expect(downloaded.some(url=>url.includes('/bass-pick/')&&url.endsWith('.flac'))).toBe(true);
  await page.locator('#previewBass').click();
  await expect(page.locator('#previewBass')).toHaveText('Прослушать');
  await expect(page.locator('#setup')).toBeVisible();
  await expect(page.locator('#setupTab .active')).toHaveCount(0);
  expect(await page.evaluate(()=>JSON.parse(localStorage.getItem('pulse.bass.history.v1')||'[]'))).toEqual([]);
 });
 test('five-string low B and fingerstyle can be auditioned',async({page})=>{
  await page.goto('/bass.html?instrument=bass5&lang=ru');
  await page.locator('#libraryBtn').click();await page.locator('[data-mode=steady]').click();
  await page.locator('#patternBtn').click();await page.locator('[data-pattern=low-b-gallop]').click();
  await page.locator('#soundBtn').click();await page.locator('[data-bass-bank=bass-finger]').click();
  const response=page.waitForResponse(r=>r.url().includes('/bass-finger/23-center-')&&r.ok());
  await page.locator('#previewBass').click();await response;
  await expect(page.locator('#previewBass')).toHaveText('Остановить образец',{timeout:60000});
  await page.locator('#trainingBtn').click();
  await expect(page.locator('#training')).toBeVisible();
  await expect(page.locator('#previewBass')).toHaveText('Прослушать');
 });
 test('a missing bank does not break ordinary metronome practice',async({page})=>{
  await page.route('**/soundbanks/prototype/manifest.json',route=>route.fulfill({status:404}));
  await page.goto('/bass.html?instrument=bass4&lang=ru');
  await page.locator('#libraryBtn').click();await page.locator('[data-mode=steady]').click();
  await page.locator('#previewBass').click();
  await expect(page.locator('#error')).toContainText('Звук образца недоступен');
  await expect(page.locator('#start')).toBeEnabled();
 });
});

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
