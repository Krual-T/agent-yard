import { StateGraph,MessagesAnnotation,START,END,MemorySaver } from '@langchain/langgraph';
import { ToolNode } from '@langchain/langgraph/prebuilt';
import { AIMessage } from '@langchain/core/messages';
import { TeachingModel,webSearch,fetchPage } from './02-fixtures.ts';

export function buildGraph(pauseAfterTools=false){
  const model=new TeachingModel();
  const checkpointer=new MemorySaver();
  return new StateGraph(MessagesAnnotation)
    .addNode('model',async state=>({messages:[await model.invoke(state.messages)]}))
    .addNode('tools',new ToolNode([webSearch,fetchPage]))
    .addEdge(START,'model')
    .addConditionalEdges('model',state=>{
      const last=state.messages.at(-1);
      return last instanceof AIMessage && last.tool_calls?.length?'tools':END;
    })
    .addEdge('tools','model')
    .compile({checkpointer,interruptAfter:pauseAfterTools?['tools']:undefined});
}
