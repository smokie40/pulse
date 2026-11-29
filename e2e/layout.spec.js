import {test,expect} from '@playwright/test';

test('compact mobile layout keeps primary navigation and progress within viewport',async({page})=>{await page.setViewportSize({width:390,height:844});await page.goto('./');await page.locator('#libraryBtn').click();await page.locator('#trainingBtn').click();await expect(page.locator('#welcomeStart')).toBeVisible();expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(391);await page.locator('#progressBtn').click();await expect(page.locator('#progressPattern')).toBeVisible();expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(391);await page.locator('#en').click();expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(391);});

test('desktop workspaces share a 1080px optical grid, with no horizontal overflow',async({page})=>{await page.setViewportSize({width:1440,height:900});await page.goto('./');const a=await page.locator('#training').boundingBox();await page.locator('#libraryBtn').click();const b=await page.locator('#setup').boundingBox();await page.locator('#progressBtn').click();const c=await page.locator('#progress').boundingBox();expect(a.width).toBe(1080);expect(b.width).toBe(a.width);expect(c.width).toBe(a.width);expect(Math.abs(a.x-b.x)).toBeLessThan(1);expect(Math.abs(a.x-c.x)).toBeLessThan(1);expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(1440);});

test('keyboard focus remains visible and mouse navigation has no focus rectangle',async({page})=>{await page.goto('./');await page.locator('#libraryBtn').click();expect(await page.locator('#libraryBtn').evaluate(el=>getComputedStyle(el).outlineStyle)).toBe('none');await page.keyboard.press('Tab');expect(await page.locator('#progressBtn').evaluate(el=>el.matches(':focus-visible')&&getComputedStyle(el).outlineStyle!=='none')).toBe(true);});

test('free practice and training remain within viewport at tablet and mobile widths',async({page})=>{for(const width of [390,768,1024]){await page.setViewportSize({width,height:900});await page.goto('./');for(const section of ['training','library','progress']){await page.locator(section==='training'?'#trainingBtn':section==='library'?'#libraryBtn':'#progressBtn').click();const report=await page.evaluate(()=>({width:document.documentElement.scrollWidth,overflow:[...document.querySelectorAll('body *')].filter(x=>x.getClientRects().length&&x.getBoundingClientRect().right>innerWidth+1).slice(0,12).map(x=>[x.id||x.className?.baseVal||x.className,Math.round(x.getBoundingClientRect().right)])}));expect(report.width,JSON.stringify({section,width,overflow:report.overflow})).toBeLessThanOrEqual(width+1);}}});

test('navigation buttons stay in visual order within header at desktop and phone widths',async({page})=>{for(const width of [390,1440]){await page.setViewportSize({width,height:900});await page.goto('./');const boxes=await Promise.all(['#trainingBtn','#libraryBtn','#progressBtn'].map(id=>page.locator(id).boundingBox()));expect(boxes[0].x+boxes[0].width).toBeLessThanOrEqual(boxes[1].x+1);expect(boxes[1].x+boxes[1].width).toBeLessThanOrEqual(boxes[2].x+1);expect(boxes[2].x+boxes[2].width).toBeLessThanOrEqual(width);}});

test('active navigation and keyboard focus are visually distinct',async({page})=>{await page.setViewportSize({width:1440,height:900});await page.goto('./');await page.locator('#trainingBtn').click();const active=page.locator('#trainingBtn');expect(await active.evaluate(el=>getComputedStyle(el).outlineStyle)).toBe('none');expect(await active.evaluate(el=>getComputedStyle(el,'::after').height)).toBe('2px');await page.keyboard.press('Tab');const next=page.locator('#libraryBtn');expect(await next.evaluate(el=>el.matches(':focus-visible')&&getComputedStyle(el).outlineStyle==='solid')).toBe(true);await expect(page.locator('#homeProbe')).toBeVisible();});

