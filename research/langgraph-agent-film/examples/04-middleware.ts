import { createAgent,createMiddleware } from 'langchain';
import { AIMessage,ToolMessage } from '@langchain/core/messages';
import { TeachingModel,failedSearch } from './02-fixtures.ts';

export function buildBudgetAgent(){
  const searchBudget=createMiddleware({
    name:'SearchBudget',
    beforeModel:{
      canJumpTo:['end'],
      hook:state=>{
        const count=state.messages.filter(m=>m instanceof ToolMessage&&m.name==='web_search').length;
        if(count>=3){
          return {
            messages:[new AIMessage('已达到三次检索上限。搜索服务持续失败；缺少价格证据，暂不生成价格结论。')],
            jumpTo:'end' as const
          };
        }
      }
    }
  });
  return createAgent({model:new TeachingModel('repeat'),tools:[failedSearch],middleware:[searchBudget]});
}
