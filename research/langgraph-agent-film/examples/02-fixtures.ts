import { BaseChatModel } from '@langchain/core/language_models/chat_models';
import { AIMessage, ToolMessage } from '@langchain/core/messages';
import type { BaseMessage } from '@langchain/core/messages';
import { tool } from '@langchain/core/tools';
import * as z from 'zod';

export const prices=[
  {vendor:'A',price:120,unit:'USD / month',source:'https://a.example/pricing'},
  {vendor:'B',price:90,unit:'USD / month',source:'https://b.example/pricing'},
  {vendor:'C',price:150,unit:'USD / month',source:'https://c.example/pricing'}
];
export const webSearch=tool(async({query})=>JSON.stringify({query,results:prices.map(p=>({url:p.source}))}),{
  name:'web_search',description:'搜索公开价格页（固定教学数据）',schema:z.object({query:z.string()})
});
export const fetchPage=tool(async({url})=>{
  const row=prices.find(p=>p.source===url);
  if(!row)throw new Error('Page is outside the teaching fixture');
  return JSON.stringify(row);
},{name:'fetch_page',description:'读取固定教学网页',schema:z.object({url:z.string()})});
export const failedSearch=tool(async()=>JSON.stringify({error:'HTTP 503',retryable:true}),{
  name:'web_search',description:'固定返回 503，用来验证停止规则',schema:z.object({query:z.string()})
});

/** Deterministic model double. Chooses from the current messages, with no
 * mutable request counter. This verifies orchestration, not LLM intelligence. */
export class TeachingModel extends BaseChatModel {
  mode:'normal'|'repeat';
  constructor(mode:'normal'|'repeat'='normal'){super({});this.mode=mode;}
  _llmType(){return 'teaching-fixture';}
  bindTools(){return this;}
  async _generate(messages:BaseMessage[]){
    const completed=messages.filter(m=>m instanceof ToolMessage);
    const n=completed.length;
    let message:AIMessage;
    if(this.mode==='repeat'||n===0){
      message=new AIMessage({content:'',tool_calls:[{id:`search_${n}`,name:'web_search',args:{query:'A B C 官方价格页'}}]});
    }else if(n<=3){
      message=new AIMessage({content:'',tool_calls:[{id:`fetch_${n}`,name:'fetch_page',args:{url:prices[n-1].source}}]});
    }else{
      message=new AIMessage('教学结果：A $120/月，B $90/月，C $150/月。来源见三条工具结果。');
    }
    return {generations:[{text:typeof message.content==='string'?message.content:'',message}]};
  }
}