test('RC9 open choices use the same graphic size, typography and individual hit areas',async({page})=>{for(const width of [1440,1024,768,390]){await page.setViewportSize({width,height:900});await page.goto('./');const inspect=async selector=>{await page.mouse.move(0,0);const tile=page.locator(selector).first();await expect(tile).toHaveCSS('background-color','rgba(0, 0, 0, 0)');return tile.evaluate(el=>{const box=el.getBoundingClientRect(),art=el.querySelector('.glyph').getBoundingClientRect(),style=getComputedStyle(el),title=getComputedStyle(el.querySelector('strong')),caption=getComputedStyle(el.querySelector('.choice-caption'));return {width:box.width,artWidth:art.width,artHeight:art.height,title:title.fontSize,caption:caption.fontSize,padding:style.padding,border:style.borderTopWidth,background:style.backgroundColor,sideBorder:style.borderLeftWidth,radius:style.borderRadius,titleBeforeArt:el.firstElementChild.classList.contains('choice-copy')};});};const home=await inspect('#skillPath .choice-tile');await expect(page.locator('#skillPath .choice-tile')).toHaveCount(6);await page.locator('#drumBrowseExercises').click();await expect(page.locator('#exerciseLibrary .choice-tile')).toHaveCount(7);const library=await inspect('#exerciseLibrary .choice-tile');expect(Math.abs(home.artHeight-library.artHeight)).toBeLessThan(1);expect(Math.abs(home.artWidth-library.artWidth)).toBeLessThan(1);expect(home.title).toBe(library.title);expect(home.caption).toBe(library.caption);expect(home.padding).toBe(library.padding);expect(home.border).toBe('1px');expect(library.border).toBe(home.border);expect(home.background).toBe(library.background);expect(home.background).toBe('rgba(0, 0, 0, 0)');expect(home.sideBorder).toBe('0px');expect(library.sideBorder).toBe('0px');expect(home.radius).toBe('0px');expect(library.radius).toBe('0px');expect(home.titleBeforeArt&&library.titleBeforeArt).toBe(true);const adaptive=await inspect('#exerciseLibrary [data-mode="adaptive"]');expect(Math.abs(adaptive.artHeight-library.artHeight)).toBeLessThan(1);expect(Math.abs(adaptive.artWidth-library.artWidth)).toBeLessThan(1);await page.locator('#exerciseLibrary [data-mode="morph"]').click();await expect(page.locator('#setup')).toBeVisible();}});

test('open choice matrix has only internal vertical rules on each responsive row',async({page})=>{for(const [width,cols] of [[1440,3],[1024,3],[768,2],[390,2],[320,1]]){await page.setViewportSize({width,height:900});await page.goto('./');for(const section of ['training','library']){await page.locator(section==='training'?'#trainingBtn':'#drumBrowseExercises').click();const rules=await page.locator(section==='training'?'#skillPath .choice-tile':'#exerciseLibrary .choice-tile:not([data-mode="adaptive"])').evaluateAll(els=>els.map(el=>getComputedStyle(el,'::after').display));expect(rules).toHaveLength(6);for(let i=0;i<rules.length;i++){expect(rules[i]==='none').toBe((i+1)%cols===0);}expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width+1);}}});

test('setup surface remains within the viewport in both locales',async({page})=>{for(const width of [390,768,1440]){await page.setViewportSize({width,height:900});await page.goto('./');await page.locator('#libraryBtn').click();await page.locator('[data-free-mode="steady"]').click();for(const locale of ['ru','en']){await page.locator('#'+locale).click();expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width+1);await expect(page.locator('#timeSignature')).toBeVisible();await expect(page.locator('#start')).toBeVisible();}}});

test('choice hover is temporary and restores the open surface',async({page})=>{await page.setViewportSize({width:1440,height:900});await page.goto('./');const tile=page.locator('#skillPath .choice-tile').first();await page.mouse.move(0,0);await expect(tile).toHaveCSS('background-color','rgba(0, 0, 0, 0)');await tile.hover();await expect(tile).toHaveCSS('background-color','rgb(25, 27, 29)');await page.mouse.move(0,0);await expect(tile).toHaveCSS('background-color','rgba(0, 0, 0, 0)');});


