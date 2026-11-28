import {test,expect} from '@playwright/test';
async function openBass(page,strings=4){await page.goto('/bass.html?instrument=bass'+strings);await page.locator('#bassPracticeBtn').click();}
test('instrument selection in common header opens full workspace',async({page})=>{
 await page.goto('/');await page.locator('#instrumentSelect').selectOption('bass4');
 await expect(page).toHaveURL(/bass\.html/);
 await expect(page.locator('#bassTraining')).toBeVisible();
 await page.locator('#bassPracticeBtn').click();
 await page.getByRole('button',{name:'Хроматика 1–2–3–4',exact:true}).click();
 await expect(page.locator('#setupTab .cell b')).toHaveCount(16);
 await page.locator('#plus').click();await expect(page.locator('#bpm')).toHaveValue('61');
 await page.locator('#en').click();await expect(page.locator('#exerciseTitle')).toHaveText('Chromatic 1–2–3–4');
 await page.locator('#instrumentSelect').selectOption('drums');await expect(page.locator('#trainingBtn')).toBeVisible();
});
test('mobile bass exercise selection',async({page})=>{
 await page.setViewportSize({width:390,height:844});await openBass(page);
 await page.locator('#exerciseSelect').selectOption('gallop');
 await expect(page.locator('#setupTab .rest').filter({hasText:'—'})).toHaveCount(4);
 await expect(page.locator('#exerciseTitle')).toHaveText('Галоп');
});
test('live tempo, pause and history without microphone',async({page})=>{
 await openBass(page);await page.locator('#bpm').fill('240');await page.locator('#start').click();
 await expect(page.locator('#liveTab .active').first()).toBeVisible({timeout:10000});
 await expect(page.locator('#instrumentSelect')).toBeDisabled();
 await page.locator('#livePlus').click();await expect(page.locator('#liveTempo')).toHaveText('241');
 await page.locator('#pause').click();await expect(page.locator('#pause')).toHaveAttribute('aria-pressed','true');
 await expect(page.locator('#livePlus')).toBeDisabled();await page.locator('#pause').click();
 await expect(page.locator('#pause')).toHaveAttribute('aria-pressed','false');
 await expect(page.locator('#liveTimer')).not.toHaveText('1:00',{timeout:10000});
 await page.locator('#stop').click();await expect(page.locator('#bassResult')).toBeVisible();
 await page.locator('[data-rating="clean"]').click();await expect(page.locator('#recommendation')).toContainText('246 BPM');
 await page.reload();await page.locator('#bassProgressBtn').click();await expect(page.locator('#historyRows')).toContainText('Чисто и уверенно');
});
test('five strings and instrument preference persist',async({page})=>{
 await openBass(page,5);
 await expect(page.locator('#setupTab .string')).toHaveText(['G','D','A','E','B']);
 await page.getByRole('button',{name:'Хроматика по пяти струнам',exact:true}).click();
 await expect(page.locator('#setupTab .cell b')).toHaveCount(32);
 await page.goto('/');await expect(page.locator('#instrumentSelect')).toHaveValue('bass5');await page.locator('#bassPracticeBtn').click();
 await page.getByRole('button',{name:'Галоп на B',exact:true}).click();await expect(page.locator('#setupTab .rest').filter({hasText:'—'})).toHaveCount(4);
 await page.locator('#instrumentSelect').selectOption('bass4');await page.locator('#bassPracticeBtn').click();
 await expect(page.locator('#setupTab .string')).toHaveCount(4);
 await expect(page.getByRole('button',{name:'Галоп на B',exact:true})).toHaveCount(0);
});
test('legacy four-string history stays separate from five-string history',async({page})=>{
 await openBass(page);
 await page.evaluate(()=>localStorage.setItem('pulse.bass.history.v1',JSON.stringify([
 {id:'old',exercise:'quarters',bpm:70,seconds:60,at:1,rating:'clean'},
 {id:'new',exercise:'quarters',strings:5,bpm:100,seconds:60,at:2,rating:'hard'}
 ])));
 await page.reload();await page.locator('#bassProgressBtn').click();await expect(page.locator('#historyRows')).toContainText('70 BPM');
 await expect(page.locator('#historyRows')).not.toContainText('100 BPM');
 await page.locator('#instrumentSelect').selectOption('bass5');await page.locator('#bassProgressBtn').click();await expect(page.locator('#historyRows')).toContainText('100 BPM');
});
test('mode options and ghost settings are available',async({page})=>{
 await openBass(page);await page.locator('#bassMode').selectOption('ghost');await expect(page.locator('#ghostSettings')).toBeVisible();
 await page.locator('#bassMode').selectOption('ladder');await expect(page.locator('#ladderSettings')).toBeVisible();
});
