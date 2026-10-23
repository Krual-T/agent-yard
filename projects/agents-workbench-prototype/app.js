(() => {
  'use strict';
  const paths = {
    plus:'M12 5v14M5 12h14', chat:'M20 11.5a8 8 0 0 1-8 8H5l-3 2 1.5-5A8 8 0 1 1 20 11.5Z',
    board:'M3 4h18v16H3zM9 4v16M15 4v16', agents:'M8 4h8v3H8zM4 10h16v10H4zM8 14h.01M16 14h.01M9 17h6M12 7v3M1 13v4M23 13v4',
    layers:'m12 3 10 5-10 5L2 8l10-5ZM2 12l10 5 10-5M2 16l10 5 10-5', folder:'M3 6h6l2 2h10v12H3zM3 6V4h7l2 2h8v2',
    search:'M10.5 17a6.5 6.5 0 1 0 0-13 6.5 6.5 0 0 0 0 13ZM16 16l5 5',
    'arrow-up':'M12 19V5M6 11l6-6 6 6', 'arrow-right':'M4 12h16M14 6l6 6-6 6',
    check:'m5 12 4 4L19 6', x:'m6 6 12 12M6 18 18 6', panel:'M3 4h18v16H3zM9 4v16', 'panel-right':'M3 4h18v16H3zM15 4v16',
    spark:'m12 3 2.5 6.5L21 12l-6.5 2.5L12 21l-2.5-6.5L3 12l6.5-2.5L12 3Z', info:'M12 8h.01M12 11v6M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z',
    list:'M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01', clock:'M12 7v5l3 2M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z',
    question:'M9 9a3 3 0 1 1 5 2c-1 1-2 1-2 3M12 17h.01M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z',
    file:'M5 3h9l5 5v13H5zM14 3v6h5M8 13h8M8 17h6', stop:'M6 6h12v12H6z', play:'m7 4 14 8-14 8V4Z', circle:'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z', branch:'M6 3v12a3 3 0 0 0 3 3h9M18 6v12M8 5a2 2 0 1 1-4 0 2 2 0 0 1 4 0ZM20 5a2 2 0 1 1-4 0 2 2 0 0 1 4 0Z', laptop:'M5 4h14v12H5zM2 20h20l-3-4H5l-3 4Z'
  };
  const icon = name => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${paths[name] || paths.circle}"/></svg>`;
  const esc = value => String(value ?? '').replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
  const $ = selector => document.querySelector(selector);
  const statusNames = {draft:'草稿',queued:'可领取',running:'执行中',waiting:'等待回答',review:'待验收',done:'已完成',cancelled:'已停止'};
  const tasks = [
    {id:'T-108',title:'构建 Agent 任务工作台',project:'LifeKernel',status:'draft',priority:'普通',goal:'用一个 Web 工作台完成需求澄清、任务分发和 Agent 执行观察。',criteria:['三个主要视图之间可以切换','任务有明确状态与下一步动作','在普通浏览器中直接使用'],worker:null,step:'等待需求确认',events:[]},
    {id:'T-107',title:'优化资料读取性能',project:'DARPA',status:'running',priority:'优先',goal:'减少打开资料时的等待，避免重复传输和重复转换。',criteria:['打开资料不重复请求同一文件','记录优化前后的读取时间'],worker:'Codex 01',step:'正在验证文件加载',elapsed:'12 分钟',events:[['正在运行读取验证','10:42'],['已修改文件加载逻辑','10:38'],['已定位重复请求','10:34'],['领取任务，准备工作区','10:30']]},
    {id:'T-106',title:'统一工具返回格式',project:'DARPA',status:'review',priority:'普通',goal:'统一工具返回的标题、摘要和文件入口，保持信息完整。',criteria:['名称与内容入口分开显示','工具结果可以追溯到原始内容'],worker:null,step:'产物已提交，等待验收',events:[['已提交改动与验证记录','10:39'],['示例检查通过','10:36'],['已完成格式调整','10:31']]},
    {id:'T-105',title:'确认任务断线后的处理方式',project:'LifeKernel',status:'waiting',priority:'普通',goal:'确定任务中断后如何保留现场并继续工作。',criteria:['中断后保留执行历史','恢复时能够找到已有产物'],worker:'Codex 03',step:'等待你回答一个问题',question:'任务断线后，优先尝试在原工作区继续，还是每次都重新开始？',elapsed:'6 分钟',events:[['需要明确恢复方式','10:40'],['已整理两个恢复方案','10:37'],['领取任务','10:34']]},
    {id:'T-104',title:'整理下周研究计划',project:'蓝藻研究',status:'queued',priority:'普通',goal:'梳理研究目标和待验证的问题，形成下一周的执行安排。',criteria:['每项安排有明确输出','标注需要实验验证的假设'],worker:null,step:'等待空闲 Agent',events:[['任务已准备好','10:35']]},
    {id:'T-103',title:'补充任务验收示例',project:'LifeKernel',status:'queued',priority:'普通',goal:'为代码修改、资料调研和文档编写分别提供验收示例。',criteria:['覆盖三种常用任务','区分产物与实际验证结果'],worker:null,step:'等待空闲 Agent',events:[['加入队列','10:33']]},
    {id:'T-102',title:'整理工作台需求',project:'LifeKernel',status:'done',priority:'普通',goal:'记录首版工作台的范围和主要流程。',criteria:['明确首版接入方式','保留待确认的产品假设'],worker:null,step:'已验收',events:[['验收通过','10:25'],['已提交需求草案','10:20']]}
  ];
  const workers = [{name:'Codex 01',host:'开发机',project:'DARPA',task:'T-107'},{name:'Codex 02',host:'本机',project:'LifeKernel',task:null},{name:'Codex 03',host:'本机',project:'LifeKernel',task:'T-105'}];
  const activity = [{time:'10:42',text:'Codex 01 开始验证资料读取速度',project:'DARPA'},{time:'10:40',text:'Codex 03 需要你确认任务恢复方式',project:'LifeKernel'},{time:'10:39',text:'工具返回格式已完成，等待验收',project:'DARPA'},{time:'10:35',text:'研究计划已加入可领取队列',project:'蓝藻研究'}];
  let view='workspace', project='all', selected='T-108', layout='board', filter='all', search='', autoClaim=true, toastTimer;
  const conversations=new Map([['T-108',$('#conversation').innerHTML]]);
  let shownConversation='T-108';
  const taskById = id => tasks.find(t=>t.id===id);
  const visibleTasks = () => tasks.filter(t=>project==='all'||t.project===project);
  const badge = status => `<span class="badge ${esc(status)}">${status==='running'?'<span class="dot green"></span>':''}${statusNames[status]}</span>`;
  const now = () => new Intl.DateTimeFormat('zh-CN',{hour:'2-digit',minute:'2-digit',hour12:false,timeZone:'Asia/Shanghai'}).format(new Date());
  function toast(message){ $('#toast').textContent=message; $('#toast').hidden=false;clearTimeout(toastTimer);toastTimer=setTimeout(()=>{$('#toast').hidden=true;},4200); }
  function addEvent(task,text){ const time=now();task.events.unshift([text,time]);activity.unshift({time,text:`${task.title}：${text}`,project:task.project}); if(activity.length>20)activity.length=20; }
  function release(task){const worker=workers.find(w=>w.task===task.id);if(worker)worker.task=null;task.lastWorker=task.worker||task.lastWorker;task.worker=null;}
  function claimTasks(preferred){
    let claimed=0;
    const ready=tasks.filter(t=>t.status==='queued'&&(project==='all'||t.project===project));
    if(preferred)ready.sort((a,b)=>(b.id===preferred)-(a.id===preferred));
    for(const task of ready){const worker=workers.find(w=>!w.task&&w.project===task.project);if(!worker)continue;worker.task=task.id;task.worker=worker.name;task.status='running';task.step='准备工作区';task.elapsed='刚刚开始';addEvent(task,`${worker.name} 已领取任务`);claimed++;}
    return claimed;
  }
  function updateLayout(){
    const mobile=matchMedia('(max-width:700px)').matches;
    $('.sidebar').inert=mobile&&!document.body.classList.contains('menu-open');
    $('#main').inert=matchMedia('(max-width:960px)').matches&&document.body.classList.contains('detail-mobile-open');
    $('.menu-toggle').setAttribute('aria-expanded',String(document.body.classList.contains('menu-open')));
  }
  function selectTask(id,open=true){if(!taskById(id))return;selected=id;document.body.classList.remove('details-hidden');if(open&&matchMedia('(max-width:960px)').matches)document.body.classList.add('detail-mobile-open');render();if(document.body.classList.contains('detail-mobile-open'))$('.mobile-detail-back')?.focus();}
  function switchView(next){view=next;document.body.classList.remove('menu-open','detail-mobile-open');document.body.classList.toggle('details-hidden',next==='agents');render();$('#main').scrollTop=0;}
  function render(){
    for(const element of document.querySelectorAll('[data-view]')){element.classList.toggle('active',element.dataset.view===view);if(element.dataset.view===view)element.setAttribute('aria-current','page');else element.removeAttribute('aria-current');}
    for(const element of document.querySelectorAll('[data-project]')){element.classList.toggle('selected',element.dataset.project===project);element.setAttribute('aria-pressed',String(element.dataset.project===project));}
    for(const name of ['workspace','tasks','agents'])$(`#${name}-view`).hidden=name!==view;
    $('#view-name').textContent={workspace:'工作台',tasks:'任务分发',agents:'Agents'}[view];$('#project-name').textContent=project==='all'?'所有项目':project;
    const relevant=visibleTasks();$('#task-count').textContent=relevant.filter(t=>!['done','cancelled','draft'].includes(t.status)).length;$('#project-all-count').textContent=tasks.length;
    $('#recent-tasks').innerHTML=relevant.slice(0,5).map(t=>`<button class="recent-task ${selected===t.id?'selected':''}" data-task="${t.id}"><span class="tiny-state ${t.status}"></span><span class="task-title">${esc(t.title)}</span></button>`).join('');
    const pending=relevant.filter(t=>['waiting','review'].includes(t.status));$('#attention-count').textContent=pending.length;
    $('#attention-list').innerHTML=pending.length?pending.slice(0,2).map(t=>`<button class="attention-row" data-task="${t.id}"><span class="attention-icon ${t.status}">${icon(t.status==='waiting'?'question':'file')}</span><span class="attention-copy"><strong>${esc(t.title)}</strong><small>${esc(t.project)} · ${t.status==='waiting'?'需要你作一个决定':'已提交产物与验证记录'}</small></span><span class="attention-action">${t.status==='waiting'?'去回答':'去验收'}${icon('arrow-right')}</span></button>`).join(''):'<div class="empty-state">暂时没有需要你处理的任务。</div>';
    const current=taskById(selected);
    $('#composer-project').textContent=current.project;
    $('#conversation-title').textContent=current.title==='新的任务'?'新的需求讨论':current.title;
    if(shownConversation!==selected){
      $('#conversation').innerHTML=conversations.get(selected)||`<article class="assistant-message"><div class="message-label">工作台助手 <span>原型响应</span></div><p>${current.goal?`当前目标：${esc(current.goal)}`:'先说说你希望达成什么。可以在下方输入想法，再补充任务草稿。'}</p>${current.question?`<p>${esc(current.question)}</p>`:''}</article>`;
      shownConversation=selected;
    }
    if(view==='tasks')renderTasks();if(view==='agents')renderAgents();renderInspector();
    for(const element of document.querySelectorAll('[data-icon]'))if(!element.firstElementChild)element.innerHTML=icon(element.dataset.icon);
    const detailButton=$('[data-action="toggle-detail"]');detailButton.setAttribute('aria-expanded',String(matchMedia('(max-width:960px)').matches?document.body.classList.contains('detail-mobile-open'):!document.body.classList.contains('details-hidden')));
    updateLayout();
  }
  function renderTasks(){
    const relevant=visibleTasks().filter(t=>!search||`${t.title} ${t.project} ${t.id}`.toLowerCase().includes(search.toLowerCase()));
    const filtered=relevant.filter(t=>filter==='pending'?['waiting','review'].includes(t.status):filter==='draft'?t.status==='draft':!['draft','cancelled'].includes(t.status));
    for(const element of document.querySelectorAll('[data-filter]'))element.classList.toggle('active',element.dataset.filter===filter);
    for(const element of document.querySelectorAll('[data-layout]')){const active=element.dataset.layout===layout;element.classList.toggle('active',active);element.setAttribute('aria-pressed',String(active));}
    const relevantWorkers=workers.filter(w=>project==='all'||w.project===project);$('#queue-capacity').textContent=`${relevantWorkers.filter(w=>w.task).length} 个 Agent 已有任务，${relevantWorkers.filter(w=>!w.task).length} 个空闲；按项目匹配领取`;
    if(!filtered.length){$('#task-content').innerHTML='<div class="empty-state">没有符合条件的任务。可以换个关键词，或新建一个任务。</div>';return;}
    if(layout==='list'||filter==='draft'){$('#task-content').innerHTML=`<div class="task-list">${filtered.map(t=>`<button class="task-list-row" data-task="${t.id}"><span><strong>${esc(t.title)}</strong><small>${t.id} · ${esc(t.step)}</small></span><span class="list-project muted">${esc(t.project)}</span><span>${badge(t.status)}</span><span class="list-worker muted">${esc(t.worker||'—')}</span></button>`).join('')}</div>`;return;}
    const columns=[['queued','可领取',['queued']],['running','执行中',['running']],['pending','需要处理',['waiting','review']],['done','已完成',['done']]];
    $('#task-content').innerHTML=`<div class="kanban">${columns.map(([id,title,states])=>{const list=filtered.filter(t=>states.includes(t.status));return `<section class="kanban-column"><h2 class="column-heading ${id}"><span class="dot"></span>${title}<span class="column-count">${list.length}</span></h2>${list.map(taskCard).join('')||'<div class="empty-column">暂无任务</div>'}</section>`;}).join('')}</div>`;
  }
  function taskCard(t){return `<button class="task-card ${selected===t.id?'selected':''}" data-task="${t.id}"><div class="task-card-top"><span>${t.id}</span><span>${esc(t.priority)}</span></div><h3>${esc(t.title)}</h3><p>${esc(t.step)}</p><div class="task-card-footer"><span>${esc(t.project)}</span><span class="worker-mini">${t.worker?icon('agents')+esc(t.worker.replace('Codex ','C')):t.status==='review'?'待验收':t.status==='done'?icon('check'):''}</span></div></button>`;}
  function renderAgents(){
    const list=workers.filter(w=>project==='all'||w.project===project);
    const running=list.filter(w=>w.task&&taskById(w.task).status==='running').length;
    const waiting=list.filter(w=>w.task&&taskById(w.task).status==='waiting').length;
    $('#agent-summary').innerHTML=`<span><strong>${list.length}</strong> 个 Agent</span><span><strong>${running}</strong> 执行中</span><span><strong>${waiting}</strong> 等待回答</span><span><strong>${list.filter(w=>!w.task).length}</strong> 空闲</span>`;
    $('#agent-grid').innerHTML=list.length?list.map(w=>{const t=taskById(w.task);return `<article class="agent-card ${t?'':'agent-idle'}"><div class="agent-header"><span class="agent-avatar">${icon('agents')}</span><div><h3>${w.name}</h3><small>${esc(w.host)} / ${esc(w.project)}</small></div>${t?badge(t.status):'<span class="badge">空闲</span>'}</div>${t?`<button class="agent-task" data-task="${t.id}">${esc(t.title)}</button><p class="agent-step">${t.status==='running'?'<span class="dot green"></span> ':''}${esc(t.step)}</p><div class="agent-footer"><span>${icon('clock')} ${esc(t.elapsed||'刚刚开始')}</span><button class="text-button" data-task="${t.id}">查看任务 ${icon('arrow-right')}</button></div>`:`<div class="agent-task">准备好接手下一项任务</div><p class="agent-step">将领取 ${esc(w.project)} 中满足条件的任务。</p><div class="agent-footer"><span>等待可领取任务</span><button class="text-button" data-action="show-queue">查看队列 ${icon('arrow-right')}</button></div>`}</article>`;}).join(''):'<div class="empty-state">此项目还没有可用 Agent。原型中的研究任务会保持排队。</div>';
    $('#activity-feed').innerHTML=activity.filter(a=>project==='all'||a.project===project).slice(0,8).map(a=>`<div class="activity-row"><time>${a.time}</time><span class="activity-text">${esc(a.text)}</span><span class="activity-project">${esc(a.project)}</span></div>`).join('');
  }
  function renderInspector(){
    const t=taskById(selected);if(!t){$('#inspector').innerHTML='<p class="muted">选择一个任务查看详情。</p>';return;}
    const head=`<div class="inspector-heading"><strong>${t.status==='draft'?'任务草稿':'任务详情'}</strong><span>${t.id}</span><button class="icon-button mobile-detail-back" data-action="close-detail" aria-label="返回主工作区">${icon('x')}</button></div>${badge(t.status)}`;
    const meta=`<dl class="detail-meta"><div><dt>所属项目</dt><dd>${icon('folder')}${esc(t.project)}</dd></div><div><dt>优先级</dt><dd>${esc(t.priority)}</dd></div><div><dt>${['draft','queued'].includes(t.status)?'分配方式':'执行 Agent'}</dt><dd>${['draft','queued'].includes(t.status)?'空闲 Agent 自动领取':esc(t.worker||t.lastWorker||'未记录')}</dd></div></dl>`;
    if(t.status==='draft'){$('#inspector').innerHTML=head+`<label class="sr-only" for="draft-title">任务标题</label><input id="draft-title" class="detail-input detail-title-input" value="${esc(t.title)}" maxlength="100">`+meta+`<label class="detail-label" for="draft-goal">希望达成什么</label><textarea id="draft-goal" class="detail-input" rows="3">${esc(t.goal)}</textarea><label class="detail-label" for="draft-criteria">怎样算完成</label><textarea id="draft-criteria" class="detail-input" rows="4">${esc(t.criteria.join('\n'))}</textarea><div class="detail-actions"><button class="button dark" data-action="enqueue">${icon('plus')}加入任务队列</button><span class="detail-hint">加入后，匹配的空闲 Agent 可领取任务。</span></div>`;return;}
    let action='';
    if(t.status==='queued')action='<button class="button dark" data-action="claim-selected">演示领取这项任务</button>';
    if(t.status==='running')action=`<button class="button dark" data-action="finish">${icon('check')}演示提交成果</button><button class="button" data-action="stop">${icon('stop')}停止任务</button>`;
    if(t.status==='waiting')action=`<label class="detail-label" for="answer">补充说明</label><textarea id="answer" class="detail-input" rows="3" placeholder="告诉 Agent 你的决定…"></textarea><button class="button dark" data-action="answer">${icon('arrow-up')}回答并继续</button>`;
    if(['review','done'].includes(t.status))action=`<button class="button ${t.status==='done'?'dark':''}" data-action="artifact">${icon('file')}查看产物</button>${t.status==='review'?`<button class="button dark" data-action="accept">${icon('check')}验收通过</button><button class="text-button" data-action="request-changes">需要修改</button>`:''}`;
    if(t.status==='cancelled')action='<button class="button dark" data-action="retry">重新加入队列</button>';
    $('#inspector').innerHTML=head+`<h2>${esc(t.title)}</h2>`+meta+`<h3 class="detail-label">目标</h3><p class="detail-text">${esc(t.goal)}</p><h3 class="detail-label">验收条件</h3><ul class="detail-checks">${t.criteria.map(c=>`<li>${icon(t.status==='done'?'check':'circle')}<span>${esc(c)}</span></li>`).join('')}</ul>${t.question&&t.status==='waiting'?`<div class="detail-question">${esc(t.question)}</div>`:''}${t.answer?`<h3 class="detail-label">你的补充</h3><p class="detail-text">${esc(t.answer)}</p>`:''}<h3 class="detail-label">最近活动</h3><div class="timeline">${t.events.slice(0,4).map(([text,time])=>`<div class="timeline-item"><span class="timeline-point"></span><div><strong>${esc(text)}</strong><small>${time}</small></div></div>`).join('')}</div><div class="detail-actions">${action}</div>`;
  }
  function newTask(){const id=`T-${Math.max(...tasks.map(t=>Number(t.id.slice(2))))+1}`;tasks.unshift({id,title:'新的任务',project:project==='all'?'LifeKernel':project,status:'draft',priority:'普通',goal:'',criteria:[],worker:null,step:'等待补充需求',events:[]});selected=id;switchView('workspace');selectTask(id);$('#draft-title')?.focus();}
  function modal(title,html){$('#modal-title').textContent=title;$('#modal-body').innerHTML=html;$('#modal').showModal();}
  function artifact(t){modal('交付产物',`<span class="badge">示例产物</span><p><strong>${esc(t.title)}</strong></p><p>正式产品会在这里展示文件、代码改动、验证证据和未解决项。</p><pre>${esc(`交付说明\n\n目标：${t.goal}\n\n验收项：\n${t.criteria.map(c=>'• '+c).join('\n')}\n\n此内容用于原型演示，不代表执行结果。`)}</pre>`);}
  function saveDraftFields(){const t=taskById(selected);if(t?.status!=='draft')return;if($('#draft-title'))t.title=$('#draft-title').value;if($('#draft-goal'))t.goal=$('#draft-goal').value;if($('#draft-criteria'))t.criteria=$('#draft-criteria').value.split('\n').map(s=>s.trim()).filter(Boolean);}
  document.addEventListener('input',event=>{if(['draft-title','draft-goal','draft-criteria'].includes(event.target.id))saveDraftFields();if(event.target.id==='task-search'){search=event.target.value;renderTasks();}});
  document.addEventListener('change',event=>{if(event.target.id==='auto-claim'){autoClaim=event.target.checked;toast(autoClaim?'已开启示例自动领取，新入队任务将尝试匹配空闲 Agent。':'已暂停自动领取，现有任务继续。');}});
  document.addEventListener('click',event=>{
    const target=event.target.closest('button');if(!target)return;
    if(target.dataset.view){switchView(target.dataset.view);return;}
    if(target.dataset.project){project=target.dataset.project;if(project!=='all'&&taskById(selected).project!==project)selected=visibleTasks()[0]?.id||selected;document.body.classList.remove('menu-open');render();return;}
    if(target.dataset.task){selectTask(target.dataset.task);return;}
    if(target.dataset.layout){layout=target.dataset.layout;renderTasks();return;}
    if(target.dataset.filter){filter=target.dataset.filter;renderTasks();return;}
    const action=target.dataset.action,t=taskById(selected);
    if(action==='new'){newTask();return;}
    if(action==='menu'){document.body.classList.toggle('menu-open');updateLayout();if(!document.body.classList.contains('menu-open'))$('.menu-toggle').focus();return;}
    if(action==='toggle-detail'){if(matchMedia('(max-width:960px)').matches)document.body.classList.toggle('detail-mobile-open');else document.body.classList.toggle('details-hidden');target.setAttribute('aria-expanded',String(matchMedia('(max-width:960px)').matches?document.body.classList.contains('detail-mobile-open'):!document.body.classList.contains('details-hidden')));updateLayout();if(document.body.classList.contains('detail-mobile-open'))$('.mobile-detail-back')?.focus();return;}
    if(action==='close-detail'){document.body.classList.remove('detail-mobile-open');render();$('[data-action="toggle-detail"]').focus();return;}
    if(action==='close-modal'){$('#modal').close();return;}
    if(action==='about'){modal('关于这版原型','<p>AGENTS 是面向个人的任务工作台：澄清需求、自动分发、观察执行、验收成果。</p><p>当前页面使用示例数据。所有操作仅改变本页内存，刷新会恢复初始状态。没有连接模型、修改项目或运行真实任务。</p><p>这一版使用系统字体与原生网页技术，无第三方脚本、无字体下载、无自动轮询。</p>');return;}
    if(action==='show-pending'){filter='pending';switchView('tasks');return;}
    if(action==='show-queue'){filter='all';switchView('tasks');return;}
    if(action==='claim'||action==='claim-selected'){const count=claimTasks(action==='claim-selected'?selected:null);render();toast(count?`示例：${count} 项任务已由匹配的 Agent 领取。`:'没有可用的匹配 Agent，任务保留在队列中。');return;}
    if(action==='enqueue'){
      saveDraftFields();if(!t.title.trim()||!t.goal.trim()||!t.criteria.length){toast('请补充任务标题、目标和至少一条验收条件。');return;}
      t.title=t.title.trim();t.goal=t.goal.trim();t.status='queued';t.step='等待空闲 Agent';addEvent(t,'已加入任务队列');const count=autoClaim?claimTasks(t.id):0;filter='all';switchView('tasks');toast(count?'示例：任务已入队，空闲 Agent 已领取。':'任务已加入示例队列。');return;
    }
    if(action==='stop'){release(t);t.status='cancelled';t.step='任务已停止';addEvent(t,'已停止，保留执行记录');render();toast('示例任务已停止，记录保留在任务详情。');return;}
    if(action==='finish'){release(t);t.status='review';t.step='产物已提交，等待验收';addEvent(t,'已提交示例产物');if(autoClaim)claimTasks();render();toast('示例成果已提交，等待验收。');return;}
    if(action==='answer'){const answer=$('#answer').value.trim();if(!answer){toast('请先输入需要补充的说明。');return;}t.answer=answer;t.status='running';t.step='根据你的补充继续执行';addEvent(t,'收到你的回答，继续执行');render();toast('补充说明已记录，示例任务继续。');return;}
    if(action==='artifact'){artifact(t);return;}
    if(action==='accept'){t.status='done';t.step='已验收';addEvent(t,'验收通过');render();toast('任务已验收完成。');return;}
    if(action==='request-changes'){modal('提出修改要求',`<p>${esc(t.title)}</p><label for="revision">哪些地方还需要修改？</label><textarea id="revision" class="detail-input" rows="4" placeholder="写清需要调整的结果…"></textarea><button class="button dark" data-action="save-revision">保存并重新排队</button>`);return;}
    if(action==='save-revision'){const note=$('#revision').value.trim();if(!note){toast('请先填写修改要求。');return;}t.answer=note;t.status='queued';t.step='等待处理修改要求';addEvent(t,'收到修改要求，重新排队');$('#modal').close();if(autoClaim)claimTasks(t.id);render();toast('修改要求已保存，任务重新排队。');return;}
    if(action==='retry'){t.status='queued';t.step='等待重新执行';addEvent(t,'重新加入队列');if(autoClaim)claimTasks(t.id);render();toast('示例任务已重新排队，历史记录保留。');}
  });
  $('#composer').addEventListener('submit',event=>{event.preventDefault();const value=$('#idea').value.trim();if(!value){toast('先写下你想推进的事情。');return;}let t=taskById(selected);if(t.status!=='draft'){newTask();t=taskById(selected);}t.goal=value;if(t.title==='新的任务')t.title=value.slice(0,24);const user=document.createElement('div');user.className='user-message';user.textContent=value;const answer=document.createElement('article');answer.className='assistant-message';answer.innerHTML='<div class="message-label">工作台助手 <span>原型响应</span></div><p>这段要求已保存到任务草稿。补充右侧的验收条件后，就可以加入队列。</p>';$('#conversation').append(user,answer);conversations.set(t.id,$('#conversation').innerHTML);$('#idea').value='';render();user.scrollIntoView({block:'nearest'});toast('已保存到任务草稿。');});
  $('#idea').addEventListener('keydown',event=>{if(event.key==='Enter'&&!event.shiftKey&&!event.isComposing){event.preventDefault();$('#composer').requestSubmit();}});
  document.addEventListener('keydown',event=>{if(event.key==='Escape'){document.body.classList.remove('menu-open','detail-mobile-open');updateLayout();}if(event.key.toLowerCase()==='n'&&!event.metaKey&&!event.ctrlKey&&!event.altKey&&!['INPUT','TEXTAREA','SELECT'].includes(document.activeElement.tagName)&&!$('#modal').open){event.preventDefault();newTask();}});
  for(const width of [700,960])matchMedia(`(max-width:${width}px)`).addEventListener('change',()=>{document.body.classList.remove('detail-mobile-open','menu-open');updateLayout();});
  render();
})();
