import {test,expect} from '@playwright/test';
test('the visual kick row follows the selected musical accompaniment',async({page})=>{
 await page.goto('/bass.html?instrument=bass4&lang=ru');
 await page.locator('#browseExercises').click();await page.locator('[data-catalog-group=rhythm]').click();await page.locator('[data-exercise=quarters]').click();
 await page.locator('#patternBtn').click();await page.locator('[data-pattern=gallop]').click();
 await expect(page.locator('#setupTab .kick-mark')).toHaveCount(0);
 await page.locator('[data-backing=lock]').click();
 await expect(page.locator('#setupTab .kick-mark').filter({hasText:'●'})).toHaveCount(12);
 const attacks=await page.locator('#setupTab .cell:has(b)').evaluateAll(xs=>xs.map(x=>x.dataset.step));
 const kicks=await page.locator('#setupTab .kick-mark').filter({hasText:'●'}).evaluateAll(xs=>xs.map(x=>x.dataset.step));
 expect(kicks).toEqual(attacks);
 await page.locator('[data-backing=groove]').click();
 await expect(page.locator('#setupTab .kick-mark').filter({hasText:'●'})).toHaveCount(2);
});
test('reference preview loads real accompaniment as well as bass',async({page})=>{
 test.skip(!process.env.PULSE_SOUND_BANKS,'Run with real recordings');
 await page.goto('/bass.html?instrument=bass4&lang=ru');
 await page.locator('#browseExercises').click();await page.locator('[data-catalog-group=rhythm]').click();await page.locator('[data-exercise=quarters]').click();
 await page.locator('[data-backing=groove]').click();
 await page.locator('#bpm').fill('60');await page.locator('#bpm').press('Tab');
 const drum=page.waitForResponse(r=>r.url().includes('/muldjord/')&&r.ok());
 await page.locator('#previewBass').click();await drum;
 await expect(page.locator('#previewBass')).toHaveText('Остановить образец',{timeout:60000});
 await page.locator('#previewBass').click();
 await expect(page.locator('#setup')).toBeVisible();
});

test('quarter-note bass shows all independent double-kick subdivisions',async({page})=>{
 await page.goto('/bass.html?instrument=bass4&lang=ru');
 await page.locator('#browseExercises').click();await page.locator('[data-catalog-group=rhythm]').click();await page.locator('[data-exercise=quarters]').click();
 await page.locator('#patternBtn').click();await page.locator('[data-pattern=quarters]').click();
 await page.locator('[data-backing=double-kick]').click();
 await expect(page.locator('#setupTab .kick-mark')).toHaveCount(4);
 await expect(page.locator('#setupTab .kick-between')).toHaveCount(12);
 expect(await page.locator('#setupTab .kick-mark').evaluateAll(rows=>rows.map(row=>row.textContent.length))).toEqual([4,4,4,4]);
});

test('musical tasks are discoverable and score takes visual priority over accompaniment',async({page})=>{
 for(const width of [1440,390]){
  await page.setViewportSize({width,height:900});
  await page.goto('/bass.html?instrument=bass5&lang=ru');
  await page.locator('#libraryBtn').click();
  await expect(page.locator('#free')).toBeVisible();await expect(page.locator('[data-free-backing=double-kick]')).toBeVisible();
  await page.locator('#trainingBtn').click();await page.locator('#browseExercises').click();await page.locator('[data-catalog-group=metal]').click();await page.locator('[data-exercise=low-b-riff]').click();
  await expect(page.locator('[data-backing=double-kick]')).toHaveAttribute('aria-pressed','true');
  await expect(page.locator('[data-backing=off]')).toBeVisible();
  expect((await page.locator('#setupTab').boundingBox()).y).toBeLessThan((await page.locator('.ensemble-controls').boundingBox()).y);
  await expect(page.locator('#setupTab .kick-mark').first()).toBeVisible();
  await page.locator('[data-backing=off]').click();await expect(page.locator('#setupTab .kick-mark')).toHaveCount(0);
  await page.locator('[data-backing=groove]').click();await expect(page.locator('#setupTab .kick-mark').first()).toBeVisible();
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width+1);
  await page.screenshot({path:'test-results/bass-ensemble-'+width+'.png',fullPage:true});
  await page.locator('#trainingBtn').click();await page.locator('[data-route=hands]').click();
  await expect(page.locator('#dailySteps .step-score svg')).toHaveCount(11);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width+1);
  await page.screenshot({path:'test-results/bass-plan-'+width+'.png',fullPage:true});
 }
});

test('bass preparation aligns fret numbers with string axes and all accompaniment voices',async({page})=>{
 await page.setViewportSize({width:1440,height:900});
 await page.goto('/bass.html?instrument=bass5&lang=ru');
 await page.locator('#browseExercises').click();
 const exercise=page.locator('#exerciseLibrary button').first();
 await exercise.click();
 await page.locator('[data-backing=double-kick]').click();
 await expect(page.locator('#setupTab [data-voice=closed-hat]')).not.toHaveCount(0);
 await expect(page.locator('#setupTab [data-voice=snare]')).not.toHaveCount(0);
 const aligned=await page.locator('#setupTab .cell b').first().evaluate(note=>{
  const cell=note.parentElement,line=getComputedStyle(cell,'::before'),a=note.getBoundingClientRect(),b=cell.getBoundingClientRect();
  return line.content!=='none'&&Math.abs(a.y+a.height/2-b.y-b.height/2)<1;
 });
 expect(aligned).toBe(true);
});
