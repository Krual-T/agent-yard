import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {scenes,sources,makeTimeline,captionParts} from '../src/story.ts';
import type {TimingFile} from '../src/story.ts';
await mkdir('public/media',{recursive:true});
await writeFile('public/media/story.json',JSON.stringify({scenes:scenes.map(s=>({...s,beats:s.beats.map(b=>({...b,captions:captionParts(b.say)}))})),sources},null,2));
let timing:TimingFile|undefined;try{timing=JSON.parse(await readFile('public/media/timing.json','utf8'));}catch{}
const timeline=makeTimeline(timing);
const stamp=(t:number)=>`${Math.floor(t/60).toString().padStart(2,'0')}:${Math.floor(t%60).toString().padStart(2,'0')}`;
let spec='';try{spec=await readFile('制作规范.md','utf8');}catch{}
await writeFile('public/media/旁白与分镜.md','# 从一次调用，到可控 Agent\n\n'+spec.replace(/^# .*\n/,'')+'\n\n## 分镜与旁白\n\n'+timeline.map((s,i)=>`### ${i+1}. ${s.title}\n\n${stamp(s.start)}–${stamp(s.end)} · ${s.view}\n\n承接：${s.link}\n\n`+s.beats.map((b,j)=>`段落 ${j+1}：${b.say}\n\n`+(b.code?`\x60\x60\x60ts\n${b.code}\n\x60\x60\x60\n\n`:'')+`执行状态：${(b.output??[]).join('；')}\n\n`).join('')).join('\n')+'\n## 来源\n\n'+sources.map(s=>`- [${s.title}](${s.url})：${s.note}`).join('\n'));
console.log(`${scenes.length} scenes, ${scenes.reduce((n,s)=>n+s.beats.length,0)} narration segments.`);
