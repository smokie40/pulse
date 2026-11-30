import {test,expect} from '@playwright/test';
import {writeFileSync,mkdirSync} from 'node:fs';
const dir='test-results/screen-audit';
async function capture(page,name,selector,width){
 const visible=page.locator(selector);
 await expect(visible).toBeVisible();
 const duplicates=await page.evaluate(()=>{const ids=[...document.querySelectorAll('[id]')].map(e=>e.id);return ids.filter((id,i)=>ids.indexOf(id)!==i);});
 await page.screenshot({path:dir+'/'+name+'-'+width+'.png',fullPage:true,animations:'disabled'});
 mkdirSync(dir,{recursive:true});
 const geometry=await page.evaluate(()=>({viewport:{width:innerWidth,height:innerHeight},documentWidth:document.documentElement.scrollWidth,overflowElements:[...document.querySelectorAll('body *')].filter(e=>e.getClientRects().length&&!e.closest('[hidden]')).map(e=>{const r=e.getBoundingClientRect(),s=getComputedStyle(e);return {tag:e.tagName,id:e.id||null,classes:String(e.className?.baseVal??e.className),left:r.left,right:r.right,width:r.width,scrollWidth:e.scrollWidth,clientWidth:e.clientWidth,visibility:s.visibility,overflowX:s.overflowX,text:(e.childElementCount===0?e.textContent:'').trim().slice(0,100)};}).filter(e=>e.right>innerWidth+1||e.left< -1||e.scrollWidth>e.clientWidth+2).slice(0,150),controls:[...document.querySelectorAll('button,select,input,a[href]')].filter(e=>e.getClientRects().length&&!e.closest('[hidden]')).map(e=>{const r=e.getBoundingClientRect(),s=getComputedStyle(e);return {id:e.id||null,text:(e.getAttribute('aria-label')||e.textContent||'').trim().slice(0,100),x:r.x,y:r.y,width:r.width,height:r.height,disabled:!!e.disabled,overflow:e.scrollWidth>e.clientWidth+2,display:s.display};})}));
 writeFileSync(dir+'/'+name+'-'+width+'.json',JSON.stringify(geometry,null,2));
 expect.soft(geometry.documentWidth,name+' horizontal overflow: '+JSON.stringify(geometry.overflowElements.slice(0,12))).toBeLessThanOrEqual(width+1);
 expect.soft(duplicates,name+' duplicate IDs').toEqual([]);
}
for(const [instrument,width,lang] of [...['bass4','bass5','drums'].flatMap(i=>[390,1440].map(w=>[i,w,'ru'])),['bass5',1440,'en'],['drums',390,'en'],['bass5',390,'en'],['drums',1440,'en']]){
 test('screen audit '+instrument+' '+width+' '+lang,async({page})=>{
  test.setTimeout(150000);
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.setViewportSize({width,height:900});
  await page.goto((instrument==='drums'?'/?instrument=drums':'/bass.html?instrument='+instrument)+'&lang='+lang);
  const shot=(name,selector)=>capture(page,instrument+'-'+lang+'-'+name,selector,width);
  await shot('training','#training');
  if(instrument==='drums'){
   await page.locator('#welcomeStart').click();await shot('plan','#dailyPlan');
   await page.locator('#beginPlan').click();await shot('guided-preparation','#setup');await page.locator('#stageBack').click();
   await page.locator('#trainingBtn').click();await page.locator('#drumBrowseExercises').click();await shot('library','#library');
   await page.locator('[data-mode=steady]').click();await shot('exercise','#setup');
   await page.locator('#libraryBtn').click();await shot('free','#setup');await page.locator('#stickingGuide').click();await shot('free-sticking','#setup');
   await page.locator('#soundBtn').click();await shot('sound','#overlay');await page.locator('#close').click();
   await page.locator('#settingsBtn').click();await shot('settings','#overlay');await page.locator('#close').click();
   await page.locator('#bpm').fill('240');await page.locator('#bpm').press('Tab');await page.locator('#start').click();await expect(page.locator('#playing')).toBeVisible({timeout:60000});
   await page.waitForTimeout(3000);await shot('live','#playing');await page.locator('#stop').click();await shot('results','#results');
   await page.locator('#progressBtn').click();await shot('progress','#progress');
   await page.locator('#labBtn').click();await shot('calibration','#lab');
  }else{
   await page.locator('[data-route=metal]').click();await shot('plan','#dailyPlan');
   await page.locator('#planPattern').click();await shot('focus-picker','#overlay');await page.locator('#close').click();
   await page.locator('#beginPlan').click();await shot('guided-preparation','#setup');await page.locator('#stageBack').click();
   await page.locator('#trainingBtn').click();await page.locator('#browseExercises').click();await page.locator('[data-catalog-group=metal]').click();await shot('catalog','#library');
   await page.locator('[data-exercise=gallop]').click();await shot('exercise','#setup');
   await page.locator('#soundBtn').click();await shot('sound','#overlay');await page.locator('#close').click();
   await page.locator('#patternBtn').click();await shot('exercise-picker','#overlay');await page.locator('#close').click();
   await page.locator('#bpm').fill('240');await page.locator('#bpm').press('Tab');await page.locator('#start').click();
   await expect(page.locator('#liveTab .active').first()).toBeVisible({timeout:10000});await page.waitForTimeout(2000);await shot('exercise-live','#playing');
   await page.locator('#stop').click();await expect(page.locator('#results')).toBeVisible();await page.locator('[data-rating=clean]').click();await shot('exercise-results','#results');
   await page.locator('#libraryBtn').click();await shot('free','#free');await page.locator('[data-free-backing=double-kick]').click();await shot('free-backing','#free');
   await page.locator('#settingsBtn').click();await shot('free-settings','#overlay');await page.locator('#close').click();
   await page.locator('[data-free-param=countIn]').click();await page.locator('[data-free-value="0"]').click();await page.locator('#freeStart').click();await expect(page.locator('#liveTab .pulse-dot.active')).toBeVisible();await page.waitForTimeout(2000);await shot('free-live-with-drums','#playing');
   await page.locator('#stop').click();await shot('free-results','#results');
   await page.locator('#back').click();await page.locator('#freePattern').click();await page.locator('[data-free-group=metal]').click();await shot('free-pattern-picker','#overlay');
   await page.locator('[data-free-exercise=gallop]').click();await shot('free-pattern','#free');
   await page.locator('[data-free-backing=double-kick]').click();await shot('free-ensemble','#free');
   await page.locator('#freeStart').click();await expect(page.locator('#liveTab .cell.active').first()).toBeVisible({timeout:60000});await shot('free-pattern-live','#playing');
   await page.waitForTimeout(1500);await page.locator('#stop').click();await shot('free-pattern-results','#results');
   await page.locator('#progressBtn').click();await shot('progress','#progress');
  }
  expect(errors).toEqual([]);
 });
}