test('small screens keep setup navigation, guided stroke labels and sticking dialogs readable',async({page})=>{
 for(const width of [320,390,768]){
  await page.setViewportSize({width,height:844});await page.goto('./');await page.locator('[data-skill="speed"]').click();await page.locator('#beginPlan').click();
  await expect(page.locator('#stageBack')).toHaveText('← К плану занятия');
  const count=page.locator('#strokeCount');await expect(count).toHaveCSS('white-space','nowrap');
  expect(await count.evaluate(e=>e.scrollWidth<=e.clientWidth)).toBe(true);
  await page.locator('#stageBack').click();await page.locator('#trainingBtn').click();await page.locator('#drumBrowseExercises').click();await page.locator('[data-mode="steady"]').click();await expect(page.locator('#stageBack')).toHaveText('← К упражнениям');
  await page.locator('#patternBtn').click();await expect(page.locator('#close')).toBeVisible();
  const close=await page.locator('#close').boundingBox();expect(close.width).toBeGreaterThanOrEqual(40);expect(close.height).toBeGreaterThanOrEqual(40);
  const options=await page.locator('#dialogContent [data-pattern] strong').evaluateAll(els=>els.map(e=>({nowrap:getComputedStyle(e).whiteSpace,width:e.clientWidth,scroll:e.scrollWidth})));expect(options.length).toBe(6);expect(options.every(x=>x.nowrap==='nowrap'&&x.scroll<=x.width+1)).toBe(true);
  expect(await page.locator('#dialogContent').evaluate(e=>e.scrollWidth<=e.clientWidth)).toBe(true);await page.locator('#close').click();
  const nav=await page.locator('#trainingBtn').boundingBox();expect(nav.height).toBeGreaterThanOrEqual(40);expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width+1);
 }
});


test('plan and preparation remain readable in both languages on narrow screens',async({page})=>{for(const width of [320,390,768,1440]){await page.setViewportSize({width,height:900});await page.goto('./');for(const lang of ['ru','en']){await page.locator('#'+lang).click();await page.locator('[data-skill="speed"]').click();await expect(page.locator('.plan-head #planLength')).toBeVisible();await expect(page.locator('.plan-footer #beginPlan')).toBeVisible();await expect(page.locator('#chooseDirection')).toBeHidden();expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width+1);await page.locator('#planBack').click();}await page.locator('#libraryBtn').click();await page.locator('[data-free-mode="steady"]').click();await expect(page.locator('#start')).toBeVisible();expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width+1);}});

test('latency measurement is exposed in calibration but cannot start without a microphone',async({page})=>{await page.setViewportSize({width:320,height:844});await page.goto('./');await page.locator('#labBtn').click();await expect(page.locator('#latencyStatus')).toContainText('Задержка не измерена');await expect(page.locator('#measureLatency')).toBeDisabled();await page.locator('#en').click();await expect(page.locator('#latencyStatus')).toContainText('Latency not measured');expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(321);});

test('bass plan fields have a common height, aligned labels and centred fixed-size chevrons',async({page})=>{
 for(const width of [320,390,768,1024,1440]){
  await page.setViewportSize({width,height:900});await page.goto('/bass.html?instrument=bass5&lang=ru');
  for(const locale of ['ru','en']){
   await page.locator('#'+locale).click();await page.locator('[data-route=hands]').click();
   const selectors=['#planLength','#planPattern','#planSub','.plan-tempo-input'];
   const boxes=await Promise.all(selectors.map(s=>page.locator(s).boundingBox()));
   for(const box of boxes){expect(Math.abs(box.height-42)).toBeLessThan(1);expect(box.x+box.width).toBeLessThanOrEqual(width+1);}
   const select=await page.locator('#planLength').evaluate(el=>{const s=getComputedStyle(el);return {appearance:s.appearance,position:s.backgroundPosition,size:s.backgroundSize};});
   expect(select.appearance).toBe('none');expect(select.position).toContain('50%');expect(select.size).toBe('16px');
   const arrow=await page.locator('#planPattern').evaluate(el=>{const s=getComputedStyle(el,'::after');return {width:s.width,height:s.height,right:s.right,top:s.top};});
   expect(arrow.width).toBe('16px');expect(arrow.height).toBe('16px');expect(arrow.right).toBe('12px');expect(Math.abs(parseFloat(arrow.top)-20)).toBeLessThan(1.1);
   expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width+1);
   await page.locator('#planPattern').click();await expect(page.locator('#overlay')).toBeVisible();await page.keyboard.press('Escape');await expect(page.locator('#overlay')).toBeHidden();await expect(page.locator('#planPattern')).toBeFocused();await page.locator('#planBack').click();
  }
 }
});


