/** Review the rendered product: typography bounds, subtitles and player controls. */
import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {writeFile} from 'node:fs/promises';
const base=process.env.FILM_URL??'http://127.0.0.1:5202';
const browser=await chromium.launch({executablePath:'/usr/bin/google-chrome',headless:true,args:['--no-sandbox']});
const page=await browser.newPage({viewport:{width:1920,height:1080}});
const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));
try{
 await page.goto(`${base}/?render=1`);await page.waitForFunction(()=>window.film?.ready);
 const timeline=await page.evaluate(()=>window.film.timeline);
 const failures:unknown[]=[];let captions=0,words=0;
 for(const scene of timeline)for(const beat of scene.beats){
  assert.ok(beat.captions.length,`${scene.id} has actual audio timing`);
  assert.equal(beat.captions.map(c=>c.text).join(''),beat.say);
  for(const c of beat.captions){
   captions++;words+=c.words.length;assert.ok(c.start<c.end);assert.ok(c.text.length<=22);assert.ok(c.start>=beat.start-.001&&c.end<=beat.end+.001);
   for(const w of c.words){assert.ok(w.start<=w.end);assert.ok(w.from>=0&&w.to<=c.text.length&&w.from<w.to);}
   await page.evaluate(t=>window.film.seek(t),c.start+.02);
   const bounds=await page.locator('.caption').evaluate(el=>({actual:el.textContent,width:el.scrollWidth,max:el.clientWidth}));
   if(bounds.actual!==c.text||bounds.width>bounds.max+1)failures.push({scene:scene.id,caption:c.text,...bounds});
  }
 }
 assert.deepEqual(failures,[]);
 await page.goto(base);await page.waitForFunction(()=>window.film?.ready);
 await page.locator('#play').click();await page.waitForTimeout(500);
 assert.equal(await page.locator('#play').getAttribute('aria-label'),'暂停');
 assert.ok(Number(await page.locator('#scrubber').inputValue())>0);
 await page.locator('#play').click();await page.keyboard.press('ArrowRight');
 assert.ok(Number(await page.locator('#scrubber').inputValue())>1);
 await page.locator('.chapter-item').nth(19).click();assert.equal(await page.locator('#stage').getAttribute('data-scene'),'sandbox');
 await page.getByRole('button',{name:'调研来源'}).click();assert.ok(await page.locator('#sources').isVisible());
 await page.getByRole('button',{name:'叙事设计'}).click();assert.ok(await page.locator('#story').isVisible());
 await page.screenshot({path:'public/media/frames/player-desktop.jpg',fullPage:true,type:'jpeg',quality:88});
 await page.setViewportSize({width:390,height:844});await page.screenshot({path:'public/media/frames/player-mobile.jpg',fullPage:true,type:'jpeg',quality:88});
 assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'mobile page must fit viewport');
 assert.deepEqual(errors,[]);
 const report={scenes:timeline.length,beats:timeline.reduce((n,s)=>n+s.beats.length,0),captions,wordEvents:words,player:'play/pause, seek, chapters, tabs, mobile width passed',errors};
 await writeFile('public/media/playback-check.json',JSON.stringify(report,null,2));console.log(report);
}finally{await browser.close();}
