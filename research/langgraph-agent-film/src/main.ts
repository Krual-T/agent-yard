import './style.css';
import { makeTimeline, sources, captionParts, chapters } from './story.ts';
import type { TimedScene, TimingFile } from './story.ts';
import { animateCinema, esc, cinemaMarkup } from './visuals.ts';

const params = new URLSearchParams(location.search);
const rendering = params.has('render');
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
let timing: TimingFile | undefined;
try { const response = await fetch('/media/timing.json'); if(response.ok) timing = await response.json(); } catch { /* Silent preview uses text-derived timing. */ }
const timeline = makeTimeline(timing);
const duration = timeline.at(-1)!.end;
let time = 0, playing = false, speed = 1, sceneIndex = -1, beatIndex = -1;
let lastFrame = performance.now();
const audio = new Audio('/media/soundtrack.mp3');
audio.preload = 'metadata';
let hasAudio = !!timing;
const stamp = (n: number) => `${Math.floor(n/60).toString().padStart(2,'0')}:${Math.floor(n%60).toString().padStart(2,'0')}`;
const playIcon = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m8 5 11 7-11 7z" fill="currentColor"/></svg>';
const pauseIcon = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 5h4v14H7zm7 0h4v14h-4z" fill="currentColor"/></svg>';
const backIcon = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 5v14m13-14L9 12l10 7z" fill="none" stroke="currentColor" stroke-width="1.8"/></svg>';
const nextIcon = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M18 5v14M5 5l10 7-10 7z" fill="none" stroke="currentColor" stroke-width="1.8"/></svg>';
const app = document.querySelector<HTMLDivElement>('#app')!;
app.innerHTML = `
<header class="masthead"><a class="wordmark" href="/" aria-label="Agent 演示首页"><span class="brand-mark">a<span>↻</span></span><span>从 LLM 调用到<b>可控 Agent</b></span></a><div class="edition"><span class="status-dot"></span>LangGraph 演示片<span class="edition-rule"></span>逐步演示执行过程</div></header>
<main>
  <section class="film-area" aria-label="交互式动画视频播放器">
    <div class="stage-wrap"><div id="stage" class="stage">
      <div class="world-light"></div><div class="world-floor"></div><div class="world-line"></div><div class="lens-flare"></div><div class="stage-grain"></div>
      <div class="scene-heading"><h1></h1></div>
      <div class="scene-link"></div><div class="previous-plane"></div><div class="shot"></div><div class="phase-rail"></div>
      <div class="caption"><span></span></div>
    </div></div>
    <div class="transport">
      <div class="scrub-wrap"><input id="scrubber" type="range" min="0" max="${duration}" step="0.05" value="0" aria-label="播放进度"/><div id="chapter-ticks"></div></div>
      <div class="transport-row"><div class="transport-left"><button id="play" class="icon-button main-play" aria-label="播放">${playIcon}</button><button id="previous" class="icon-button" aria-label="上一镜头">${backIcon}</button><button id="next" class="icon-button" aria-label="下一镜头">${nextIcon}</button><span class="clock"><span id="current-time">00:00</span><span> / ${stamp(duration)}</span></span><span class="now-playing"></span></div>
      <div class="transport-right"><button id="mute" class="text-button" aria-label="静音">${hasAudio?'旁白 开':'无旁白预演'}</button><label class="speed-control"><span class="sr-only">播放速度</span><select id="speed" aria-label="播放速度"><option value="1">1×</option><option value="1.25">1.25×</option><option value="1.5">1.5×</option><option value="2">2×</option></select></label><button id="fullscreen" class="icon-button" aria-label="全屏"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 4H4v5m11-5h5v5M4 15v5h5m11-5v5h-5" fill="none" stroke="currentColor" stroke-width="1.7"/></svg></button></div></div>
    </div>
  </section>
  <section class="reading-room"><div class="reading-heading"><div><p class="room-kicker">跟着一个简报任务，理解 Agent 的执行过程</p><h2>模型调用、工具执行与生命周期控制。</h2></div><p class="shortcuts"><kbd>空格</kbd> 播放 / 暂停 <span>·</span> <kbd>←</kbd><kbd>→</kbd> 逐步看 <span>·</span> <kbd>F</kbd> 全屏</p></div>
  <nav class="room-tabs" aria-label="演示补充资料"><button class="room-tab active" data-tab="chapters" aria-selected="true">章节与分镜 <span>${timeline.length}</span></button><button class="room-tab" data-tab="story" aria-selected="false">叙事设计</button><button class="room-tab" data-tab="sources" aria-selected="false">调研来源 <span>${sources.length}</span></button><div class="downloads"><a href="/media/旁白与分镜.md" download>旁白与分镜 ↓</a><a href="/media/execution.json" target="_blank">HTTP 执行记录 ↗</a><a id="download-video" href="/media/agent-film.mp4" download hidden>下载 MP4 ↓</a></div></nav>
  <div class="room-pane" id="chapters"><div class="chapter-list">${timeline.map((s,i)=>`<button class="chapter-item" data-scene="${i}"><span class="chapter-num">${String(i+1).padStart(2,'0')}</span><span class="chapter-copy"><b>${esc(s.title)}</b></span><span class="chapter-time">${stamp(s.start)}</span><span class="chapter-play">▷</span></button>`).join('')}</div></div>
  <div class="room-pane" id="story" hidden><div class="story-note"><div><span class="story-small">这支片子的叙事主张</span><h3>先展示任务遇到的问题，<br>再解释新增机制的作用。</h3><p>演示围绕同一份简报展开。需要获取网页信息时加入网络工具，需要生成图表时加入执行环境，需要复用方法时加入 Skill。最后用持续失败的搜索演示生命周期控制。</p></div><ol><li><b>开场先展示完整交付物</b><p>先展示带来源和图表的价格简报，再明确本片主题：从一次调用，到可控 Agent。</p></li><li><b>沿着同一份消息继续执行</b><p>HTTP、工具执行与消息回填逐项展开；后半段让框架接管已经看过的编排职责。</p></li><li><b>镜头跟随当前调用与返回</b><p>用分层空间、共享对象和匹配剪辑连接步骤；代码高亮与运行结果配合展示，字幕使用实际逐词时间。</p></li><li><b>重放故障，展示结束条件</b><p>三次检索失败后，中间件在下一次模型调用之前结束主循环。</p></li></ol></div><div class="boundary-note"><b>技术口径</b><p>Skill 包含知识、指令及可选脚本；sandbox 提供隔离执行环境；子智能体运行自己的模型与工具循环。本片展示它们通过工具接口组合的一种方式，依赖关系取决于具体任务。演示使用固定教学数据；价格与故障均为设定。画面代码是节选，完整可运行例子保存在 examples/。</p></div></div>
  <div class="room-pane" id="sources" hidden><p class="sources-date">2026 年 11 月 19 日核查 · 技术资料优先采用官方文档和论文原文</p><div class="source-list">${sources.map((s,i)=>`<a href="${s.url}" target="_blank" rel="noreferrer"><span>${String(i+1).padStart(2,'0')}</span><div><b>${esc(s.title)}</b><p>${esc(s.note)}</p></div><span>↗</span></a>`).join('')}</div></div>
  </section>
</main><footer class="page-footer"><span>根据任务的问题，选择需要的机制。</span><span>HTML · CSS · TypeScript / 16:9 / 中文旁白</span></footer>`;

