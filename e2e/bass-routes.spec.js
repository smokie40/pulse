import {test,expect} from '@playwright/test';
test('both bass workspaces initialize with distinct guided and free-practice elements',async({page})=>{
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 for(const instrument of ['bass4','bass5']){
  await page.goto('/bass.html?instrument='+instrument+'&lang=ru');
  await expect(page.locator('#training')).toBeVisible();
  await expect(page.locator('#stagePrep')).toHaveCount(1);
  await expect(page.locator('#exerciseHint')).toHaveCount(1);
  await expect(page.locator('#homeMeta')).not.toBeEmpty();
  await expect(page.locator('#skillPath [data-route]')).toHaveCount(4);
 }
 expect(errors).toEqual([]);
});
test('guided routes choose pedagogical material and leave free practice unchanged',async({page})=>{
 await page.goto('/bass.html?instrument=bass5&lang=ru');
 await expect(page.locator('#homeMeta')).toContainText('1 / 4');
 await expect(page.locator('#homeArt .bass-tab')).toBeVisible();
 await page.locator('[data-route=metal]').click();
 await expect(page.locator('#dailyPlan')).toBeVisible();await expect(page.locator('#dailySteps .route-card')).toHaveCount(4);
 await expect(page.locator('#dailySteps')).toContainText('Двойная педаль');
 await page.locator('#beginPlan').click();
 await expect(page.locator('#trainingBtn')).toHaveAttribute('aria-current','page');
 await expect(page.locator('#libraryBtn')).not.toHaveAttribute('aria-current','page');
 await expect(page.locator('#stagePrep')).toContainText('1 / 4');
 await expect(page.locator('#patternText')).toHaveText('Шестнадцатые на B');
 await expect(page.locator('#patternBtn')).toBeDisabled();
 await expect(page.locator('#durationBtn')).toBeDisabled();
 await page.locator('#soundBtn').click();
 await expect(page.locator('#referenceLevel')).toHaveCount(0);
 await page.locator('#close').click();
 await page.locator('#libraryBtn').click();await expect(page.locator('#free')).toBeVisible();await expect(page.locator('#freeStart')).toBeEnabled();await expect(page.locator('#setup')).toBeHidden();
});
test('completed self-assessed stage is restored after reload; next stage is different material',async({page})=>{
 await page.goto('/bass.html?instrument=bass4&lang=ru');
 await page.evaluate(()=>localStorage.setItem('pulse.bass.history.v1',JSON.stringify([{
 id:'guided',strings:4,exercise:'quarters',mode:'steady',route:'rhythm',routeStage:'pulse',seconds:30,initialBpm:70,bpm:70,completed:true,reference:false,accompaniment:null,rating:'clean',at:Date.now()
 }])));
 await page.reload();
 await expect(page.locator('#homeMeta')).toContainText('2 / 4');
 await expect(page.locator('#homeTitle')).toHaveText('Восьмые');
 await page.locator('#welcomeStart').click();await expect(page.locator('#dailyPlan')).toBeVisible();await page.locator('#beginPlan').click();
 await expect(page.locator('#patternText')).toHaveText('Восьмые');
 await expect(page.locator('#setupTab .cell b')).toHaveCount(8);
});

test('choose advanced material immediately, change duration and technique, resume the plan',async({page})=>{
 await page.goto('/bass.html?instrument=bass5&lang=ru');
 await page.locator('[data-route=metal]').click();
 await page.locator('#planPattern').click();await page.locator('[data-plan-option]').filter({hasText:'Обратный галоп'}).click();
 await expect(page.locator('#dailySteps .route-card')).toHaveCount(2);
 await page.locator('#planLength').click();await page.locator('[data-plan-length="5"]').click();
 await page.locator('#planSub').click();await page.locator('[data-plan-option=bass-finger]').click();
 await page.locator('#starterTempo').click();await page.locator('#lessonBpm').fill('90');await page.locator('#applyLessonBpm').click();
 await page.locator('#beginPlan').click();await expect(page.locator('#patternText')).toHaveText('Обратный галоп');
 await expect(page.locator('#bpm')).toHaveValue('90');
 await page.locator('#stageBack').click();await expect(page.locator('#dailyPlan')).toBeVisible();
 await page.reload();await expect(page.locator('#welcomeStart')).toHaveText('Продолжить занятие');await expect(page.locator('#homeKicker')).toHaveText('Продолжить тренировку');
 await page.locator('#welcomeStart').click();await expect(page.locator('#planSub')).toContainText('Пальцы');
 await page.locator('#beginPlan').click();await expect(page.locator('#patternText')).toHaveText('Обратный галоп');
 await expect(page.locator('#trainingBtn')).toHaveAttribute('aria-current','page');
});

test('guided preparation puts score and criterion first, with explicit optional bass guide',async({page})=>{
 await page.setViewportSize({width:1440,height:900});
 await page.goto('/bass.html?instrument=bass5&lang=ru');
 await page.locator('[data-route=rhythm]').click();
 await expect(page.locator('#dailySteps .step-objective')).toHaveCount(4);
 await expect(page.locator('#dailySteps .beat-number')).toHaveCount(16);
 await expect(page.locator('#dailySteps .step-copy').last()).toContainText('Сохранять пульс в тишине');
 await page.locator('#beginPlan').click();
 await expect(page.locator('#guidedBacking')).toHaveText('Без барабанов');
 await expect(page.locator('#setupBassLevel')).toBeEnabled();
 await expect(page.locator('#setupBassLevel')).toHaveValue('0');
 expect((await page.locator('#stageCue').boundingBox()).y).toBeLessThan((await page.locator('#setupTab').boundingBox()).y);
 expect((await page.locator('#setupTab').boundingBox()).y).toBeLessThan((await page.locator('#bpm').boundingBox()).y);
 await expect(page.locator('#start')).toBeInViewport();
 await expect(page.locator('#previewBass')).toBeInViewport();
});

test('four directions have a balanced desktop grid, explanatory labels and a full-width exercise entry',async({page})=>{
 await page.setViewportSize({width:1440,height:900});
 await page.goto('/bass.html?instrument=bass5&lang=ru');
 const cards=page.locator('#skillPath [data-route]');await expect(cards).toHaveCount(4);
 const [a,b,c,d]=await Promise.all([0,1,2,3].map(i=>cards.nth(i).boundingBox()));
 expect(Math.abs(a.y-b.y)).toBeLessThan(2);expect(Math.abs(c.y-d.y)).toBeLessThan(2);expect(c.y).toBeGreaterThan(a.y);
 expect(Math.abs(a.x-c.x)).toBeLessThan(2);expect(Math.abs(b.x-d.x)).toBeLessThan(2);
 await expect(cards.nth(0).locator('.choice-caption')).toContainText('внутренний пульс');
 await expect(cards.nth(0).locator('.route-progress-label')).toHaveText('0 / 4 освоено');
 expect((await cards.nth(0).locator('svg').boundingBox()).height).toBeGreaterThanOrEqual(75);
 expect((await page.locator('#browseExercises').boundingBox()).width).toBeGreaterThan(a.width*1.8);
 await page.locator('#browseExercises').click();await expect(page.locator('#library')).toBeVisible();
});
