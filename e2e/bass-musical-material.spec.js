import {test,expect} from '@playwright/test';
test('RC34 musical phrases show the exact written accents and intended accompaniment',async({page})=>{
 for(const instrument of ['bass4','bass5']){
  await page.setViewportSize({width:instrument==='bass4'?1440:390,height:900});
  await page.goto('/bass.html?instrument='+instrument+'&lang=ru');
  const open=async(group,id)=>{
   await page.locator('#trainingBtn').click();await page.locator('#browseExercises').click();await page.locator('[data-catalog-group='+group+']').click();await page.locator('[data-exercise='+id+']').click();
  };
  await open('groove','accented-groove');
  await expect(page.locator('[data-backing=groove]')).toHaveAttribute('aria-pressed','true');
  await expect(page.locator('#setupTab .accent-mark').filter({hasText:'>'})).toHaveCount(6);
  expect(await page.locator('#setupTab .accent-mark').filter({hasText:'>'}).evaluateAll(xs=>xs.map(x=>Number(x.dataset.step)))).toEqual([3,8,14,19,25,30]);
  await expect(page.locator('#setupLegend')).toContainText('сильная атака');
  await expect(page.locator('#previewBass')).toBeEnabled();
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true);
  await page.screenshot({path:'test-results/screen-audit/rc34-accents-'+instrument+'.png',fullPage:true});
  await open('groove','half-time-pocket');
  await expect(page.locator('[data-backing=half-time]')).toHaveAttribute('aria-pressed','true');
  const kicks=await page.locator('#setupTab .kick-mark').filter({hasText:'●'}).evaluateAll(xs=>xs.map(x=>Number(x.dataset.step)));
  const attacks=await page.locator('#setupTab .cell:has(b)').evaluateAll(xs=>xs.map(x=>Number(x.dataset.step)).sort((a,b)=>a-b));
  expect(attacks.filter(i=>i<16)).toEqual(kicks.filter(i=>i<16));expect(attacks.filter(i=>!kicks.includes(i))).toEqual([24,28]);
  await open('groove','chord-bass-line');
  await expect(page.locator('#setupTab .cell b')).toHaveCount(24);
  await expect(page.locator('#exerciseHint')).toContainText('Am–F–C–G');
  await expect(page.locator('#previewBass')).toBeEnabled();
  await open('metal','metal-accent-riff');
  await expect(page.locator('[data-backing=double-kick]')).toHaveAttribute('aria-pressed','true');
  await expect(page.locator('#setupTab .accent-mark').filter({hasText:'>'})).toHaveCount(6);
 }
});
test('new harmonic material is available in the existing training plan',async({page})=>{
 await page.goto('/bass.html?instrument=bass4&lang=ru');
 await page.locator('[data-route=groove]').click();await page.locator('#planPattern').click();
 await page.locator('[data-plan-option]').filter({hasText:'Аккордовые тоны Am–F–C–G'}).click();
 const steps=page.locator('#dailySteps .route-card');await expect(steps).toHaveCount(2);
 await expect(steps.first()).toContainText('Аккордовые тоны');await expect(steps.last()).toContainText('Басовая партия');
 await page.locator('#beginPlan').click();await expect(page.locator('#patternText')).toHaveText('Аккордовые тоны Am–F–C–G');
 await expect(page.locator('#setupTab .cell b')).toHaveCount(16);
 await page.reload();await page.locator('#welcomeStart').click();await expect(page.locator('#patternText')).toHaveText('Аккордовые тоны Am–F–C–G');
});