/* Fast responsive coverage complements the complete musical journey above. */
for(const instrument of ['drums','bass4','bass5'])for(const lang of ['ru','en'])for(const width of [320,390,768,1024,1280,1440,1920]){
 test('responsive audit '+instrument+' '+lang+' '+width,async({page})=>{
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.setViewportSize({width,height:width===320?568:width===390?844:900});
  await page.goto((instrument==='drums'?'/?instrument=drums':'/bass.html?instrument='+instrument)+'&lang='+lang);
  const shot=(name,selector)=>capture(page,'responsive-'+instrument+'-'+lang+'-'+name,selector,width);
  await shot('training','#training');
  if(width<=800){
   const controls=await page.locator('#homeLogo,#instrumentDrums,#instrumentBass,#bassStrings,#trainingBtn,#libraryBtn,#progressBtn,.top .icon-btn').evaluateAll(els=>els.filter(e=>e.getClientRects().length&&!e.closest('[hidden]')).map(e=>({id:e.id,w:e.getBoundingClientRect().width,h:e.getBoundingClientRect().height})));
   for(const c of controls){expect.soft(c.w,c.id+' width').toBeGreaterThanOrEqual(44);expect.soft(c.h,c.id+' height').toBeGreaterThanOrEqual(44);}
   if(instrument!=='drums'){
    const a=await page.locator('.instrument-segments').boundingBox(),b=await page.locator('#bassStrings').boundingBox();
    expect.soft(Math.abs(a.height-b.height),'string selector / instrument switch parity').toBeLessThan(1);
   }
  }
  await page.locator('#libraryBtn').click();await shot('free',instrument==='drums'?'#setup':'#free');
  await page.locator('#progressBtn').click();await shot('progress','#progress');
  await page.locator('#homeLogo').click();await expect(page.locator('#welcomeTempo')).toBeVisible();
  expect(errors).toEqual([]);
 });
}

/* Low-height windows: landscape phones and the effective 720x450 CSS
   viewport of a 1440x900 desktop at 200% browser zoom. */
