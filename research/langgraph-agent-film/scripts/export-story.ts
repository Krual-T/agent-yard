import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { scenes, sources, makeTimeline, captionParts } from '../src/story.ts';
import type { TimingFile } from '../src/story.ts';

const motion:Record<string,string>={
  hook:'保留模型与搜索工具，用返回路径交代重复检索。',
  call:'左侧模型与请求，右侧显示六行以内的调用代码。',
  tool:'沿用左右分栏，第二段把工具描述替换为调用请求。',
  dispatch:'切为横向机制图，区分模型选择与程序执行。',
  feedback:'切回代码分栏，先回填结果，再展示下一次调用。',
  loop:'保持模型和工具位置，随旁白逐段替换循环代码。',
  burden:'切到横向机制图，在返回路径末端显示中断。',
  graph:'模型和工具保持原位，外框在 1.2 秒内展开。',
  framework:'沿用代码分栏，保留模型与工具的视觉对应。',
  search:'切到横向调用路径，下面只显示三个页面入口。',
  fetch:'切到三个并列价格页，第二段提出图表要求。',
  compute:'用数据与代码执行两个对象说明新需求。',
  sandbox:'恢复横向循环，在 execute 周围展开执行边界。',
  'skill-problem':'三个并列文件表示需要重复说明的要求。',
  skill:'先显示读取 Skill，再出现 execute。',
  context:'四行卡片依次错位进入，保留完整标签。',
  subagent:'保留主 Agent，在右侧展开子 Agent 的独立循环。',
  composition:'切为一行调用关系，显示五个对象的组合。',
  runaway:'三个失败次数同时可见，第二段提出运行上限。',
  lifecycle:'把检查节点放在下一次模型调用之前。',
  middleware:'切回代码分栏，左下节点由搜索替换为结束。',
  replay:'三个次数沿用故障镜头的位置，第三次连接结束。',
  close:'先显示三项任务能力，再切到生命周期控制。'
};

await mkdir('public/media',{recursive:true});
await writeFile('public/media/story.json',JSON.stringify({scenes:scenes.map(s=>({...s,beats:s.beats.map(b=>({...b,captions:captionParts(b.say)}))})),sources},null,2));
let timing:TimingFile|undefined;
try{timing=JSON.parse(await readFile('public/media/timing.json','utf8'));}catch{}
const timeline=makeTimeline(timing);
const stamp=(t:number)=>`${Math.floor(t/60).toString().padStart(2,'0')}:${Math.floor(t%60).toString().padStart(2,'0')}`;
const layouts={statement:'问题镜头：居中主标题与一个机制图',mechanism:'机制镜头：左对齐主标题与横向机制图',code:'代码镜头：左侧机制图、右侧代码'};
const spec=await readFile('制作规范.md','utf8');
const script='# 从 LLM 调用到可控 Agent\n\n'+spec.replace(/^# .*\n/,'')+
  '\n\n## 逐镜分镜与旁白\n\n代码画面为节选；完整执行逻辑见 examples/。字幕按短句长度分配到实测音频时长，未做逐词对齐。\n\n'+
  timeline.map((s,i)=>`### ${String(i+1).padStart(2,'0')} ${s.title}\n\n`+
    `时间：${stamp(s.start)}–${stamp(s.end)}，${(s.end-s.start).toFixed(1)} 秒。\n\n`+
    `布局：${layouts[s.frame.layout]}。\n\n动作：${motion[s.id]}\n\n`+
    s.beats.map((b,j)=>`段落 ${j+1}（${stamp(b.start)}）\n\n旁白：${b.say}`+
      (s.frame.codes[j]?`\n\n画面代码节选：\n\n\x60\x60\x60ts\n${s.frame.codes[j]}\n\x60\x60\x60`:'')).join('\n\n')).join('\n\n')+
  '\n\n## 调研来源\n\n'+sources.map(s=>`- [${s.title}](${s.url})：${s.note}`).join('\n')+'\n';
await writeFile('public/media/旁白与分镜.md',script);
console.log(`${scenes.length} scenes, ${scenes.reduce((n,s)=>n+s.beats.length,0)} voice segments exported.`);
