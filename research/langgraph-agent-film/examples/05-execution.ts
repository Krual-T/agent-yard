/** A local HTTP teaching service. It exercises real fetch/JSON/tool dispatch.
 * Responses and prices are deterministic fixtures; no commercial LLM is used. */
import {createServer} from 'node:http';
import {once} from 'node:events';
import {mkdir,writeFile} from 'node:fs/promises';
import {pathToFileURL} from 'node:url';
import {callLLM,runLoop,searchSchema} from './01-native.ts';
import type {Message} from './01-native.ts';
import {prices} from './02-fixtures.ts';

export async function runTeachingHttp(){
 const events:{type:string;data:unknown}[]=[];
 const record=(type:string,data:unknown)=>events.push({type,data:structuredClone(data)});
 const server=createServer(async(req,res)=>{
  try{
   const url=new URL(req.url!,'http://localhost');
   let result:unknown;
   if(url.pathname==='/chat/completions'&&req.method==='POST'){
    let raw='';for await(const chunk of req)raw+=String(chunk);
    const body=JSON.parse(raw) as {model:string;messages:Message[];tools:unknown[]};
    record('model.request',{method:req.method,contentType:req.headers['content-type'],authorized:req.headers.authorization==='Bearer teaching-only',...body});
    const completed=body.messages.filter(m=>m.role==='tool').length;
    let reply:Message;
    if(completed===0)reply={role:'assistant',content:null,tool_calls:[{id:'call_s1',type:'function',function:{name:'web_search',arguments:'{"query":"A B C 价格"}'}}]};
    else if(completed<=3)reply={role:'assistant',content:null,tool_calls:[{id:`call_p${completed}`,type:'function',function:{name:'fetch_page',arguments:JSON.stringify({url:prices[completed-1].source})}}]};
    else reply={role:'assistant',content:'A $120/月，B $90/月，C $150/月；来源见三条网页结果。'};
    result={choices:[{index:0,message:reply}]};record('model.response',result);
   }else if(url.pathname==='/search'){
    result={query:url.searchParams.get('q'),results:prices.map(p=>({url:p.source}))};record('network.search',result);
   }else if(url.pathname.startsWith('/page/')){
    const vendor=url.pathname.split('/').at(-1);result=prices.find(p=>p.vendor===vendor);
    if(!result){res.writeHead(404);res.end();return;}record('network.page',result);
   }else{res.writeHead(404);res.end();return;}
   res.writeHead(200,{'Content-Type':'application/json'});res.end(JSON.stringify(result));
  }catch(error){res.writeHead(500);res.end(JSON.stringify({error:String(error)}));}
 });
 server.listen(0,'127.0.0.1');await once(server,'listening');
 const address=server.address();if(!address||typeof address==='string')throw new Error('Missing local port');
 const base=`http://127.0.0.1:${address.port}`;
 const tools={
  web_search:async(args:unknown)=>{
   const {query}=args as {query:unknown};if(typeof query!=='string')throw new Error('query must be string');
   record('tool.execute',{name:'web_search',args});const response=await fetch(`${base}/search?q=${encodeURIComponent(query)}`);
   if(!response.ok)throw new Error(`Search HTTP ${response.status}`);return response.json();
  },
  fetch_page:async(args:unknown)=>{
   const {url}=args as {url:unknown};const page=prices.find(p=>p.source===url);if(!page)throw new Error('Unknown teaching page');
   record('tool.execute',{name:'fetch_page',args});const response=await fetch(`${base}/page/${page.vendor}`);
   if(!response.ok)throw new Error(`Page HTTP ${response.status}`);return response.json();
  }
 };
 const fetchSchema={type:'function',function:{name:'fetch_page',description:'读取价格页',parameters:{type:'object',properties:{url:{type:'string'}},required:['url']}}};
 try{
  const messages=await runLoop([{role:'user',content:'比较 A、B、C 的月费，附上来源'}],messages=>callLLM(messages,{endpoint:`${base}/chat/completions`,model:'teaching-model',apiKey:'teaching-only'},[searchSchema,fetchSchema]),tools);
  return {kind:'deterministic-local-http-fixture',modelCalls:events.filter(e=>e.type==='model.request').length,toolCalls:events.filter(e=>e.type==='tool.execute').length,events,messages};
 }finally{await new Promise<void>((resolve,reject)=>server.close(e=>e?reject(e):resolve()));}
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 const result=await runTeachingHttp();await mkdir('public/media',{recursive:true});await writeFile('public/media/execution.json',JSON.stringify(result,null,2));
 await writeFile('public/media/prices.json',JSON.stringify(prices,null,2));
 console.log(`Real local HTTP: ${result.modelCalls} model requests, ${result.toolCalls} tool executions, ${result.messages.length} messages.`);
}
