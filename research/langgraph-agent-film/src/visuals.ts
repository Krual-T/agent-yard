import type { Kind } from './story.ts';
export const esc=(s:string)=>s.replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]!));
const C={ink:'#203455',blue:'#3666e8',line:'#d5ddea',paper:'#f4f7fc',red:'#ca594c',white:'#fff'};
const text=(x:number,y:number,s:string,size=44,color=C.ink,extra='')=>`<text x="${x}" y="${y}" text-anchor="middle" font-size="${size}" fill="${color}" ${extra}>${esc(s)}</text>`;
const rect=(x:number,y:number,w:number,h:number,stroke=C.line,fill=C.white,r=24)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}" stroke="${stroke}" stroke-width="3"/>`;
const path=(d:string,color=C.line)=>`<path d="${d}" fill="none" stroke="${color}" stroke-width="4" stroke-linecap="round"/>`;
const wire=(d:string,phase=0)=>`${path(d)}<path class="wire" data-phase="${phase}" d="${d}" pathLength="1" fill="none" stroke="${C.blue}" stroke-width="5" stroke-linecap="round"/><circle class="flow-dot" data-phase="${phase}" r="9" fill="${C.blue}"/>`;
const node=(x:number,y:number,label='模型',radius=88)=>`<circle cx="${x}" cy="${y}" r="${radius}" fill="#edf2ff" stroke="${C.blue}" stroke-width="3"/>${text(x,y+15,label,44,C.blue)}`;
const tool=(x:number,y:number,label='工具',w=280)=>rect(x-w/2,y-75,w,150,C.blue)+text(x,y+15,label,44,C.blue);
const loop=(label='工具',phase=0)=>wire('M448 240 H860',0)+wire('M1000 315 C1000 530 130 530 292 296',1)+node(360,240)+tool(1000,240,label);
const mini=(label='工具')=>wire('M265 193 V292',0)+wire('M385 365 C530 365 530 105 337 105',1)+node(265,105,'模型',86)+tool(265,365,label,260);
const paper=(x:number,y:number,label:string)=>rect(x,y,255,240)+text(x+127,y+84,label,40)+[0,1,2].map(i=>path(`M${x+42} ${y+126+i*34}h${i===2?100:170}`)).join('');
const file=(x:number,y:number,label:string)=>`<path d="M${x} ${y}h170l50 50v180H${x}z" fill="white" stroke="${C.line}" stroke-width="3"/>${text(x+110,y+135,label,40)}`;

