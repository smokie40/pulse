import {test,expect} from '@playwright/test';
// Worker-scoped launch options must be declared at file scope.
test.use({launchOptions:{args:['--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream']}});
test.describe('microphone lifecycle with Chromium virtual input',()=>{
 test('ordinary hide/show and in-app navigation preserve the actual media stream',async({page,context})=>{
  await context.grantPermissions(['microphone']);
  await page.addInitScript(()=>{
   window.micRequests=0;const original=navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices);
   navigator.mediaDevices.getUserMedia=async constraints=>{window.micRequests++;const stream=await original(constraints);window.testMicStream=stream;return stream;};
  });
  await page.goto('./');await page.locator('#labBtn').click();await page.locator('#micToggle').click();
  await expect(page.locator('#micToggle')).toHaveText('Отключить',{timeout:15000});
  await expect(page.locator('#micStatus')).toHaveText('Подключён');
  const state=()=>page.evaluate(()=>({requests:window.micRequests,track:window.testMicStream?.getAudioTracks()[0]?.readyState}));
  expect(await state()).toEqual({requests:1,track:'live'});
  await page.evaluate(()=>{Object.defineProperty(document,'hidden',{configurable:true,value:true});document.dispatchEvent(new Event('visibilitychange'));});
  await page.evaluate(()=>{delete document.hidden;document.dispatchEvent(new Event('visibilitychange'));});
  await page.locator('#libraryBtn').click();await page.locator('#labBtn').click();
  await expect(page.locator('#micToggle')).toHaveText('Отключить');
  expect(await state()).toEqual({requests:1,track:'live'});
  expect(await page.evaluate(()=>JSON.parse(localStorage.getItem('pulse-mic-wanted')))).toBe(true);
  await page.reload();await page.locator('#labBtn').click();
  await expect(page.locator('#micToggle')).toHaveText('Подключить снова');expect(await page.evaluate(()=>window.micRequests)).toBe(0);
  await page.locator('#micToggle').click();await expect(page.locator('#micToggle')).toHaveText('Отключить',{timeout:15000});
  await page.locator('#micToggle').click();await expect(page.locator('#micToggle')).toHaveText('Подключить');
  expect(await page.evaluate(()=>JSON.parse(localStorage.getItem('pulse-mic-wanted')))).toBe(false);
 });
});