test('open free-practice choice rules stop at internal column boundaries',async({page})=>{
 for(const [width,cols] of [[1440,3],[768,3],[390,2]]){
  await page.setViewportSize({width,height:900});await page.goto('/bass.html?instrument=bass5&lang=ru');await page.locator('#libraryBtn').click();
  const read=selector=>page.locator(selector).evaluateAll(nodes=>nodes.map(el=>{const s=getComputedStyle(el,'::after');return {visible:s.display!=='none',top:s.top,bottom:s.bottom,width:s.width};}));
  const modes=await read('#freeModes > .free-mode');expect(modes.length).toBe(6);
  for(const [i,r] of modes.entries()){expect(r.visible).toBe((i+1)%cols!==0&&i!==modes.length-1);if(r.visible){expect(r.top).toBe('10px');expect(r.bottom).toBe('10px');expect(r.width).toBe('1px');}}
  const backing=await read('#freeBacking > .free-backing-choice');const count=width<=760?2:3;
  for(const [i,r] of backing.entries())expect(r.visible).toBe((i+1)%count!==0&&i!==backing.length-1);
 }
});

test('Repett identity and compact controls are available in each workspace',async({page})=>{
 for(const instrument of ['drums','bass4','bass5'])for(const width of [390,1440]){
  await page.setViewportSize({width,height:900});await page.goto(instrument==='drums'?'/?instrument=drums&lang=ru':'/bass.html?instrument='+instrument+'&lang=ru');
  await expect(page).toHaveTitle(/Repett/);await expect(page.locator('#homeLogo .repett-logo')).toBeVisible();
  await expect(page.locator(instrument==='drums'?'#drumBrowseExercises':'#browseExercises')).toHaveClass(/exercise-browse/);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width+1);
  await page.locator('#progressBtn').click();await page.locator('#homeLogo').click();await expect(page.locator('#welcomeTempo')).toBeVisible();
 }
});

test('practice and plan controls share the same baseline and height',async({page})=>{
 for(const width of [390,1440]){
  await page.setViewportSize({width,height:900});await page.goto('/bass.html?instrument=bass5&lang=ru');await page.locator('#libraryBtn').click();
  let boxes=await Promise.all(['#freePreview','#freeStart','[data-free-param=seconds]'].map(id=>page.locator(id).boundingBox()));
  for(const b of boxes)expect(Math.abs(b.height-(width<=800?48:42))).toBeLessThan(1);
  expect(Math.abs(boxes[0].y-boxes[1].y)).toBeLessThan(1);
  if(width===1440)expect(Math.abs(boxes[2].y-boxes[1].y)).toBeLessThan(1);
  await page.goto('/index.html?instrument=drums&lang=ru');await page.locator('[data-skill=speed]').click();
  boxes=await Promise.all(['#planLength','#planPattern','#planSub','#starterTempo'].map(id=>page.locator(id).boundingBox()));
  for(const b of boxes)expect(Math.abs(b.height-42)).toBeLessThan(1);
  if(width===1440)for(const b of boxes)expect(Math.abs(b.y-boxes[0].y)).toBeLessThan(1);
  await page.locator('#starterTempo').click();await expect(page.locator('#starterInput')).toBeVisible();await page.keyboard.press('Escape');
 }
});

