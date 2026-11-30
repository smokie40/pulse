import {test,expect} from '@playwright/test';
test('gallop block has a complete musical sequence and honest practice volume',async({page})=>{
 for(const instrument of ['bass4','bass5'])for(const width of [390,1440]){
  await page.setViewportSize({width,height:900});
  await page.goto('/bass.html?instrument='+instrument+'&lang=ru');
  await page.locator('[data-route=metal]').click();await page.locator('#gallopBlockChoice').click();
  await expect(page.locator('#focusTitle')).toHaveText('Галоп');
  const steps=page.locator('#dailySteps .route-card');await expect(steps).toHaveCount(5);
  await expect(steps.nth(3)).toContainText('без барабанов');await expect(steps.nth(4)).toContainText('с барабанами');
  await expect(page.locator('#planBasis')).toContainText('4:00');
  await page.locator('#planLength').selectOption('10');await expect(page.locator('#planBasis')).toContainText('8:00');
  await page.locator('#planLength').selectOption('5');
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true);
  await page.screenshot({path:'test-results/screen-audit/gallop-block-'+instrument+'-'+width+'.png',fullPage:true});
  await page.locator('#gallopBlockChoice').click();await expect(page.locator('#focusTitle')).not.toHaveText('Галоп');
 }
});
test('repeat and next exercise are always available without a diagnostic questionnaire',async({page})=>{
 await page.setViewportSize({width:390,height:844});
 await page.goto('/bass.html?instrument=bass4&lang=ru');
 await page.locator('[data-route=metal]').click();await page.locator('#gallopBlockChoice').click();
 await page.locator('#starterTempo').fill('240');await page.locator('#starterTempo').press('Enter');
 await page.locator('#beginPlan').click();await expect(page.locator('#patternText')).toHaveText('Галоп');
 const stop=async()=>{await page.locator('#start').click();await expect(page.locator('#playing')).toBeVisible();await page.waitForTimeout(3200);await page.locator('#stop').click();await expect(page.locator('#results')).toBeVisible();};
 await stop();await expect(page.locator('#retry')).toHaveText('Повторить');await expect(page.locator('#adjustPractice')).toHaveText('Следующее упражнение');
 await page.locator('[data-rating=hard]').click();await expect(page.locator('#recommendation')).toContainText('240 BPM');await expect(page.locator('#bassDifficulty')).toHaveCount(0);await expect(page.locator('[data-difficulty]')).toHaveCount(0);
 await page.screenshot({path:'test-results/screen-audit/gallop-simple-result-mobile.png',fullPage:true});
 await page.locator('#retry').click();await expect(page.locator('#bpm')).toHaveValue('240');await page.locator('#bpm').fill('235');await page.locator('#bpm').press('Tab');
 await page.reload();await page.locator('#welcomeStart').click();await expect(page.locator('#bpm')).toHaveValue('235');
 await stop();await expect(page.locator('[data-rating][aria-pressed=true]')).toHaveCount(0);await page.locator('#adjustPractice').click();await expect(page.locator('#patternText')).toHaveText('Галоп со сменой высоты');
 await expect(page.locator('#bpm')).toHaveValue('235');await expect(page.locator('#overlay')).toBeHidden();
 await page.reload();await page.locator('#welcomeStart').click();await expect(page.locator('#patternText')).toHaveText('Галоп со сменой высоты');
});
