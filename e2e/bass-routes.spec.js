import {test,expect} from '@playwright/test';
test('guided routes choose pedagogical material and leave free practice unchanged',async({page})=>{
 await page.goto('/bass.html?instrument=bass5&lang=ru');
 await expect(page.locator('#homeMeta')).toContainText('1 / 4');
 await expect(page.locator('#homeArt .bass-tab')).toBeVisible();
 await page.locator('[data-route=metal]').click();
 await expect(page.locator('#patternText')).toHaveText('Шестнадцатые на B');
 await expect(page.locator('#patternBtn')).toBeDisabled();
 await expect(page.locator('#durationBtn')).toBeDisabled();
 await page.locator('#soundBtn').click();
 await expect(page.locator('#referenceLevel')).toHaveCount(0);
 await page.locator('#close').click();
 await page.locator('#libraryBtn').click();await page.locator('[data-mode=steady]').click();
 await expect(page.locator('#patternBtn')).toBeEnabled();
 await expect(page.locator('#durationBtn')).toBeEnabled();
});
test('completed self-assessed stage is restored after reload; next stage is different material',async({page})=>{
 await page.goto('/bass.html?instrument=bass4&lang=ru');
 await page.evaluate(()=>localStorage.setItem('pulse.bass.history.v1',JSON.stringify([{
 id:'guided',strings:4,exercise:'quarters',mode:'steady',route:'rhythm',routeStage:'pulse',seconds:30,initialBpm:70,bpm:70,completed:true,reference:false,accompaniment:null,rating:'clean',at:Date.now()
 }])));
 await page.reload();
 await expect(page.locator('#homeMeta')).toContainText('2 / 4');
 await expect(page.locator('#homeTitle')).toHaveText('Восьмые');
 await page.locator('#welcomeStart').click();
 await expect(page.locator('#patternText')).toHaveText('Восьмые');
 await expect(page.locator('#setupTab .cell b')).toHaveCount(8);
});