const stage = document.querySelector<HTMLDivElement>('#stage')!;
const shot = stage.querySelector<HTMLDivElement>('.shot')!;
const previousPlane=stage.querySelector<HTMLDivElement>('.previous-plane')!;
const caption = stage.querySelector<HTMLDivElement>('.caption')!;
let captionKey = '';
let captionWords: {start:number;end:number;from:number;to:number}[] = [];
stage.querySelector('.phase-rail')!.innerHTML=chapters.map((c,i)=>`<span class="phase-item" data-phase="${i}"><i></i>${c}</span>`).join('');
const $ = <T extends HTMLElement = HTMLElement>(selector:string) => document.querySelector<T>(selector)!;
const scrubber = $<HTMLInputElement>('#scrubber');
$('#chapter-ticks').innerHTML=timeline.slice(1).map(s=>`<span style="left:${s.start/duration*100}%" title="${esc(s.title)}"></span>`).join('');
function drawCaption(scene:TimedScene,bi:number,t:number){
 const beat=scene.beats[bi];
 const timed=beat.captions.find(c=>t>=c.start&&t<c.end);
 let text=timed?.text??'';
 if(!timing&&t>=beat.start&&t<=beat.end){
  const parts=captionParts(beat.say);text=parts[Math.min(parts.length-1,Math.floor((t-beat.start)/(beat.end-beat.start)*parts.length))]??'';
 }
 const key=`${scene.id}:${bi}:${timed?.start??text}`;
 if(key!==captionKey){
  captionKey=key;captionWords=timed?.words??[];
  if(!captionWords.length)caption.innerHTML=`<span>${esc(text)}</span>`;
  else{
   let cursor=0;caption.innerHTML=captionWords.map((w,i)=>{const before=esc(text.slice(cursor,w.from));cursor=w.to;return `${before}<span class="caption-word" data-word="${i}">${esc(text.slice(w.from,w.to))}</span>`;}).join('')+esc(text.slice(cursor));
  }
 }
 caption.querySelectorAll<HTMLElement>('.caption-word').forEach((el,i)=>{el.classList.toggle('spoken',t>=captionWords[i].start-.04);el.classList.toggle('current',t>=captionWords[i].start-.04&&t<captionWords[i].end+.04);});
}
function draw(t:number){
 time=Math.max(0,Math.min(duration,t));
 let si=timeline.findIndex(s=>time<s.end);if(si<0)si=timeline.length-1;
 const scene=timeline[si];const bi=Math.max(0,scene.beats.findLastIndex(b=>time>=b.start));const beat=scene.beats[bi];
 if(si!==sceneIndex){
  const previous=timeline[Math.max(0,si-1)];
  const moving=si>0&&previous.view!==scene.view&&previous.view!=='hero'&&scene.view!=='final';
  previousPlane.innerHTML=moving?cinemaMarkup(previous,previous.beats.at(-1)!):'';
  stage.dataset.transition=moving?'camera':'cut';
  stage.dataset.view=scene.view;stage.dataset.scene=scene.id;
  stage.querySelector('.scene-heading h1')!.textContent=scene.title;
  stage.querySelector('.scene-link')!.textContent=scene.link;
  $('.now-playing').textContent=scene.chapter;
  stage.querySelectorAll<HTMLElement>('.phase-item').forEach((el,i)=>{el.classList.toggle('current',i===scene.stage);el.classList.toggle('done',i<scene.stage);});
  document.querySelectorAll('.chapter-item').forEach((el,i)=>{el.classList.toggle('current',i===si);if(i===si)el.setAttribute('aria-current','true');else el.removeAttribute('aria-current');});
  sceneIndex=si;beatIndex=-1;
 }
 if(bi!==beatIndex){shot.innerHTML=cinemaMarkup(scene,beat);stage.dataset.action=beat.action??'';beatIndex=bi;}
 const elapsed=Math.max(0,time-beat.start);const progress=elapsed/(beat.end-beat.start);
 const cut=reduced?1:Math.min(1,Math.max(0,(time-scene.start)/.55));
 const eased=1-Math.pow(1-cut,3);stage.style.setProperty('--cut',String(eased));
 previousPlane.style.display=cut>=1?'none':'';
 animateCinema(shot,scene,beat,time,progress,reduced);
 drawCaption(scene,bi,time);
 scrubber.value=String(time);scrubber.style.setProperty('--progress',`${time/duration*100}%`);$('#current-time').textContent=stamp(time);
}
function scaleStage(){
  const wrap=$('.stage-wrap');
  stage.style.transform=`scale(${wrap.clientWidth/1600})`;
}
new ResizeObserver(scaleStage).observe($('.stage-wrap'));
function setPlaying(value:boolean){
  playing=value;lastFrame=performance.now();
  $('#play').innerHTML=playing?pauseIcon:playIcon;
  $('#play').setAttribute('aria-label',playing?'暂停':'播放');
  if(hasAudio){
    if(playing){audio.currentTime=Math.min(time,Math.max(0,(audio.duration||duration)-.05));audio.playbackRate=speed;audio.play().catch(()=>{setPlaying(false);$('#mute').textContent='点击播放以启用旁白';});}
    else audio.pause();
  }
}
function seek(t:number){draw(t);if(hasAudio&&!rendering)audio.currentTime=time;}
function frame(now:number){
  if(playing){
    draw(hasAudio?audio.currentTime:time+(now-lastFrame)/1000*speed);
    if(time>=duration-.04)setPlaying(false);
  }
  lastFrame=now;
  if(!rendering)requestAnimationFrame(frame);
}
$('#play').addEventListener('click',()=>{if(time>=duration-.05)seek(0);setPlaying(!playing);});
$('#previous').addEventListener('click',()=>seek(timeline[Math.max(0,sceneIndex-1)].start));
$('#next').addEventListener('click',()=>seek(timeline[Math.min(timeline.length-1,sceneIndex+1)].start));
scrubber.addEventListener('input',()=>seek(Number(scrubber.value)));
$('#mute').addEventListener('click',()=>{audio.muted=!audio.muted;$('#mute').textContent=hasAudio?`旁白 ${audio.muted?'关':'开'}`:'无旁白预演';});
$<HTMLSelectElement>('#speed').addEventListener('change',e=>{speed=Number((e.target as HTMLSelectElement).value);audio.playbackRate=speed;});
async function fullscreen(){
  if(document.fullscreenElement)await document.exitFullscreen();
  else await $('.film-area').requestFullscreen();
}
$('#fullscreen').addEventListener('click',()=>void fullscreen());
document.querySelectorAll<HTMLElement>('.chapter-item').forEach(el=>el.addEventListener('click',()=>{seek(timeline[Number(el.dataset.scene)].start);$('.film-area').scrollIntoView({behavior:reduced?'instant':'smooth',block:'start'});}));
document.querySelectorAll<HTMLElement>('.room-tab').forEach(el=>el.addEventListener('click',()=>{
  document.querySelectorAll<HTMLElement>('.room-tab').forEach(b=>{b.classList.toggle('active',b===el);b.setAttribute('aria-selected',String(b===el));});
  document.querySelectorAll<HTMLElement>('.room-pane').forEach(p=>p.hidden=p.id!==el.dataset.tab);
}));
document.addEventListener('keydown',e=>{
  if(e.target instanceof HTMLInputElement || e.target instanceof HTMLSelectElement || e.target instanceof HTMLTextAreaElement)return;
  if(e.code==='Space'){e.preventDefault();setPlaying(!playing);}
  if(e.code==='ArrowRight'){e.preventDefault();const steps=timeline.flatMap(s=>s.beats.map(b=>b.start));seek(steps.find(t=>t>time+.2)??duration-.1);}
  if(e.code==='ArrowLeft'){e.preventDefault();const steps=timeline.flatMap(s=>s.beats.map(b=>b.start));seek(steps.findLast(t=>t<time-.2)??0);}
  if(e.code==='KeyF')void fullscreen();
});
audio.addEventListener('ended',()=>{draw(duration);setPlaying(false);});
audio.addEventListener('error',()=>{hasAudio=false;$('#mute').textContent='无旁白预演';});
fetch('/media/agent-film.mp4',{method:'HEAD'}).then(r=>{if(r.ok&&r.headers.get('content-type')?.includes('video'))$('#download-video').hidden=false;}).catch(()=>{});
if(rendering)document.body.classList.add('rendering');
draw(Number(params.get('t'))||0);scaleStage();
if(!rendering)requestAnimationFrame(frame);
declare global { interface Window { film: { seek:(time:number)=>void; duration:number; timeline:TimedScene[]; ready:boolean; }; } }
window.film={seek:draw,duration,timeline,ready:true};
