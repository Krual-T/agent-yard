/** HTML/CSS is the frame renderer. Playwright runs a dedicated export process,
 * separate from any user browser. No credentials, external pages, or real LLMs. */
import { chromium } from 'playwright';
import { mkdir, writeFile, access } from 'node:fs/promises';
import { spawn, execFileSync } from 'node:child_process';
import { once } from 'node:events';
import { resolve } from 'node:path';
import type { TimedScene } from '../src/story.ts';

const preview = process.argv.includes('--preview');
const fps = 24;
const target = resolve(process.env.FILM_OUTPUT ?? 'public/media');
const base = process.env.FILM_URL ?? 'http://127.0.0.1:5200';
const browserPath = process.env.FILM_CHROME ?? '/usr/bin/google-chrome';
await mkdir(`${target}/frames`,{recursive:true});
const ffmpeg = process.env.FILM_FFMPEG ?? execFileSync('uv',[
  'run','--offline','--no-project','--with','imageio-ffmpeg==0.8.0','python','-c',
  'import imageio_ffmpeg;print(imageio_ffmpeg.get_ffmpeg_exe())'
],{encoding:'utf8'}).trim();
const browser=await chromium.launch({executablePath:browserPath,headless:true,args:['--no-sandbox','--disable-dev-shm-usage','--font-render-hinting=none']});
const context=await browser.newContext({viewport:{width:1920,height:1080},deviceScaleFactor:1});
const initial=await context.newPage();
const errors:string[]=[];
initial.on('pageerror',e=>errors.push(e.message));
await initial.goto(`${base}/?render=1`);
await initial.waitForFunction(()=>window.film?.ready);
await initial.evaluate(()=>document.fonts.ready);
const timeline=await initial.evaluate(()=>window.film.timeline);
const duration=await initial.evaluate(()=>window.film.duration);
await writeFile(`${target}/render-timeline.json`,JSON.stringify({width:1920,height:1080,fps,duration,scenes:timeline.map(s=>({id:s.id,start:s.start,end:s.end}))},null,2));

if(preview){
  const overflows:unknown[]=[];
  for(const s of timeline){
    for(const beat of [0,s.beats.length-1]){
      const t=s.beats[beat].start+Math.min(3,(s.beats[beat].end-s.beats[beat].start)/2);
      await initial.evaluate(t=>window.film.seek(t),t);
      await initial.screenshot({path:`${target}/frames/${s.id}-${beat}.jpg`,type:'jpeg',quality:92});
      const clipped=await initial.evaluate(()=>Array.from(document.querySelectorAll<HTMLElement>('.code-line')).filter(el=>{const r=document.createRange();r.selectNodeContents(el);const bounds=r.getBoundingClientRect();return bounds.width>0&&bounds.right>document.querySelector('.code-panel')!.getBoundingClientRect().right-12;}).map(el=>el.textContent));
      if(clipped.length)overflows.push({scene:s.id,lines:clipped});
    }
    console.log(`preview ${s.id}`);
  }
  // Check text bounds against actual layout rather than matching implementation.
  console.log(JSON.stringify({errors,overflows}));
}else{
  await initial.close();
  let next=0;
  const renderScene=async(s:TimedScene,worker:number)=>{
    const output=`${target}/scene-${s.id}.mp4`;
    if(process.argv.includes('--resume')){
      try{await access(output);console.log(`resume ${s.id}`);return;}catch{}
    }
    const page=await context.newPage();
    page.on('pageerror',e=>errors.push(`${s.id}: ${e.message}`));
    await page.goto(`${base}/?render=1`);
    await page.waitForFunction(()=>window.film?.ready);
    await page.evaluate(()=>document.fonts.ready);
    const proc=spawn(ffmpeg,['-y','-v','error','-f','image2pipe','-vcodec','mjpeg','-framerate',String(fps),'-i','pipe:0','-an','-c:v','libx264','-threads','2','-preset','veryfast','-crf','19','-pix_fmt','yuv420p',output],{stdio:['pipe','ignore','pipe']});
    let log='';proc.stderr.on('data',d=>log+=String(d));
    const start=Math.round(s.start*fps),end=Math.round(s.end*fps);
    for(let n=start;n<end;n++){
      await page.evaluate(t=>window.film.seek(t),(n+.01)/fps);
      const frame=await page.screenshot({type:'jpeg',quality:90});
      if(!proc.stdin.write(frame))await once(proc.stdin,'drain');
      if((n-start)%(fps*15)===0)console.log(`render ${s.id} · ${Math.floor((n-start)/fps)}/${Math.ceil(s.end-s.start)}s · worker ${worker}`);
    }
    proc.stdin.end();
    const [code]=await once(proc,'close');
    if(code!==0)throw new Error(`ffmpeg ${s.id}: ${log}`);
    await page.close();
    console.log(`done ${s.id}`);
  };
  await Promise.all(Array.from({length:3},async(_,i)=>{
    while(next<timeline.length){const scene=timeline[next++];await renderScene(scene,i+1);}
  }));
  if(errors.length)throw new Error(errors.join('\n'));
  const listing=timeline.map(s=>`file '${target}/scene-${s.id}.mp4'`).join('\n');
  await writeFile(`${target}/segments.txt`,listing);
  let meta=';FFMETADATA1\ntitle=从 LLM 调用到可控 Agent\n';
  for(const s of timeline)meta+=`[CHAPTER]\nTIMEBASE=1/1000\nSTART=${Math.round(s.start*1000)}\nEND=${Math.round(s.end*1000)}\ntitle=${s.title}\n`;
  await writeFile(`${target}/chapters.ffmeta`,meta);
  execFileSync(ffmpeg,['-y','-v','error','-f','concat','-safe','0','-i',`${target}/segments.txt`,'-i',resolve('public/media/narration.mp3'),'-i',`${target}/chapters.ffmeta`,'-map','0:v','-map','1:a','-map_metadata','2','-map_chapters','2','-c:v','copy','-c:a','aac','-b:a','160k','-ar','48000','-movflags','+faststart','-shortest',`${target}/agent-film.mp4`]);
  console.log(`Film ready: ${target}/agent-film.mp4`);
}
await browser.close();
if(errors.length)throw new Error(errors.join('\n'));
