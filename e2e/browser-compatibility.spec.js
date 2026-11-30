import {test,expect} from '@playwright/test';

// Cross-engine smoke: no microphone or reference soundbank dependency.
// WebKit in CI is not equivalent to testing on a physical iPhone.
for(const instrument of ['drums','bass4','bass5'])for(const lang of ['ru','en']){
 test('browser compatibility '+instrument+' '+lang,async({page,browserName})=>{
  test.setTimeout(60000);
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  const dir='test-results/browser-compatibility/'+browserName+'-'+instrument+'-'+lang;
  await page.setViewportSize({width:390,height:844});
  await page.goto((instrument==='drums'?'/?instrument=drums':'/bass.html?instrument='+instrument)+'&lang='+lang);
  await expect(page.locator('#homeLogo')).toBeVisible();
  await page.locator('#themeToggle').click();await expect(page.locator('html')).toHaveAttribute('data-theme','light');
  await page.locator('#themeToggle').click();await expect(page.locator('html')).toHaveAttribute('data-theme','dark');
  await page.screenshot({path:dir+'-home.png',animations:'disabled'});
  await page.locator('#libraryBtn').click();
  const free=page.locator(instrument==='drums'?'#setup':'#free'),tempo=page.locator(instrument==='drums'?'#bpm':'#freeBpm'),start=page.locator(instrument==='drums'?'#start':'#freeStart');
  await expect(free).toBeVisible();await tempo.fill('137');await tempo.press('Tab');
  await page.locator('#soundBtn').click();await expect(page.locator('#overlay')).toBeVisible();
  await page.screenshot({path:dir+'-sound.png',animations:'disabled'});
  await page.keyboard.press('Escape');await expect(page.locator('#overlay')).toBeHidden();await expect(page.locator('#soundBtn')).toBeFocused();
  await page.locator('#progressBtn').click();await expect(page.locator('#progress')).toBeVisible();
  await page.goBack();await expect(free).toBeVisible();await expect(tempo).toHaveValue('137');
  await page.setViewportSize({width:844,height:390});
  await expect(start).toBeInViewport({ratio:1});
  await page.screenshot({path:dir+'-landscape-free.png',animations:'disabled'});
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(845);
  if(instrument==='drums'){
   await page.locator('#durationBtn').click();await page.locator('[data-min="0"]').click();
   await page.locator('#setupCount').click();await page.locator('[data-count-in="0"]').click();
  }else{
   await page.locator('[data-free-param=seconds]').click();await page.locator('[data-free-value="0"]').click();
   await page.locator('[data-free-param=countIn]').click();await page.locator('[data-free-value="0"]').click();
  }
  await start.click();
  try{await expect(page.locator('#playing')).toBeVisible();}catch(error){
   await page.screenshot({path:dir+'-start-failure.png',animations:'disabled'});
   const message=await page.locator(instrument==='drums'?'#practiceError':'#freeError').textContent();
   throw new Error('Playback did not start. UI: '+message+'; page errors: '+errors.join('; '),{cause:error});
  }
  const timer=page.locator(instrument==='drums'?'#remaining':'#liveTimer');
  try{await expect.poll(async()=>{const v=await timer.textContent();return v.split(':').reduce((n,x)=>n*60+Number(x),0);},{timeout:12000}).toBeGreaterThanOrEqual(2);}catch(error){await page.screenshot({path:dir+'-clock-failure.png',animations:'disabled'});throw error;}
  await expect(page.locator('#pause')).toBeInViewport({ratio:1});await expect(page.locator('#stop')).toBeInViewport({ratio:1});
  await page.screenshot({path:dir+'-landscape-playing.png',animations:'disabled'});
  await page.locator('#stop').click();await expect(page.locator('#results')).toBeVisible();
  await page.locator('#progressBtn').click();await expect(page.locator('#totalSessions')).toHaveText('1');
  await page.setViewportSize({width:390,height:844});await page.screenshot({path:dir+'-progress.png',animations:'disabled'});
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(391);
  expect(errors).toEqual([]);
 });
}