function figure(kind:Kind,b:number,code:boolean):string{
  if(code){
    if(kind==='call')return wire('M265 193 V292',0)+node(265,105,'模型',86)+tool(265,365,b?'回复':'请求',260);
    if(kind==='tool')return mini(b?'调用请求':'工具描述');
    if(kind==='feedback')return mini(b?'再次调用':'工具结果');
    if(kind==='loop')return mini('工具');
    if(kind==='graph')return `<g class="grow-boundary" data-origin="310 250"><rect x="71" y="-1" width="478" height="500" rx="35" fill="none" stroke="#abbfe9" stroke-width="3"/></g>${mini('工具')}`;
    if(kind==='framework')return mini('网络工具');
    if(kind==='middleware')return wire('M265 215 V292',b?2:0)+(b?'':wire('M395 365 C536 365 536 127 405 127',1))+
      rect(120,39,290,174,C.blue)+text(265,112,'beforeModel',39,C.blue)+text(265,170,b?'≥ 3':'< 3',47,C.blue)+tool(265,365,b?'结束':'搜索',260);
    return mini();
  }
  switch(kind){
    case 'hook':return loop('搜索')+text(685,150,'↻',105,C.blue)+text(685,505,b?'仍未交付':'重复检索',45,C.red);
    case 'dispatch':return wire('M448 240 H860',0)+node(360,240)+tool(1000,240,'搜索函数')+text(360,425,'选择工具',44)+text(1000,425,'执行函数',44);
    case 'burden':return wire('M448 240 H860',0)+node(360,240)+tool(1000,240,'工具')+path('M1000 315 C1000 510 720 510 720 390')+text(720,385,b?'恢复状态':'运行中断',54,b?C.blue:C.red);
    case 'search':return wire('M448 200 H860',0)+node(360,200)+tool(1000,200,'web_search',330)+
      [0,1,2].map(i=>rect(665+i*195,372,160,108)+text(745+i*195,442,['A','B','C'][i],45)).join('');
    case 'fetch':return ['A','B','C'].map((v,i)=>rect(165+i*390,85,330,320)+text(330+i*390,175,v,57,C.blue)+text(330+i*390,293,`$${[120,90,150][i]}`,67)+
      (b===0?text(330+i*390,465,'原文',42):'')).join('')+(b?text(720,475,'还需要生成对比图',48,C.blue):'');
    case 'compute-problem':return paper(230,100,'价格数据')+wire('M485 220 H850',0)+rect(850,100,350,240,b?C.blue:C.line)+text(1025,240,b?'sandbox':'运行代码',50,b?C.blue:C.ink);
    case 'sandbox':return `<g class="grow-boundary" data-origin="1000 240">${rect(770,30,465,435,'#9bb3e9','#edf2ff',36)}</g>`+wire('M448 240 H860',0)+wire('M1000 315 C1000 530 130 530 292 296',1)+
      node(360,240)+text(1000,103,'sandbox',48,C.blue)+tool(1000,240,'execute')+text(1000,414,'chart.svg',44,C.blue);
    case 'skill-problem':return [0,1,2].map(i=>`<g transform="translate(${i*330} 0)">${paper(230,95,i===0?'引用格式':i===1?'价格口径':'绘图方法')}</g>`).join('')+
      text(720,478,b?'保存为 Skill':'每次重新说明',49,b?C.blue:C.ink);
    case 'skill':return paper(240,80,'SKILL.md')+wire('M495 200 H930',0)+node(1018,200)+
      (b?wire('M1018 288 V376',1)+rect(833,376,370,135,C.blue)+text(1018,458,'execute',48,C.blue):text(720,401,'read_file',51,C.blue));
    case 'context':return rect(170,20,1100,500)+
      ['用户目标','网页原文','检索记录','重试记录'].map((label,i)=>`<g class="context-page" data-stack="${i}">${rect(265+i*18,55+i*110,810,95,i===0?C.blue:C.line)}${text(670+i*18,116+i*110,label,43,i===0?C.blue:C.ink)}</g>`).join('');
    case 'subagent':return wire('M310 240 H800',0)+wire('M1035 465 C1035 565 60 565 140 294',1)+node(220,240,'主 Agent',92)+
      rect(800,28,490,437,'#9bb3e9','#edf2ff',32)+text(1045,104,'子 Agent',48,C.blue)+
      path('M970 217 H1125')+path('M1175 292 C1175 382 912 382 912 278')+
      `<circle cx="917" cy="238" r="54" fill="white" stroke="${C.blue}" stroke-width="3"/>${rect(1125,186,105,105,C.blue)}`+
      text(1045,420,b?'摘要 + 来源':'ReAct',43,C.blue)+text(563,200,'delegate',45,C.blue);
    case 'composition':return [ ['主 Agent',170],['子 Agent',440],['Skill',710],['sandbox',980],['图表',1250] ].map(([s,x],i)=>
      (i?wire(`M${Number(x)-145} 258 H${Number(x)-110}`,i):'')+rect(Number(x)-110,173,220,170,i===Math.min(4,b*3)?C.blue:C.line)+text(Number(x),275,s as string,39,i===Math.min(4,b*3)?C.blue:C.ink)).join('');
    case 'runaway':return [0,1,2].map(i=>text(330+i*390,236,`${i+1}`,115,C.red)+text(330+i*390,338,'失败',50,C.red)).join('')+text(720,480,b?'达到上限，结束':'还要再试？',59,b?C.blue:C.ink);
    case 'lifecycle':return wire('M300 292 V408 H1080 V310',1)+wire('M925 230 H490',0)+
      rect(170,115,320,180,C.blue)+text(330,223,'beforeModel',39,C.blue)+node(1010,230)+text(680,480,b?'检查状态，决定是否继续':'下一轮先经过这里',45,C.blue);
    case 'replay':return [0,1,2].map(i=>rect(180+i*385,110,310,210,i===2?C.blue:C.line)+text(335+i*385,245,String(i+1),95,i===2?C.blue:C.ink)).join('')+
      wire('M1105 320 V382',1)+rect(905,382,400,135,C.blue)+text(1105,465,'结束运行',49,C.blue);
    case 'close':return b?text(720,230,'继续 · 暂停 · 结束',83,C.blue)+text(720,395,'控制 ReAct 生命周期',63):
      [ ['信息',270],['执行',720],['委派',1170] ].map(([s,x])=>rect(Number(x)-160,133,320,230,C.blue)+text(Number(x),275,s as string,70,C.blue)).join('');
    default:return loop();
  }
}
export function visualMarkup(kind:Kind,beat:number,code=false):string{
  return `<svg viewBox="0 0 1440 560" role="img" aria-label="Agent 运行过程"><g>${figure(kind,beat,code)}</g></svg>`;
}
export function animateVisual(root:HTMLElement,time:number,beat:number,progress:number,reduced=false){
  const kind=root.closest('[data-kind]')?.getAttribute('data-kind');
  const wires=root.querySelectorAll<SVGPathElement>('.wire');
  let phase=beat%2;
  if(kind==='middleware')phase=beat?2:0;
  const unique=Array.from(wires).map(w=>Number(w.dataset.phase));
  if(!unique.includes(phase))phase=unique[0]??0;
  let dotShown=false;
  root.querySelectorAll<SVGCircleElement>('.flow-dot').forEach(dot=>{
    const active=Number(dot.dataset.phase)===phase&&!dotShown;
    const p=dot.previousElementSibling as SVGPathElement;
    p.style.strokeDasharray='1';p.style.strokeDashoffset=active?String(1-Math.max(0,Math.min(1,progress))):'1';
    dot.style.opacity=active&&progress>.1?'1':'0';
    if(active){
      dotShown=true;
      const point=p.getPointAtLength(p.getTotalLength()*(reduced?1:Math.max(0,Math.min(1,progress))));
      dot.setAttribute('cx',String(point.x));dot.setAttribute('cy',String(point.y));
    }
  });
  root.querySelectorAll<SVGGElement>('g.grow-boundary').forEach(g=>{
    const amount=reduced?1:.72+.28*(1-Math.pow(1-Math.min(1,Math.max(0,progress)),3));
    const [x,y]=(g.dataset.origin??'1000 240').split(' ').map(Number);
    g.setAttribute('transform',`translate(${x} ${y}) scale(${amount}) translate(${-x} ${-y})`);
    g.style.opacity=String(Math.min(1,Math.max(.2,progress)));
  });
  root.querySelectorAll<SVGGElement>('.context-page').forEach(g=>{
    const i=Number(g.dataset.stack);
    const y=reduced?0:Math.max(0,1-progress)*i*18;
    g.setAttribute('transform',`translate(0 ${y})`);
  });
}
