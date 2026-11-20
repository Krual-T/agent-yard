/** Native HTTP client: deliberately no framework or model SDK. Never called by
 * the film. The caller explicitly supplies an endpoint, model and credentials. */
export interface Call { id:string; type:'function'; function:{name:string;arguments:string}; }
export interface Message { role:'system'|'user'|'assistant'|'tool'; content:string|null; tool_calls?:Call[]; tool_call_id?:string; }
export const searchSchema={type:'function',function:{
  name:'web_search',description:'搜索公开网页',
  parameters:{type:'object',properties:{query:{type:'string'}},required:['query'],additionalProperties:false}
}};
export async function callLLM(messages:Message[],config:{endpoint:string;model:string;apiKey:string},tools:unknown[]=[]):Promise<Message>{
  const response=await fetch(config.endpoint,{
    method:'POST',headers:{'Content-Type':'application/json',Authorization:`Bearer ${config.apiKey}`},
    body:JSON.stringify({model:config.model,messages,...(tools.length?{tools}:{})}),
    signal:AbortSignal.timeout(30_000)
  });
  if(!response.ok)throw new Error(`Model HTTP ${response.status}`);
  const data=await response.json() as {choices?:{message:Message}[]};
  const reply=data.choices?.[0]?.message;
  if(!reply)throw new Error('Expected a chat-completions message');
  return reply;
}

export async function runLoop(
  initial:Message[],
  llm:(messages:Message[])=>Promise<Message>,
  tools:Record<string,(args:unknown)=>Promise<unknown>>,
  maxSteps=12
):Promise<Message[]>{
  const messages=[...initial];
  for(let step=0;step<maxSteps;step++){
    const reply=await llm(messages);
    messages.push(reply);
    if(!reply.tool_calls?.length)return messages;
    // Complete every requested call before asking the model again.
    for(const call of reply.tool_calls){
      let result:unknown;
      try{
        const fn=tools[call.function.name];
        if(!fn)throw new Error(`Unknown tool: ${call.function.name}`);
        result=await fn(JSON.parse(call.function.arguments));
      }catch(error){result={error:error instanceof Error?error.message:String(error)};}
      messages.push({role:'tool',tool_call_id:call.id,content:JSON.stringify(result)});
    }
  }
  throw new Error(`Step limit reached (${maxSteps})`);
}
