export type View='hero'|'code'|'flow'|'compress'|'report'|'sandbox'|'skill'|'delegate'|'budget'|'final';
export interface Beat {say:string;code?:string;focus?:number[];output?:string[];action?:string;label?:string;}
export interface Scene {id:string;chapter:string;title:string;view:View;stage:number;link:string;beats:Beat[];}
export const chapters=['调用','工具','循环','框架','执行','Skill','委派','控制'];
const b=(say:string,code='',output:string[]=[],action='send',focus:number[]=[]):Beat=>({say,code,output,action,focus});
const s=(id:string,title:string,view:View,stage:number,link:string,beats:Beat[]):Scene=>({id,title,view,stage,link,beats,chapter:chapters[stage]});
export const scenes:Scene[]=[
 s('opening','从一次调用，到可控 Agent','hero',0,'用一个任务，逐步构建',[
  b('给它一句要求，查价格、核对来源，再交付这份图文简报。这个 Agent 究竟怎样一步步执行？','',['价格对比','原文引用','对比图表'],'report'),
  b('我们从零写出模型调用、工具执行和循环，再用 LangGraph 管理它们。每增加一项能力，都解决一个实际问题。','',['原生调用','工具与循环','LangGraph'],'overview')]),
 s('task','同一个任务，贯穿全部步骤','report',0,'先明确交付物',[
  b('任务始终相同：比较 A、B、C 三家服务的月费，附上来源和图表。先完成最小的一步，让模型回复。','',['A  $120 / 月','B   $90 / 月','C  $150 / 月'],'report')]),
 s('messages','先把用户要求组成消息','code',0,'任务 → messages',[
  b('程序先创建 messages 数组。每条消息都有角色和内容；这里的 user 表示用户提出的要求。',`const messages = [{
  role: 'user',
  content: '比较 A、B、C 的月费'
}];`,['role: user','比较 A、B、C 的月费'],'input',[1,2,3]),
  b('这份数组就是接下来发给模型的输入。模型随后回复的内容，也会追加到同一个数组。',`const body = {
  model: MODEL,
  messages
};`,['messages.length = 1','等待模型回复'],'send',[2,3])]),
 s('http','真正发出一次 HTTP 请求','code',0,'messages → HTTP',[
  b('用原生 fetch 访问模型接口。POST 指定请求方法，Authorization 携带凭据，Content Type 说明发送 JSON。',`const response = await fetch(endpoint, {
  method: 'POST',
  headers: {
    Authorization: 'Bearer ' + apiKey,
    'Content-Type': 'application/json'
  },`,['POST /chat/completions','Authorization: Bearer …','Content-Type: application/json'],'send',[1,2,4,5]),
  b('再把模型名和 messages 序列化为 JSON，放进 body。await 等待服务返回响应。',`  body: JSON.stringify({
    model: MODEL,
    messages
  }),
  signal: AbortSignal.timeout(30_000)
});`,['model + messages','HTTP 200','response 已返回'],'receive',[1,2,3])]),
 s('response','从响应中取出模型回复','code',0,'HTTP → assistant 消息',[
  b('先检查 HTTP 状态，再解析 JSON。Chat Completions 的回复位于 choices 第一项的 message 中。',`if (!response.ok) {
  throw new Error('模型请求失败');
}
const data = await response.json();
const reply = data.choices[0].message;`,['choices[0].message','role: assistant','content: 需要查询最新价格'],'receive',[1,4,5]),
  b('现在我们已经拿到一条 assistant 消息。它还没有读取网页，下一步需要给程序增加搜索函数。',`console.log(reply.role);
console.log(reply.content);`,['assistant','需要查询最新价格'],'receive',[1,2])]),
 s('search-function','先写一个能执行的搜索函数','code',1,'回复需要最新信息 → 搜索函数',[
  b('搜索函数接收 query，调用搜索服务，再把页面地址和摘要整理为返回结果。这里的网络请求由程序发出。',`async function webSearch({ query }) {
  const url = SEARCH_URL +
    '?q=' + encodeURIComponent(query);
  const res = await fetch(url);
  if (!res.ok) throw new Error('搜索失败');
  return await res.json();
}`,['query: A B C 官方价格','GET /search?q=…','返回 URL 与摘要'],'execute',[1,3,4,5,6])]),
 s('schema','把函数描述声明给模型','code',1,'函数已经能运行 → 模型需要知道用法',[
  b('有了函数，还要告诉模型如何选择它。先声明工具名和用途，名称需要与程序中的执行入口对应。',`const searchTool = {
  type: 'function',
  function: {
    name: 'web_search',
    description: '搜索公开网页',`,['name: web_search','用途：搜索公开网页'],'schema',[1,4,5]),
  b('parameters 用 JSON Schema 描述参数：query 必须是字符串，而且必须提供。工具描述随后随请求一起发送。',`    parameters: {
      type: 'object',
      properties: {
        query: { type: 'string' }
      },
      required: ['query']
    }
  }
};`,['query: string','required: query'],'schema',[2,4,6]),
  b('第二次请求增加 tools 字段。模型会根据任务和工具描述，决定直接回答，还是提出工具调用。',`body: JSON.stringify({
  model: MODEL,
  messages,
  tools: [searchTool]
})`,['messages + tools','等待模型选择'],'send',[3,4])]),
 s('tool-request','模型返回一份工具调用请求','code',1,'工具声明 → tool_calls',[
  b('这次返回的 message 包含 tool calls。每次调用都有 ID、函数名和参数；arguments 在这个接口里是 JSON 字符串。',`reply.tool_calls = [{
  id: 'call_s1',
  type: 'function',
  function: {
    name: 'web_search',
    arguments: '{"query":"A B C 价格"}'
  }
}];`,['id: call_s1','name: web_search','arguments: JSON 字符串'],'receive',[2,5,6]),
  b('注意执行顺序：模型刚刚返回调用请求。接下来由宿主程序找到函数并执行，搜索服务此时才会收到请求。',`const call = reply.tool_calls[0];
const args = JSON.parse(
  call.function.arguments
);`,['call_s1','query: A B C 价格','等待宿主执行'],'parse',[1,2,3])]),
 s('dispatch','程序解析参数，再执行函数','code',1,'tool_calls → 函数执行',[
  b('程序先通过工具注册表找到函数，再校验 query 的类型。函数名和参数都要由宿主检查。',`const registry = { web_search: webSearch };
const fn = registry[call.function.name];
if (!fn) throw new Error('未知工具');
if (typeof args.query !== 'string') {
  throw new Error('query 必须是字符串');
}`,['registry.web_search','query 校验通过'],'parse',[1,2,3,4]),
  b('await fn 执行搜索。这里真实发生了一次函数调用，返回的 result 包含页面地址和摘要。',`const result = await fn(args);
// result.results
// [{ url: 'https://a.example/pricing' },
//  { url: 'https://b.example/pricing' },
//  { url: 'https://c.example/pricing' }]`,['call_s1 → web_search','A /pricing','B /pricing','C /pricing'],'execute',[1])]),
 s('feedback','把调用请求和结果一起回填','code',1,'函数结果 → messages',[
  b('先把模型刚刚发出的 assistant 消息追加进去，保留其中的工具调用请求。然后追加 role 为 tool 的结果。',`messages.push(reply);
messages.push({
  role: 'tool',
  tool_call_id: call.id,
  content: JSON.stringify(result)
});`,['user：比较月费','assistant：call_s1','tool：call_s1 的结果'],'append',[1,3,4,5]),
  b('tool call ID 把这次调用和结果对应起来。到这里，messages 中既有用户目标，也有已经取得的搜索证据。',`tool_call_id: 'call_s1'
// 与 assistant.tool_calls[0].id 对应`,['call_s1 ↔ call_s1','messages.length = 3'],'append',[1])]),
 s('next-call','带着搜索结果，再调用模型','code',2,'messages → 下一次决策',[
  b('再次发送同一个 messages 数组。模型看到了搜索返回的地址，于是选择 fetch page，读取原始价格页。',`const next = await callLLM(messages);
// next.tool_calls[0]
// name: 'fetch_page'
// args: { url: 'https://a.example/pricing' }`,['第 2 次模型调用','fetch_page','https://a.example/pricing'],'send',[1]),
  b('网页读取也按刚才的顺序执行：解析参数，调用函数，回填结果。模型随后就能继续核对另外两页。',`const page = await fetchPage({ url });
messages.push(next);
messages.push(toolResult(call, page));`,['A：120 USD / month','来源：A /pricing','再读取 B 与 C'],'execute',[1,2,3])]),
 s('loop','把已经执行过的步骤放进循环','code',2,'重复相同步骤 → ReAct',[
  b('每一轮先调用模型，并保留它的回复。如果没有工具调用，就把内容作为最终回答返回。',`for (let step = 0; step < 12; step++) {
  const reply = await callLLM(messages);
  messages.push(reply);
  if (!reply.tool_calls?.length) {
    return reply.content;
  }`,['调用模型','保存回复','有工具调用吗？'],'send',[1,2,3,4,5]),
  b('有工具调用时，遍历这一轮全部请求，执行函数并回填对应 ID 的结果。完成后再进入下一轮。',`  for (const call of reply.tool_calls) {
    const out = await dispatch(call);
    messages.push({
      role: 'tool', tool_call_id: call.id,
      content: JSON.stringify(out)
    });
  }
}`,['执行全部工具请求','逐一回填结果','再调用模型'],'append',[1,2,3,4]),
  b('模型根据观察结果继续选择行动，形成 ReAct 式循环。程序还要处理错误，并用最大步数限制运行长度。',`try {
  return await tools[name](args);
} catch (error) {
  return { error: String(error) };
}
// 超过 12 轮：结束并报告未完成`,['选择 → 行动 → 观察','错误也回填给模型','最多 12 轮'],'loop',[1,2,3,4])]),
 s('native-run','完整运行刚才的原生循环','flow',2,'原生代码 → 一次完整执行',[
  b('现在按刚才的代码运行：用户提出目标，模型请求搜索，程序返回地址，模型再逐页读取价格。','',['用户目标','web_search','fetch_page × 3'],'loop'),
  b('第三页结果回填后，模型没有再请求工具，循环结束，返回带来源的价格回答。我们已经自己实现了一个 Agent。','',['A $120 · B $90 · C $150','三条页面来源','最终回答'],'complete')]),
 s('runtime-problem','如果第三步中断，怎样继续？','flow',3,'循环能运行 → 需要恢复状态',[
  b('接下来让进程在第三步中断。刚才的 messages、已完成步骤和接下来要做的事，都需要保存并恢复。','',['第 3 步中断','messages + 当前步骤','从保存状态继续'],'interrupt'),
  b('随着任务变长，我们还要维护路由、进度和恢复逻辑。现在把同一个循环交给 LangGraph 管理。','',['状态保存','步骤路由','运行进度'],'framework')]),
 s('framework','刚才的手写细节，由框架管理','compress',3,'调用、执行与回填 → 框架编排',[
  b('先保留已经实现的职责：调用模型、执行工具、追加消息、判断下一步。框架用标准结构管理这些职责。','',['模型调用','工具执行','状态与路由'],'collapse'),
  b('缩短的是编排代码。搜索函数、参数约束和业务需求仍然由我们提供，执行过程也依然可以观察。',`const agent = createAgent({
  model,
  tools: [webSearch, fetchPage]
});`,['同一个任务','同一组工具','相同调用顺序'],'collapse')]),
 s('graph','LangGraph 显式描述这个循环','code',3,'相同职责 → 节点、边与状态',[
  b('在图里，模型和工具成为两个节点。条件边根据是否存在工具请求，选择执行工具或结束，再把工具结果送回模型。',`graph.addNode('model', callModel);
graph.addNode('tools', runTools);
graph.addEdge(START, 'model');
graph.addConditionalEdges('model', route);
graph.addEdge('tools', 'model');`,['model → tools → model','没有调用 → END'],'loop',[1,2,4,5]),
  b('配置 checkpointer，按 thread ID 保存状态。演示用内存保存器；跨进程恢复时要换成持久化后端。',`const app = graph.compile({ checkpointer });
await app.invoke({ messages }, {
  configurable: { thread_id: 'brief-01' }
});`,['thread_id: brief-01','已保存 messages','恢复后继续下一步'],'checkpoint',[1,3])]),
 s('agent','用 createAgent 创建标准循环','code',3,'显式状态图 → 标准 Agent',[
  b('LangChain 的 createAgent 底层使用 LangGraph。传入模型和两个网络工具，就能创建刚才的标准循环。',`const agent = createAgent({
  model,
  tools: [webSearch, fetchPage]
});
const result = await agent.invoke({
  messages: [{ role: 'user', content: task }]
});`,['模型 + 两个工具','调用、执行、回填、继续'],'loop',[1,2,3,5,6]),
  b('这里先不配置自定义中间件、sandbox、Skill 和子智能体。先验证框架版本能完成同一个网络任务。','',['仅搜索与网页读取','同一个价格任务','开始运行'],'send')]),
 s('network','同一个网络任务，继续运行','flow',3,'框架接管编排 → 工具照常执行',[
  b('搜索仍然返回页面地址，网页工具仍然返回价格和单位。变化发生在编排层，刚才的消息流保持一致。','',['web_search → 3 个 URL','fetch_page → 3 份原文','assistant → 价格回答'],'loop'),
  b('带引用的文字回答完成了。现在追加交付要求：计算三家服务的差额，并生成图表文件。','',['价格与引用已完成','还缺一张对比图','需要实际运行代码'],'complete')]),
 s('execute-problem','下一项交付：真正生成图表','report',4,'有了价格 → 还缺图表文件',[
  b('模型可以写出绘图代码。要拿到计算结果和图表文件，我们需要给它执行代码的工具，并限制执行范围。','',['已有三家月费','需要计算差额','需要 chart.svg'],'missing-chart')]),
 s('sandbox','通过 execute 在 sandbox 运行','sandbox',4,'绘图代码 → 隔离执行与文件',[
  b('模型调用 execute，提交绘图命令。程序交给 sandbox 执行，让脚本读取价格数据并生成 chart 点 SVG。',`await execute({
  command: 'python plot.py prices.json'
});`,['读取 prices.json','运行 plot.py','生成 chart.svg'],'execute',[1,2]),
  b('执行完成，工具返回退出状态、输出和文件路径。模型据此把图表加入简报；隔离范围取决于后端的权限与资源配置。',`{
  exitCode: 0,
  stdout: '图表已生成',
  files: ['/workspace/chart.svg']
}`,['exitCode: 0','/workspace/chart.svg','简报现在包含图表'],'file',[2,3,4])]),
 s('skill-problem','下一次还要重写这套要求吗？','skill',5,'图表能生成 → 方法需要复用',[
  b('下次制作简报，还要重复说明价格口径、引用格式和绘图方法。我们把这些说明和脚本保存为 Skill，按任务读取。','',['价格口径','引用格式','plot.py'],'store')]),
 s('skill','读取 Skill，再执行它的方法','skill',5,'复用说明 → 选择已有工具',[
  b('模型先通过 read file 读取 SKILL 点 MD。里面说明先核对来源，再统一月费，最后运行绘图脚本。',`await read_file({
  path: 'skills/price-brief/SKILL.md'
});`,['核对原始来源','统一 USD / month','运行 plot.py'],'read',[1,2]),
  b('模型按照说明选择 execute，在刚才的 sandbox 中运行脚本。这里复用了已有执行工具，Skill 负责提供方法。',`await execute({
  command: 'python ' +
    'skills/price-brief/plot.py'
});`,['SKILL.md → execute','sandbox → chart.svg'],'execute',[1,2])]),
 s('context','更多网页，让主上下文越来越长','delegate',6,'方法能复用 → 检索过程积累',[
  b('现在把三页增加到几十页。网页全文、失败记录和中间计算都会进入主上下文。价格核验适合交给独立的子任务处理。','',['主任务：生成简报','网页原文 × 30','检索与失败过程'],'context')]),
 s('subagent','子智能体在独立上下文完成核验','delegate',6,'主任务 → 委派核验 → 取回摘要',[
  b('主 Agent 通过委派工具提交核验目标。子智能体运行自己的模型和工具循环，继续使用同一套 Skill 和执行环境。',`await task({
  subagent: 'price-researcher',
  description: '核验三家月费与来源'
});`,['主 Agent：委派目标','子 Agent：检索、核验','独立 messages'],'delegate',[1,2,3]),
  b('完成后只把事实、来源和适用条件返回主任务。主 Agent 继续汇总，检索过程留在子任务上下文；额外调用也会增加成本。',`{
  prices: [120, 90, 150],
  sources: ['A', 'B', 'C'],
  unit: 'USD / month'
}`,['核验结果 + 来源','返回主任务','继续生成简报'],'return',[2,3,4])]),
 s('composition','同一个循环，组合不同能力','flow',6,'已有工具 → 同一任务中的组合',[
  b('沿着刚才的执行继续看：主 Agent 委派，子智能体读取 Skill，再通过 execute 在 sandbox 中运行脚本，返回图表和证据。','',['task → 子 Agent','read_file → Skill','execute → sandbox','chart.svg + 来源'],'compose'),
  b('Skill 提供方法，sandbox 提供执行环境，子智能体处理委派任务。这条依赖来自当前任务，它们都通过工具接口参与执行。','',['方法','执行环境','委派任务'],'compose')]),
 s('failure','如果搜索一直失败，谁来停？','budget',7,'能力已齐全 → 还需要运行规则',[
  b('最后注入同一个故障：搜索服务持续返回错误。第一次失败，第二次失败，第三次失败，模型还想继续尝试。','',['第 1 次：HTTP 503','第 2 次：HTTP 503','第 3 次：HTTP 503'],'retry'),
  b('我们要求主循环最多搜索三次。这个限制需要程序检查当前状态，并在下一次模型调用前结束运行。','',['预算：3 次','已完成：3 次','下一步：结束'],'limit')]),
 s('lifecycle','在下一次模型调用前检查','budget',7,'第三次结果回填 → 检查是否继续',[
  b('回到熟悉的循环。工具结果追加完成后，执行器先经过 beforeModel。这里可以检查计数，再决定是否调用模型。','',['工具结果 → beforeModel','检查已完成搜索次数','继续模型 / 结束'],'gate'),
  b('这就是需要控制的生命周期位置。我们给标准 Agent 加一个中间件，把停止条件放到这个位置执行。','',['同一个循环','新增一个检查位置','由程序决定结束'],'gate')]),
 s('middleware','把三次上限写进中间件','code',7,'检查位置 → 可执行的停止条件',[
  b('在 beforeModel 中统计当前请求的搜索结果消息。达到三次，就追加说明，并跳转到 end；不到三次则继续。',`hook: (state) => {
  if (countSearches(state) >= 3) {
    return {
      messages: [limitMessage],
      jumpTo: 'end'
    };
  }
}`,['当前请求：3 次','追加结束说明','跳转 END'],'stop',[2,4,5]),
  b('再把中间件传给 createAgent。本例每轮只搜索一次，预算属于主循环；并行工具和子智能体总预算需要单独汇总。',`createAgent({
  model,
  tools: [webSearch, fetchPage],
  middleware: [searchBudget]
});`,['同一模型与工具','新增 searchBudget','主循环上限：3'],'stop',[3,4])]),
 s('replay','第三次结果回填后，程序结束','budget',7,'重放相同故障 → 验证停止条件',[
  b('重放刚才的故障。第三次失败结果回填后，中间件跳转到 end。没有第四次模型调用，系统返回缺少价格证据的说明。','',['搜索 1 → 失败','搜索 2 → 失败','搜索 3 → 失败','END：资料不足'],'stop')]),
 s('ending','你已经看清 Agent 怎样执行','final',7,'回到开场的同一份简报',[
  b('回到开场这份简报。你已经看过请求发出、工具执行、消息回填，以及框架怎样管理同一个循环。','',['原生请求与消息','框架管理运行','图文简报'],'report'),
  b('需要计算，就加入执行环境。需要复用方法，就读取 Skill。需要分工，就委派子任务。需要规定何时结束，就控制循环的生命周期。','',['任务提出问题','程序增加机制','验证执行结果'],'final')])
];
export interface WordTiming {start:number;end:number;from:number;to:number;}
export interface CaptionTiming {start:number;end:number;text:string;words:WordTiming[];}
export interface TimedBeat extends Beat {start:number;end:number;captions:CaptionTiming[];}
export interface TimedScene extends Omit<Scene,'beats'> {start:number;end:number;beats:TimedBeat[];}
export interface TimingFile {duration:number;scenes:{id:string;start:number;end:number;beats:{start:number;end:number;captions:CaptionTiming[]}[]}[];}
export function makeTimeline(timing?:TimingFile):TimedScene[]{
 let cursor=0;return scenes.map(scene=>{const saved=timing?.scenes.find(s=>s.id===scene.id);const start=saved?.start??cursor;
 const beats=scene.beats.map((beat,i)=>{const span=saved?.beats[i];const begin=span?.start??cursor+.12;const end=span?.end??begin+Math.max(5,beat.say.length/5.8);cursor=end;return {...beat,start:begin,end,captions:span?.captions??[]};});
 const end=saved?.end??cursor+.3;cursor=end;return{...scene,start,end,beats};});
}
export function captionParts(text:string,max=18):string[]{
 const result:string[]=[];const segmenter=new Intl.Segmenter('zh',{granularity:'word'});
 for(const phrase of text.match(/[^，。！？；：、]+[，。！？；：、]?/g)??[text]){
  let piece='';for(const {segment} of segmenter.segment(phrase)){if(piece&&piece.length+segment.length>max){result.push(piece);piece='';}piece+=segment;}if(piece){if(result.length&&(!/[\p{L}\p{N}]/u.test(piece)||result.at(-1)!.length+piece.length<=max))result[result.length-1]+=piece;else result.push(piece);}
 }return result;
}

