import { test } from 'node:test';
import assert from 'node:assert/strict';
import { HumanMessage,ToolMessage } from '@langchain/core/messages';
import { runLoop } from './01-native.ts';
import type { Message } from './01-native.ts';
import { buildGraph } from './03-langgraph.ts';
import { buildBudgetAgent } from './04-middleware.ts';

test('native loop returns all tool results with matching IDs before the next model call',async()=>{
  let turn=0;
  const result=await runLoop([{role:'user',content:'查两个来源'}],async messages=>{
    if(turn++===0)return {role:'assistant',content:null,tool_calls:[
      {id:'a',type:'function',function:{name:'fetch_page',arguments:'{"url":"a"}'}},
      {id:'b',type:'function',function:{name:'fetch_page',arguments:'{"url":"b"}'}}
    ]} satisfies Message;
    assert.deepEqual(messages.slice(-2).map(m=>m.tool_call_id),['a','b']);
    assert.deepEqual(messages.slice(-2).map(m=>JSON.parse(m.content!)),[{url:'a'},{url:'b'}]);
    return {role:'assistant',content:'done'};
  },{fetch_page:async args=>args});
  assert.equal(result.at(-1)?.content,'done');assert.equal(turn,2);
});
test('native loop exposes tool failure to the model and has a finite step limit',async()=>{
  const request:Message={role:'assistant',content:null,tool_calls:[{id:'a',type:'function',function:{name:'missing',arguments:'{}'}}]};
  let seenFailure=false;
  await assert.rejects(runLoop([],async messages=>{
    if(messages.some(m=>m.role==='tool')){assert.match(messages.at(-1)!.content!,/Unknown tool/);seenFailure=true;}
    return request;
  },{},2),/Step limit/);
  assert.equal(seenFailure,true);
});
test('LangGraph searches, reads all three sources, terminates and checkpoints by thread',async()=>{
  const graph=buildGraph();const config={configurable:{thread_id:'teaching-1'}};
  const result=await graph.invoke({messages:[new HumanMessage('查询三家价格')]},config);
  const calls=result.messages.filter(m=>m instanceof ToolMessage);
  assert.deepEqual(calls.map(m=>m.name),['web_search','fetch_page','fetch_page','fetch_page']);
  assert.match(String(result.messages.at(-1)!.content),/A \$120/);
  const saved=await graph.getState(config);
  assert.equal(saved.values.messages.length,result.messages.length);
  assert.deepEqual(saved.next,[]);
});
test('middleware stops an endlessly retrying model after exactly three failed searches',async()=>{
  const agent=buildBudgetAgent();
  const result=await agent.invoke({messages:[new HumanMessage('查询价格')]});
  assert.equal(result.messages.filter(m=>m instanceof ToolMessage).length,3);
  assert.match(String(result.messages.at(-1)!.content),/三次检索上限/);
  assert.equal(result.messages.filter(m=>m.type==='ai'&&(m as {tool_calls?:unknown[]}).tool_calls?.length).length,3);
});
test('two concurrent invocations each receive their own three-search budget',async()=>{
  const agent=buildBudgetAgent();
  const results=await Promise.all(['A','B'].map(name=>agent.invoke({messages:[new HumanMessage(name)]})));
  for(const result of results)assert.equal(result.messages.filter(m=>m instanceof ToolMessage).length,3);
});


test('native HTTP demo sends schemas, carries matching tool results and completes real local requests',async()=>{
  const {runTeachingHttp}=await import('./05-execution.ts');
  const result=await runTeachingHttp();
  assert.equal(result.modelCalls,5);assert.equal(result.toolCalls,4);
  const requests=result.events.filter(e=>e.type==='model.request').map(e=>e.data as {authorized:boolean;contentType:string;tools:unknown[];messages:Message[]});
  for(const req of requests){assert.equal(req.authorized,true);assert.equal(req.contentType,'application/json');assert.equal(req.tools.length,2);}
  assert.deepEqual(requests.map(r=>r.messages.length),[1,3,5,7,9]);
  const tools=result.messages.filter(m=>m.role==='tool');
  assert.deepEqual(tools.map(m=>m.tool_call_id),['call_s1','call_p1','call_p2','call_p3']);
  assert.deepEqual(tools.slice(1).map(m=>JSON.parse(m.content!).price),[120,90,150]);
  assert.match(result.messages.at(-1)!.content!,/来源/);
});
test('LangGraph resumes saved next nodes without repeating completed tool calls',async()=>{
  const graph=buildGraph(true);const config={configurable:{thread_id:'resume-demo'}};
  await graph.invoke({messages:[new HumanMessage('查询三家价格')]},config);
  let saved=await graph.getState(config);
  assert.deepEqual(saved.next,['model']);
  assert.equal(saved.values.messages.filter((m:unknown)=>m instanceof ToolMessage).length,1);
  for(let i=0;i<4&&saved.next.length;i++){await graph.invoke(null,config);saved=await graph.getState(config);}
  assert.deepEqual(saved.next,[]);
  assert.deepEqual(saved.values.messages.filter((m:unknown)=>m instanceof ToolMessage).map((m:ToolMessage)=>m.name),['web_search','fetch_page','fetch_page','fetch_page']);
});


test('the Skill plotting script generates an SVG from verified prices and preserves sources',async()=>{
  const {mkdtemp,writeFile,readFile,rm}=await import('node:fs/promises');
  const {tmpdir}=await import('node:os');const {join,resolve}=await import('node:path');const {execFileSync}=await import('node:child_process');
  const {prices}=await import('./02-fixtures.ts');
  const folder=await mkdtemp(join(tmpdir(),'agent-film-chart-'));
  try{
    await writeFile(join(folder,'prices.json'),JSON.stringify(prices));
    const stdout=execFileSync('python3',[resolve('examples/skills/price-brief/plot.py'),'prices.json','chart.svg'],{cwd:folder,encoding:'utf8'});
    assert.equal(JSON.parse(stdout).spread,60);
    const svg=await readFile(join(folder,'chart.svg'),'utf8');
    assert.equal((svg.match(/<a href=/g)??[]).length,3);
    for(const row of prices){assert.ok(svg.includes(row.source));assert.ok(svg.includes(`$${row.price}`));}
  }finally{await rm(folder,{recursive:true,force:true});}
});
