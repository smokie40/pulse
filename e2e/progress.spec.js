import {test,expect} from '@playwright/test';

test('progress empty state, filters and locale work',async({page})=>{await page.goto('./');await page.locator('#progressBtn').click();await expect(page.locator('#workingMetric')).toHaveText('—');await expect(page.locator('#progressEmpty')).toBeVisible();await expect(page.locator('#progressTempoSection')).toBeHidden();await expect(page.locator('#progressSkillSection')).toBeHidden();await page.locator('[data-days="7"]').click();await expect(page.locator('[data-days="7"]')).toHaveAttribute('aria-pressed','true');await page.locator('#progressSub').selectOption('2');await page.locator('#en').click();await expect(page.locator('#progressComparisonSection')).toBeHidden();await expect(page.locator('#progressEmpty')).toContainText('No verified measurements');});

test('history backup restores without duplicates and survives reload',async({page})=>{await page.goto('./');await page.locator('#progressBtn').click();const record={date:new Date().toISOString(),mode:'steady',bpm:100,seconds:120,stats:null,rudiment:'RL',sub:4};const file={name:'pulse.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify({schema:1,history:[record]}))};await page.locator('#historyImportFile').setInputFiles(file);await expect(page.locator('#importStatus')).toContainText('Добавлено · 1');await expect(page.locator('#totalSessions')).toHaveText('1');await page.locator('#historyImportFile').setInputFiles({name:'invalid.json',mimeType:'application/json',buffer:Buffer.from('{"schema":9}')});await expect(page.locator('#importStatus')).toContainText('не изменена');await page.locator('#historyImportFile').setInputFiles(file);await expect(page.locator('#importStatus')).toContainText('Добавлено · 0');await page.reload();await page.locator('#progressBtn').click();await expect(page.locator('#totalSessions')).toHaveText('1');});

test('verified first control reveals only supported progress sections',async({page})=>{await page.addInitScript(()=>localStorage.setItem('pulse-history',JSON.stringify([{date:new Date().toISOString(),mode:'steady',bpm:100,seconds:120,stats:{expected:200,hits:198,missed:2,extra:0,accuracy:96,deviation:12,bias:-2, rhythm:{version:'pulse-rhythm-v3.0-experimental',coverage:99,timing:97,policyScore:96,policyCoverage:99,policyTiming:97,strict30:98,centeredSdMs:11.8,maeMs:10,p90AbsMs:20,phaseRmsPct:8,intervalRmseMs:12,intervalRmsPct:8,pairCoverage:97,drift:0,adjacentPairs:193}},modelVersion:'pulse-rhythm-v3.0-experimental',timingCalibrated:true,rudiment:'RL',sub:4,beats:4,clickSub:false,recognitionVerified:true,completed:true,controlTest:true,manualTempoChanged:false}])));await page.goto('./');await page.locator('#progressBtn').click();await expect(page.locator('#progressEmpty')).toBeHidden();await expect(page.locator('#workingMetric')).toHaveText('100');await expect(page.locator('#progressConfirmed')).toBeHidden();await expect(page.locator('#progressComparisonSection')).toBeVisible();await expect(page.locator('#progressSkillSection')).toBeHidden();await page.locator('#progressSub').selectOption('2');await expect(page.locator('#progressEmpty')).toBeVisible();await expect(page.locator('#progressTempoSection')).toBeHidden();await expect(page.locator('#historyRows .history-row')).toHaveCount(1);});

test('tempo check from progress preserves selected pattern when skipped',async({page})=>{await page.goto('./');await page.locator('#progressBtn').click();await page.locator('#progressSub').selectOption('2');await page.locator('#progressDiagnostic').click();await expect(page.locator('#guideHead')).toBeVisible();await page.locator('#guideSkip').click();await expect(page.locator('#progress')).toBeVisible();await expect(page.locator('#progressSub')).toHaveValue('2');});


test('history shows a fixed tempo once and a real tempo change as a range',async({page})=>{
 await page.addInitScript(()=>localStorage.setItem('pulse-history',JSON.stringify([{date:new Date().toISOString(),mode:'steady',bpm:100,last:100,seconds:60,stats:null,rudiment:'RL',sub:4},{date:new Date(Date.now()-1000).toISOString(),mode:'ladder',bpm:80,last:100,seconds:60,stats:null,rudiment:'RL',sub:4}])));await page.goto('./');await page.locator('#progressBtn').click();
 await expect(page.locator('#historyRows .history-row').nth(0)).toContainText('100 BPM');await expect(page.locator('#historyRows .history-row').nth(0)).not.toContainText('→');await expect(page.locator('#historyRows .history-row').nth(1)).toContainText('80 → 100 BPM');
});


test('mobile analytics use a compact viewBox with readable axis labels',async({page})=>{await page.setViewportSize({width:390,height:844});await page.goto('./');await page.locator('#progressBtn').click();const svg=page.locator('#activityGraph svg');await expect(svg).toHaveAttribute('viewBox','0 0 366 90');expect(await svg.locator('text').first().evaluate(e=>parseFloat(getComputedStyle(e).fontSize))).toBeGreaterThanOrEqual(12);});

test('legacy percentages remain visible but cannot establish a V2 working tempo',async({page})=>{await page.addInitScript(()=>localStorage.setItem('pulse-history',JSON.stringify([{date:new Date().toISOString(),mode:'steady',bpm:100,seconds:120,stats:{expected:200,hits:200,missed:0,extra:0,accuracy:100,deviation:0,bias:0},rudiment:'RL',sub:4,beats:4,clickSub:false,recognitionVerified:true,completed:true,controlTest:true}])));await page.goto('./');await page.locator('#progressBtn').click();await expect(page.locator('#workingMetric')).toHaveText('—');await expect(page.locator('#historyRows')).toContainText('старая шкала');await expect(page.locator('#historyRows .history-row')).toHaveCount(1);});

test('provisional V2 results are shown without inventing confirmed tempo',async({page})=>{await page.addInitScript(()=>localStorage.setItem('pulse-history',JSON.stringify([{date:new Date().toISOString(),mode:'steady',bpm:100,seconds:107,stats:{expected:718,hits:677,missed:41,extra:21,accuracy:58,deviation:32.5,bias:-12.4,rhythm:{version:'pulse-rhythm-v3.0-experimental',coverage:91.6,timing:63.3,policyScore:58,policyCoverage:91.6,policyTiming:63.3,strict30:62.5,centeredSdMs:30,maeMs:25,p90AbsMs:50,phaseRmsPct:21.7,intervalRmseMs:19.6,intervalRmsPct:13.1,pairCoverage:85,drift:.1,adjacentPairs:600}},modelVersion:'pulse-rhythm-v3.0-experimental',timingCalibrated:false,rudiment:'RL',sub:4,beats:4,clickSub:false,recognitionVerified:false}])));await page.goto('./');await page.locator('#progressBtn').click();await expect(page.locator('#progressObservations')).toBeVisible();await expect(page.locator('#progressLatest')).toContainText('58%');await expect(page.locator('#progressTempoMap')).toContainText('100 BPM');await expect(page.locator('#workingMetric')).toHaveText('—');await page.locator('#historyRows summary').first().click();await expect(page.locator('#historyRows .history-detail')).toContainText('677 / 718');await page.locator('#progressSub').selectOption('2');await expect(page.locator('#progressObservations')).toBeHidden();});

test('bass progress filters time period, instrument and history category without changing totals',async({page})=>{
 await page.addInitScript(()=>{
  const now=Date.now(),base={bpm:80,initialBpm:80,mode:'steady',rating:null,completed:true};
  localStorage.setItem('pulse.bass.history.v1',JSON.stringify([
   {...base,id:'today-free',strings:5,kind:'free',exercise:null,seconds:120,at:now},
   {...base,id:'today-exercise',strings:5,kind:'exercise',exercise:'quarters',rating:'clean',seconds:60,at:now-10000},
   {...base,id:'old-free',strings:5,kind:'free',exercise:null,seconds:180,at:now-10*86400000},
   {...base,id:'four-free',strings:4,kind:'free',exercise:null,seconds:600,at:now}
  ]));
 });
 await page.goto('/bass.html?instrument=bass5&lang=ru');await page.locator('#progressBtn').click();
 await expect(page.locator('#totalSessions')).toHaveText('3');await expect(page.locator('#totalTime')).toHaveText('6.0');
 await page.locator('[data-days="7"]').click();await expect(page.locator('#totalSessions')).toHaveText('2');await expect(page.locator('#totalTime')).toHaveText('3.0');
 await page.locator('[data-history-kind=free]').click();await expect(page.locator('#historyRows .history-row')).toHaveCount(1);await expect(page.locator('#totalSessions')).toHaveText('2');
 await page.locator('[data-history-kind=training]').click();await expect(page.locator('#historyRows .history-row')).toHaveCount(1);await expect(page.locator('#historyRows')).toContainText('Чисто');
 await page.locator('#historyRows summary').click();await expect(page.locator('#historyRows .history-detail')).toContainText('Самооценка');
 await page.locator('#en').click();await expect(page.locator('[data-history-kind=training]')).toHaveAttribute('aria-pressed','true');await expect(page.locator('#historyRows')).toContainText('Self-rating');
 await page.setViewportSize({width:320,height:568});expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(321);
});

test('full history preserves old records without changing period totals',async({page})=>{
 await page.addInitScript(()=>{const now=Date.now();localStorage.setItem('pulse-history',JSON.stringify([{date:new Date(now-180*86400000).toISOString(),mode:'steady',bpm:75,seconds:60,stats:null,rudiment:'RL',sub:4,kind:'free'},{date:new Date(now).toISOString(),mode:'steady',bpm:95,seconds:120,stats:null,rudiment:'RL',sub:4,kind:'exercise'}]));});
 await page.goto('/?instrument=drums&lang=ru');await page.locator('#progressBtn').click();
 await expect(page.locator('#totalSessions')).toHaveText('1');await expect(page.locator('#historyRows')).not.toContainText('75 BPM');
 await page.locator('#historyAllTime').click();await expect(page.locator('#historyRows')).toContainText('75 BPM');await expect(page.locator('#totalSessions')).toHaveText('1');
 await page.locator('[data-history-kind=free]').click();await expect(page.locator('#historyRows .history-row')).toHaveCount(1);
 await page.setViewportSize({width:320,height:568});await expect(page.locator('#historyRows summary>span').first()).toBeVisible();await expect(page.locator('#historyRows summary>span').first()).toContainText('01:00');
 await page.locator('#historyRows summary').click();await expect(page.locator('#historyRows .history-detail')).toBeVisible();expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(321);
});
