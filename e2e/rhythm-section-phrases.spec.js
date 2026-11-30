import {test,expect} from '@playwright/test';
const ids=['rock-phrase','rock-turnaround','funk-phrase','funk-variation','thrash-phrase','thrash-variation','death-phrase','death-transition','prog-phrase','prog-shift'];
for(const [i,name] of ids.entries())test('RC36 matching multi-bar score '+name,async({page})=>{
 const id='section-'+name,bars=i%2?4:2,group=i<4?'groove':'metal';
 await page.setViewportSize({width:i%2?390:1440,height:900});
 await page.goto('/bass.html?instrument=bass'+(i%2?5:4)+'&lang=ru');
 await page.locator('#browseExercises').click();
 await page.locator('[data-catalog-group='+group+']').click();
 await page.locator('[data-exercise='+id+']').click();
 await expect(page.locator('[data-backing=groove]')).toHaveAttribute('aria-pressed','true');
 const read=selector=>page.locator(selector).evaluateAll(xs=>xs.map(x=>Number(x.dataset.step)).sort((a,b)=>a-b));
 const bass=await read('#setupTab .cell:has(b)'),kick=await read('#setupTab .kick-mark:has-text("●")');
 expect(bass.some(s=>s>=16*(bars-1))).toBe(true);
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true);
 await page.goto('/?instrument=drums&lang=ru');
 await page.locator('#trainingBtn').click();await page.locator('#drumBrowseExercises').click();await page.locator('[data-ensemble='+id+']').click();
 await expect(page.locator('#staff .ensemble-bar')).toHaveCount(bars);
 const grid=voice=>page.locator('#staff .ensemble-bar').evaluateAll((els,voice)=>els.flatMap((el,b)=>Array.from(el.querySelectorAll('[data-voice="'+voice+'"][data-hit=true]')).map(n=>b*16+Number(n.dataset.step))),voice);
 expect(await grid('bass')).toEqual(bass);expect(await grid('kick')).toEqual(kick);
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true);
 await page.screenshot({path:'test-results/screen-audit/rc36-'+name+'.png',fullPage:true});
 await page.locator('#stageBack').click();await expect(page.locator('[data-ensemble='+id+']')).toBeVisible();
});
test('four-bar reference plays through the final bar and returns to setup',async({page})=>{
 test.skip(!process.env.PULSE_SOUND_BANKS,'Requires real recordings');
 await page.goto('/?instrument=drums&lang=ru');await page.locator('#trainingBtn').click();await page.locator('#drumBrowseExercises').click();await page.locator('[data-ensemble=section-prog-shift]').click();
 test.setTimeout(90000);
 await page.locator('#bpm').fill('180');await page.locator('#bpm').press('Tab');
 // Observe only the live score (the setup score contains all four bars).
 // Record transitions even if the assertions poll between frames.
 await page.evaluate(()=>{
  const staff=document.querySelector('#staff');
  window.__rc36PlayedBars=[];
  const observer=new MutationObserver(()=>{
   const live=staff.querySelector('.ensemble-score[data-bar-key]');
   if(!live||live.querySelectorAll('.ensemble-bar').length!==1)return;
   const bar=Number(live.dataset.barKey.split(':').at(-1))+1;
   if(window.__rc36PlayedBars.at(-1)!==bar)window.__rc36PlayedBars.push(bar);
  });
  observer.observe(staff,{childList:true,subtree:true,attributes:true,attributeFilter:['data-bar-key']});
 });
 await page.locator('#previewDrum').click();
 await expect(page.locator('#previewDrum')).toHaveText('Остановить образец',{timeout:60000});
 await expect.poll(()=>page.evaluate(()=>window.__rc36PlayedBars),{timeout:15000}).toEqual([1,2,3,4]);
 await expect(page.locator('#previewDrum')).toHaveText('Прослушать',{timeout:15000});
 await expect(page.locator('#staff .ensemble-bar')).toHaveCount(4);
 await expect(page.locator('#staff .ensemble-score[data-bar-key]')).toHaveCount(0);
});
