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
  await page.locator('#browseExercises').click();await page.locator('[data-catalog-group=rhythm]').click();await page.locator('[data-exercise=quarters]').click();
  await page.locator('#patternBtn').click();await page.locator('[data-pattern=gallop]').click();
  await page.locator('#bpm').fill('60');await page.locator('#bpm').press('Tab');
  const downloaded=[];
  page.on('response',r=>{if(r.url().includes('/soundbanks/prototype/')&&r.ok())downloaded.push(r.url());});
  await page.locator('#previewBass').click();
  await expect(page.locator('#previewBass')).toHaveText('Остановить образец',{timeout:60000});
  await expect(page.locator('#setupTab .active').first()).toBeVisible({timeout:5000});
  await expect.poll(()=>page.evaluate(()=>window.__recordingStarts.length)).toBeGreaterThan(0);
  expect(downloaded.some(url=>url.includes('/bass-pick/')&&new URL(url).pathname.endsWith('.flac'))).toBe(true);
  await page.locator('#previewBass').click();
  await expect(page.locator('#previewBass')).toHaveText('Послушать');
  await expect(page.locator('#setup')).toBeVisible();
  await expect(page.locator('#setupTab .active')).toHaveCount(0);
  expect(await page.evaluate(()=>JSON.parse(localStorage.getItem('pulse.bass.history.v1')||'[]'))).toEqual([]);
 });
 test('five-string low B and fingerstyle can be auditioned',async({page})=>{
  await page.goto('/bass.html?instrument=bass5&lang=ru');
  await page.locator('#browseExercises').click();await page.locator('[data-catalog-group=rhythm]').click();await page.locator('[data-exercise=quarters]').click();
  await page.locator('#patternBtn').click();await page.locator('[data-pattern=low-b-gallop]').click();
  await page.locator('#soundBtn').click();await page.locator('[data-bass-bank=bass-finger]').click();
  const response=page.waitForResponse(r=>r.url().includes('/bass-finger/23-center-')&&r.ok());
  await page.locator('#previewBass').click();await response;
  await expect(page.locator('#previewBass')).toHaveText('Остановить образец',{timeout:60000});
  await page.locator('#trainingBtn').click();
  await expect(page.locator('#training')).toBeVisible();
  await expect(page.locator('#previewBass')).toHaveText('Послушать');
 });
 test('a missing bank does not break ordinary metronome practice',async({page})=>{
  await page.route('**/soundbanks/prototype/manifest.json',route=>route.fulfill({status:404}));
  await page.goto('/bass.html?instrument=bass4&lang=ru');
  await page.locator('#browseExercises').click();await page.locator('[data-catalog-group=rhythm]').click();await page.locator('[data-exercise=quarters]').click();
  await page.locator('#previewBass').click();
  await expect(page.locator('#error')).toContainText('Звук образца недоступен');
  await expect(page.locator('#start')).toBeEnabled();
 });
 test('live bass and drums use the same transport and stop without leaving voices',async({page})=>{
  await page.addInitScript(()=>{
   const start=AudioBufferSourceNode.prototype.start;
   window.__musicStarts=[];
   AudioBufferSourceNode.prototype.start=function(...args){
    if(this.buffer?.duration>.2)window.__musicStarts.push({time:args[0],channels:this.buffer.numberOfChannels});
    return start.apply(this,args);
   };
  });
  await page.goto('/bass.html?instrument=bass4&lang=ru');
  await page.locator('#browseExercises').click();await page.locator('[data-catalog-group=rhythm]').click();await page.locator('[data-exercise=quarters]').click();
  await page.locator('#patternBtn').click();await page.locator('[data-pattern=gallop]').click();
  await page.locator('[data-backing=lock]').click();await page.locator('#soundBtn').click();
  for(const id of ['referenceLevel','drumLevel'])await page.locator('#'+id).evaluate(el=>{el.value='60';el.dispatchEvent(new Event('input',{bubbles:true}));});
  await page.locator('#close').click();await expect(page.locator('[data-backing=lock]')).toHaveAttribute('aria-pressed','true');await expect(page.locator('#setupDrumLevel')).toHaveValue('60');
  await page.locator('#bpm').fill('180');
  const files=[];page.on('response',r=>{if(r.url().includes('/soundbanks/prototype/')&&r.ok())files.push(r.url());});
  await page.locator('#start').click();
  await expect(page.locator('#liveTab .active').first()).toBeVisible({timeout:60000});
  expect(files.some(u=>u.includes('/bass-pick/'))).toBe(true);
  expect(files.some(u=>u.includes('/muldjord/'))).toBe(true);
  await expect.poll(()=>page.evaluate(()=>window.__musicStarts.length)).toBeGreaterThan(5);
  expect(await page.evaluate(()=>{const a=window.__musicStarts;return a.some((x,i)=>a.slice(i+1).some(y=>x.time===y.time&&x.channels!==y.channels));})).toBe(true);
  await page.locator('#livePlus').click();await expect(page.locator('#liveTempo')).toHaveText('181');
  await page.locator('#pause').click();await expect(page.locator('#pause')).toHaveAttribute('aria-pressed','true');
  await page.locator('#pause').click();await expect(page.locator('#pause')).toHaveAttribute('aria-pressed','false');
  await expect(page.locator('#liveTimer')).not.toHaveText('1:00');
  await page.locator('#stop').click();await expect(page.locator('#results')).toBeVisible();
  const count=await page.evaluate(()=>window.__musicStarts.length);await page.waitForTimeout(250);expect(await page.evaluate(()=>window.__musicStarts.length)).toBe(count);
  const result=await page.evaluate(()=>JSON.parse(localStorage.getItem('pulse.bass.history.v1'))[0]);
  expect(result.reference).toBe(true);expect(result.accompaniment).toBe('lock');
 });
});