export const sources = [
  {
    "title": "ReAct 原论文与项目页",
    "url": "https://react-lm.github.io/",
    "note": "推理、行动与环境观察交替；片中只展示可见的调用与结果。"
  },
  {
    "title": "LangGraph：Workflows and agents",
    "url": "https://docs.langchain.com/oss/javascript/langgraph/workflows-agents",
    "note": "模型决定工具和路径；状态、持久化、流式输出与调试。"
  },
  {
    "title": "LangGraph TypeScript Quickstart",
    "url": "https://docs.langchain.com/oss/javascript/langgraph/quickstart",
    "note": "StateGraph、模型节点、工具节点与条件边。"
  },
  {
    "title": "LangChain：Middleware overview",
    "url": "https://docs.langchain.com/oss/javascript/langchain/middleware/overview",
    "note": "createAgent 的生命周期钩子；底层运行于 LangGraph。"
  },
  {
    "title": "LangChain：Custom middleware",
    "url": "https://docs.langchain.com/oss/javascript/langchain/middleware/custom",
    "note": "beforeModel、afterModel、wrapToolCall 与 jumpTo。"
  },
  {
    "title": "Deep Agents：Sandboxes",
    "url": "https://docs.langchain.com/oss/javascript/deepagents/sandboxes",
    "note": "隔离执行后端，通过 execute 工具暴露执行能力。"
  },
  {
    "title": "Deep Agents：Skills",
    "url": "https://docs.langchain.com/oss/javascript/deepagents/skills",
    "note": "目录化知识、指令、脚本与按需读取。"
  },
  {
    "title": "Deep Agents：Subagents",
    "url": "https://docs.langchain.com/oss/javascript/deepagents/subagents",
    "note": "task 工具委派；独立上下文；可配置工具与 Skill。"
  },
  {
    "title": "3Blue1Brown：给解释视频创作者的建议",
    "url": "https://www.3blue1brown.com/about/",
    "note": "先出现问题再给定义；每个动作与旁白解释同一件事。"
  },
  {
    "title": "School of Motion：Six Essential Transitions",
    "url": "https://schoolofmotion.com/blog/six-essential-motion-design-transitions-tutorial",
    "note": "匹配剪辑、动作衔接、变形和镜头缩放。"
  },
  {
    "title": "YouTube：关键时刻与观众留存",
    "url": "https://support.google.com/youtube/answer/9314415",
    "note": "开头兑现标题承诺；用跳出与重看定位节奏问题。"
  },
  {
    "title": "Anthropic：Building effective agents",
    "url": "https://www.anthropic.com/research/building-effective-agents",
    "note": "从简单可组合的模式开始；本文发表于 2024 年，使用其设计原则。"
  },
  {
    "title": "School of Motion：动态排版与信息层级",
    "url": "https://schoolofmotion.com/blog/tiny-typography-decisions-motion-graphics",
    "note": "先确定首要信息；画面拥挤时先删减内容，再处理字号。"
  },
  {
    "title": "Material Design：动作与视觉连续性",
    "url": "https://m1.material.io/motion/choreography.html",
    "note": "围绕共享对象安排转场，让观众持续跟踪同一个焦点。"
  },
  {
    "title": "BBC：字幕大小与观看设备",
    "url": "https://bbc.github.io/gaad/how_big_should_subtitles_be/index.html",
    "note": "字幕需要结合实际观看尺寸验证；本片采用单行大字幕。"
  },
  {
    "title": "School of Motion：镜头、景深与摄影机运动",
    "url": "https://schoolofmotion.com/blog/working-with-cameras-in-cinema-4d",
    "note": "用镜头位置与景深安排视觉焦点。"
  },
  {
    "title": "School of Motion：匹配剪辑",
    "url": "https://schoolofmotion.com/blog/match-cuts",
    "note": "连续运动与相同对象连接相邻镜头。"
  },
  {
    "title": "edge-tts：WordBoundary",
    "url": "https://github.com/rany2/edge-tts/issues/420",
    "note": "记录合成服务返回的词级时间，字幕按实际语音边界显示。"
  }
];