for(const instrument of ['drums','bass4','bass5'])for(const lang of ['ru','en'])for(const [width,height] of [[568,320],[844,390],[720,450]]){
 test('short window audit '+instrument+' '+lang+' '+width+'x'+height,async({page})=>{
  test.setTimeout(60000);
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.setViewportSize({width,height});await page.goto((instrument==='drums'?'/?instrument=drums':'/bass.html?instrument='+instrument)+'&lang='+lang);
  const shot=(name,selector)=>capture(page,'short-'+instrument+'-'+lang+'-'+height+'-'+name,selector,width);
  await shot('training','#training');
  await page.locator('#libraryBtn').click();
  const free=instrument==='drums'?'#setup':'#free',start=page.locator(instrument==='drums'?'#start':'#freeStart'),tempo=page.locator(instrument==='drums'?'#bpm':'#freeBpm');
  await shot('free',free);await expect(start).toBeInViewport({ratio:1});
  await page.evaluate(()=>window.scrollTo(0,document.documentElement.scrollHeight));
  await expect(start).toBeInViewport({ratio:1});await expect(tempo).toBeInViewport({ratio:1});
  await shot('free-scrolled',free);
  await page.locator('#soundBtn').click();
  await expect(page.locator('#close')).toBeInViewport({ratio:1});
  expect(await page.locator('.shell').evaluate(el=>el.inert)).toBe(true);
  await shot('sound','#overlay');
  await page.locator('.dialog').evaluate(el=>el.scrollTop=el.scrollHeight);
  await expect(page.locator('#close')).toBeInViewport({ratio:1});
  await page.keyboard.press('Escape');await expect(page.locator('#overlay')).toBeHidden();
  expect(await page.locator('.shell').evaluate(el=>el.inert)).toBe(false);
  await expect(page.locator('#soundBtn')).toBeFocused();
  // A full-page screenshot alone cannot reveal fixed-dock occlusion.
  if(instrument==='drums'){await page.locator('#setupCount').click();await page.locator('[data-count-in="2"]').click();}else{await page.locator('[data-free-param=countIn]').click();await page.locator('[data-free-value="2"]').click();}
  await start.click();await expect(page.locator('#playing')).toBeVisible({timeout:60000});
  await expect(page.locator('#pause')).toBeInViewport({ratio:1});await expect(page.locator('#stop')).toBeInViewport({ratio:1});
  const cue=page.locator(instrument==='drums'?'#countdown':'#countIn');
  await expect(cue).toBeVisible();
  const cuePath=dir+'/short-'+instrument+'-'+lang+'-'+height+'-count-in-viewport-'+width;
  await page.screenshot({path:cuePath+'.png',animations:'disabled'});
  const cueGeometry=await cue.evaluate(el=>{const r=el.getBoundingClientRect(),dock=document.querySelector('#playing .play-actions').getBoundingClientRect();const hit=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);return {cue:r.toJSON(),dock:dock.toJSON(),viewport:{width:innerWidth,height:innerHeight},minHeight:getComputedStyle(el).minHeight,unobscured:r.bottom<=dock.top+1&&(hit===el||el.contains(hit))};});
  writeFileSync(cuePath+'.json',JSON.stringify(cueGeometry,null,2));
  await expect(cue).toBeInViewport({ratio:1});
  expect(cueGeometry.unobscured,'count-in must not be covered by transport: '+JSON.stringify(cueGeometry)).toBe(true);
  await expect(cue).toBeHidden({timeout:20000});
  await shot('playing','#playing');
  const livePath=dir+'/short-'+instrument+'-'+lang+'-'+height+'-playing-viewport-'+width;
  await page.screenshot({path:livePath+'.png',animations:'disabled'});
  const pulse=page.locator(instrument==='drums'?'#liveStaff .pulse-grid':'#liveTab .free-live-grid');
  await expect(pulse).toBeVisible();
  const liveGeometry=await pulse.evaluate(el=>{
   const r=el.getBoundingClientRect(),dock=document.querySelector('#playing .play-actions').getBoundingClientRect();
   return {pulse:r.toJSON(),dock:dock.toJSON(),viewport:{width:innerWidth,height:innerHeight},unobscured:r.top>=-1&&r.bottom<=dock.top+1};
  });
  writeFileSync(livePath+'.json',JSON.stringify(liveGeometry,null,2));
  expect(liveGeometry.unobscured,'pulse must remain above transport: '+JSON.stringify(liveGeometry)).toBe(true);
  await page.evaluate(()=>window.scrollTo(0,document.documentElement.scrollHeight));
  await expect(page.locator('#pause')).toBeInViewport({ratio:1});await expect(page.locator('#stop')).toBeInViewport({ratio:1});
  await page.locator('#stop').click();await expect(page.locator('#playing')).toBeHidden();
  await page.locator('#progressBtn').click();await shot('progress','#progress');
  expect(errors).toEqual([]);
 });
}