// Both instruments must use the same recommendation layout, not merely the same colours.
test('recommended training exposes direction, first exercise and matching launch geometry',async({page})=>{
 for(const width of [390,1440]){
  await page.setViewportSize({width,height:900});const boxes=[];
  for(const instrument of ['drums','bass4','bass5']){
   await page.goto(instrument==='drums'?'/?instrument=drums&lang=ru':'/bass.html?instrument='+instrument+'&lang=ru');
   await expect(page.locator('#homeTitle')).toBeVisible();await expect(page.locator('#homeExerciseName')).toBeVisible();await expect(page.locator('#homeArt')).toBeVisible();
   expect((await page.locator('#homeExerciseName').textContent()).trim().length).toBeGreaterThan(0);
   boxes.push(await page.locator('#welcomeStart').boundingBox());
   await page.locator('#welcomeStart').click();await expect(page.locator('#dailyPlan')).toBeVisible();
  }
  for(const b of boxes){expect(Math.abs(b.width-boxes[0].width)).toBeLessThan(1);expect(Math.abs(b.height-boxes[0].height)).toBeLessThan(1);}
 }
});

test('mobile free-practice and playback controls remain reachable after scrolling',async({page})=>{
 for(const instrument of ['drums','bass5']){
  await page.setViewportSize({width:390,height:600});
  await page.goto(instrument==='drums'?'/?instrument=drums&lang=ru':'/bass.html?instrument=bass5&lang=ru');
  await page.locator('#libraryBtn').click();
  if(instrument==='drums')await page.locator('[data-free-mode=steady]').click();
  const start=page.locator(instrument==='drums'?'#start':'#freeStart'),tempo=page.locator(instrument==='drums'?'#bpm':'#freeBpm');
  await expect(start).toBeInViewport();
  await page.evaluate(()=>window.scrollTo(0,document.documentElement.scrollHeight));
  await expect(start).toBeInViewport();await expect(tempo).toBeInViewport();
  await start.click();await expect(page.locator('#playing')).toBeVisible();
  await expect(page.locator('#pause')).toBeInViewport();await expect(page.locator('#stop')).toBeInViewport();
  await page.evaluate(()=>window.scrollTo(0,document.documentElement.scrollHeight));
  await expect(page.locator('#pause')).toBeInViewport();await expect(page.locator('#stop')).toBeInViewport();
  await page.locator('#stop').click();
 }
});

test('guided preparation uses the same four fields with instrument-specific tempo policy',async({page})=>{
 for(const instrument of ['drums','bass5']){
  await page.setViewportSize({width:1440,height:900});
  await page.goto(instrument==='drums'?'/?instrument=drums&lang=ru':'/bass.html?instrument=bass5&lang=ru');
  await page.locator('#welcomeStart').click();await page.locator('#beginPlan').click();
  for(const id of ['setupTempoLabel','setupModeLabel','setupDurationLabel','setupCountLabel'])await expect(page.locator('.setup-parameters #'+id)).toBeVisible();
  if(instrument==='drums')await expect(page.locator('.setup-parameters #bpm')).toBeDisabled();
  else{await expect(page.locator('.setup-parameters #bpm')).toBeEnabled();await page.locator('#bpm').fill('87');await page.locator('#bpm').press('Tab');await expect(page.locator('#bpm')).toHaveValue('87');}
  expect(await page.locator('.setup-parameters').evaluate(el=>getComputedStyle(el).gridTemplateColumns.split(' ').length)).toBe(4);
  await expect(page.locator('.setup-parameters #durationBtn')).toBeDisabled();
  await expect(page.locator('.setup-parameters #setupCount')).toBeDisabled();
  const score=page.locator(instrument==='drums'?'#staff':'#setupTab');
  expect((await score.boundingBox()).y).toBeLessThan((await page.locator('#bpm').boundingBox()).y);
  await page.setViewportSize({width:390,height:844});
  expect(await page.locator('.setup-parameters').evaluate(el=>getComputedStyle(el).gridTemplateColumns.split(' ').length)).toBe(2);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(391);
 }
});
