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
 await expect(page.locator('#homeMeta')).toContainText('1 / 8');
 await expect(page.locator('#homeArt .bass-tab')).toBeVisible();
 await page.locator('[data-route=metal]').click();
 await expect(page.locator('#dailyPlan')).toBeVisible();await expect(page.locator('#dailySteps .route-card')).toHaveCount(11);
 await expect(page.locator('#dailySteps')).toContainText('Двойная педаль');
 await page.locator('#beginPlan').click();
 await expect(page.locator('#trainingBtn')).toHaveAttribute('aria-current','page');
 await expect(page.locator('#libraryBtn')).not.toHaveAttribute('aria-current','page');
 await expect(page.locator('#stagePrep')).toContainText('1 / 11');
 await expect(page.locator('#patternText')).toHaveText('Шестнадцатые');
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
 id:'guided',strings:4,exercise:'quarters',mode:'steady',route:'rhythm',routeStage:'pulse',seconds:30,initialBpm:70,bpm:70,completed:true,reference:false,accompaniment:null,rating:'clean',technique:'bass-pick',at:Date.now()
 }])));
 await page.reload();
 await expect(page.locator('#homeMeta')).toContainText('2 / 8');
 await expect(page.locator('#homeExerciseName')).toHaveText('Восьмые');
 await page.locator('#welcomeStart').click();await expect(page.locator('#dailyPlan')).toBeVisible();await page.locator('#beginPlan').click();
 await expect(page.locator('#patternText')).toHaveText('Восьмые');
 await expect(page.locator('#setupTab .cell b')).toHaveCount(8);
});

test('choose advanced material immediately, change duration and technique, resume the plan',async({page})=>{
 await page.goto('/bass.html?instrument=bass5&lang=ru');
 await page.locator('[data-route=metal]').click();
 await page.locator('#planPattern').click();await page.locator('[data-plan-option]').filter({hasText:'Обратный галоп'}).click();
 await expect(page.locator('#dailySteps .route-card')).toHaveCount(8);
 await page.locator('#planLength').selectOption('5');
 await page.locator('#planSub').click();await page.locator('[data-plan-option=bass-finger]').click();
 await page.locator('#starterTempo').fill('90');await page.locator('#starterTempo').press('Enter');await expect(page.locator('#overlay')).toBeHidden();
 await page.locator('#beginPlan').click();await expect(page.locator('#patternText')).toHaveText('Обратный галоп');
 await expect(page.locator('#bpm')).toHaveValue('90');
 await page.locator('#stageBack').click();await expect(page.locator('#dailyPlan')).toBeVisible();
 await page.reload();await expect(page.locator('#welcomeStart')).toHaveText('Продолжить тренировку');
 await page.locator('#homeViewPlan').click();await expect(page.locator('#dailyPlan')).toBeVisible();await expect(page.locator('#planSub')).toContainText('Пальцы');
 await page.locator('#planBack').click();await page.locator('#welcomeStart').click();await expect(page.locator('#setup')).toBeVisible();await expect(page.locator('#patternText')).toHaveText('Обратный галоп');await expect(page.locator('#bpm')).toHaveValue('90');await expect(page.locator('#stageCue')).toContainText('пальцы');
 await expect(page.locator('#trainingBtn')).toHaveAttribute('aria-current','page');
});

test('guided preparation puts score and criterion first, with explicit optional bass guide',async({page})=>{
 await page.setViewportSize({width:1440,height:900});
 await page.goto('/bass.html?instrument=bass5&lang=ru');
 await page.locator('[data-route=rhythm]').click();
 await expect(page.locator('#dailySteps .step-objective')).toHaveCount(8);
 await expect(page.locator('#dailySteps .beat-number')).toHaveCount(32);
 await expect(page.locator('#dailySteps .step-copy').last()).toContainText('Сохранять пульс в тишине');
 await page.locator('#beginPlan').click();
 await expect(page.locator('#guidedBacking')).toHaveText('Выключено');
 await expect(page.locator('#setupBassLevel')).toBeEnabled();
 await expect(page.locator('#setupBassLevel')).toHaveValue('0');
 expect((await page.locator('#stageCue').boundingBox()).y).toBeLessThan((await page.locator('#setupTab').boundingBox()).y);
 expect((await page.locator('#setupTab').boundingBox()).y).toBeLessThan((await page.locator('#bpm').boundingBox()).y);
 await expect(page.locator('#start')).toBeInViewport();
 await expect(page.locator('#previewBass')).toBeInViewport();
});

 test('bass direction matrix is two by two with explained progress and a distinct catalog action',async({page})=>{
  await page.setViewportSize({width:1280,height:900});
  await page.goto('/bass.html?instrument=bass4&lang=ru');
  const cards=page.locator('#skillPath [data-route]');
  await expect(cards).toHaveCount(4);
  expect(await page.locator('#skillPath').evaluate(el=>getComputedStyle(el).gridTemplateColumns.split(' ').length)).toBe(2);
  await expect(cards.first().locator('.choice-caption')).toContainText('Устойчивый пульс');
  await expect(cards.first().locator('.bass-route-caption')).toContainText('0 / 8');
  await expect(page.locator('#browseExercises small')).toBeVisible();
  await page.setViewportSize({width:390,height:844});
  expect(await page.locator('#skillPath').evaluate(el=>getComputedStyle(el).gridTemplateColumns.split(' ').length)).toBe(1);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true);
  await page.locator('#browseExercises').click();await expect(page.locator('[data-catalog-group=metal]')).toBeVisible();
 });

test('guided parameters share one block and plan tempo updates inline',async({page})=>{
 await page.setViewportSize({width:1440,height:900});
 await page.goto('/bass.html?instrument=bass5&lang=ru');
 await page.locator('[data-route=hands]').click();
 await page.locator('#starterTempo').fill('85');await page.locator('#starterTempo').press('Enter');
 await expect(page.locator('#dailySteps .route-bpm').first()).toContainText('85');
 await page.locator('#beginPlan').click();
 await expect(page.locator('.setup-parameters #durationBtn')).toBeVisible();
 await expect(page.locator('.setup-parameters #setupCount')).toBeVisible();
 await expect(page.locator('#bpm')).toHaveValue('85');
 await page.setViewportSize({width:390,height:844});
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true);
});

// The new checkpoint records an attempt separately from its parent stage.
test('short guided attempt diagnoses difficulty and preserves user-chosen retry tempo',async({page})=>{
 await page.goto('/bass.html?instrument=bass4&lang=ru');
 await page.locator('[data-route=rhythm]').click();await page.locator('#planLength').selectOption('10');
 await expect(page.locator('#dailySteps .step-backing').first()).toContainText('подх.');
 await page.locator('#starterTempo').fill('240');await page.locator('#starterTempo').press('Enter');
 await expect(page.locator('#dailySteps .route-bpm').nth(1)).toContainText('80');
 await page.locator('#beginPlan').click();await expect(page.locator('#stagePrep')).toContainText('Подход 1 /');
 await page.locator('#start').click();await expect(page.locator('#playing')).toBeVisible();
 await page.waitForTimeout(3200);await page.locator('#stop').click();await expect(page.locator('#results')).toBeVisible();
 await page.locator('[data-rating=hard]').click();await expect(page.locator('#recommendation')).toContainText('Если мешает скорость');
 await page.locator('#retry').click();await expect(page.locator('#patternText')).toHaveText('Четверти');await expect(page.locator('#bpm')).toHaveValue('240');await page.locator('#bpm').fill('235');await page.locator('#bpm').press('Tab');
 await expect(page.locator('#stagePrep')).toContainText('Подход 1 /');await page.reload();await page.locator('#welcomeStart').click();await expect(page.locator('#bpm')).toHaveValue('235');
});

test('new musical transfer exercises expose the intended backing and grid',async({page})=>{
 await page.goto('/bass.html?instrument=bass4&lang=ru');
 await page.locator('#browseExercises').click();await page.locator('[data-catalog-group=metal]').click();
 await page.locator('[data-exercise=gallop-crossing]').click();await expect(page.locator('#setupTab .cell b')).toHaveCount(12);await expect(page.locator('#setupTab .rest').filter({hasText:'—'})).toHaveCount(4);
 await page.locator('#trainingBtn').click();await page.locator('#browseExercises').click();await page.locator('[data-catalog-group=groove]').click();
 await page.locator('[data-exercise=kick-complement]').click();await expect(page.locator('#setupTab .cell b')).toHaveCount(8);await expect(page.locator('#setupTab')).toContainText('BD');
 await expect(page.locator('#exerciseHint')).toContainText('первой и третьей');
});
