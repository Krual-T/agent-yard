export type Kind = "hook" | "call" | "tool" | "dispatch" | "feedback" | "loop" | "burden" | "graph" | "framework" | "search" | "fetch" | "compute-problem" | "sandbox" | "skill-problem" | "skill" | "context" | "subagent" | "composition" | "runaway" | "lifecycle" | "middleware" | "replay" | "close";
export interface Beat { say: string; }
export interface Scene {
  id: string; chapter: string; kind: Kind; title: string; beats: Beat[];
  frame: { layout: 'statement' | 'mechanism' | 'code'; codes: string[] };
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
  }
];

export const scenes: Scene[] = [
  {
    "id": "hook",
    "chapter": "开场",
    "kind": "hook",
    "title": "工具齐全，为什么还在重试？",
    "beats": [
      {
        "say": "我们让 Agent 查询三家服务的价格，生成一份带引用和图表的简报。它已经有了需要的工具，却还在反复搜索。"
      },
      {
        "say": "要解决这个问题，得先看清 Agent 怎样运行。我们从一次大模型调用开始，逐步增加任务需要的能力。"
      }
    ],
    "frame": {
      "layout": "statement",
      "codes": []
    }
  },
  {
    "id": "call",
    "chapter": "从零调用",
    "kind": "call",
    "title": "先调用一次 LLM",
    "beats": [
      {
        "say": "先用原生 HTTP 调用模型。把用户的问题放进 messages，发出请求，再读取返回的回复。"
      },
      {
        "say": "这时模型还没有访问网页。要查到最新价格，我们需要提供一个能读取外部信息的工具。"
      }
    ],
    "frame": {
      "layout": "code",
      "codes": [
        "const res = await fetch(endpoint, {\n  method: 'POST',\n  body: JSON.stringify({\n    model, messages\n  })\n});",
        "const reply = await res.json();"
      ]
    }
  },
  {
    "id": "tool",
    "chapter": "从零工具",
    "kind": "tool",
    "title": "向模型声明搜索工具",
    "beats": [
      {
        "say": "先写一个搜索函数，再把工具名、用途和参数结构告诉模型。模型根据这些描述选择工具。"
      },
      {
        "say": "模型返回工具名 web_search 和查询词。程序接下来要解析这份调用请求，并执行对应函数。"
      }
    ],
    "frame": {
      "layout": "code",
      "codes": [
        "name: 'web_search'\ndescription: '搜索公开网页'\nparameters: { query: 'string' }",
        "name: 'web_search'\narguments: { query: '官方价格' }"
      ]
    }
  },
  {
    "id": "dispatch",
    "chapter": "从零工具",
    "kind": "dispatch",
    "title": "模型选择，程序执行",
    "beats": [
      {
        "say": "收到调用请求后，程序解析参数，找到搜索函数，再调用搜索服务。模型选择工具，程序执行工具。"
      },
      {
        "say": "参数校验、网络请求和错误处理，都由程序负责。实现这些步骤就能让模型调用工具。"
      }
    ],
    "frame": {
      "layout": "mechanism",
      "codes": []
    }
  },
  {
    "id": "feedback",
    "chapter": "从零工具",
    "kind": "feedback",
    "title": "把工具结果发回模型",
    "beats": [
      {
        "say": "搜索完成后，先保留模型发出的调用请求，再追加工具结果。tool call ID 用来对应这次请求和它的结果。"
      },
      {
        "say": "然后再次调用模型。模型看到了搜索摘要，决定打开其中的原始页面，继续获取证据。"
      }
    ],
    "frame": {
      "layout": "code",
      "codes": [
        "messages.push(reply);\nmessages.push({\n  role: 'tool',\n  tool_call_id: call.id,\n  content: JSON.stringify(result)\n});",
        "const next = await llm(messages);"
      ]
    }
  },
  {
    "id": "loop",
    "chapter": "从零 ReAct",
    "kind": "loop",
    "title": "根据工具结果，选择下一步",
    "beats": [
      {
        "say": "把这些步骤放进循环：调用模型，执行工具，回填结果，再调用模型。模型根据新结果选择下一步。"
      },
      {
        "say": "模型可以先搜索，再读取网页，最后回答。这种根据观察继续选择行动的方式，就是本片演示的 ReAct 式循环。"
      },
      {
        "say": "当模型没有发出工具调用时，程序结束循环。同时保留最大步数作为兜底。我们跟踪调用和结果，就能看清运行过程。"
      }
    ],
    "frame": {
      "layout": "code",
      "codes": [
        "const msg = await llm(messages);\nmessages.push(msg);",
        "for (const call of msg.tool_calls) {\n  const out = await dispatch(call);\n  messages.push(toolResult(call, out));\n}",
        "while (steps++ < MAX_STEPS) {\n  const msg = await llm(messages);\n  messages.push(msg);\n  if (!msg.tool_calls?.length) break;\n  await runTools(msg, messages);\n}"
      ]
    }
  },
  {
    "id": "burden",
    "chapter": "为什么用框架",
    "kind": "burden",
    "title": "任务中断以后，怎样继续？",
    "beats": [
      {
        "say": "循环已经能运行。现在进程在第三步中断了，我们需要保存之前的结果，并从已保存的状态继续。"
      },
      {
        "say": "状态恢复、进度事件和步骤路由都需要代码维护。接下来用 LangGraph 统一管理这些运行过程。"
      }
    ],
    "frame": {
      "layout": "statement",
      "codes": []
    }
  },
  {
    "id": "graph",
    "chapter": "为什么用框架",
    "kind": "graph",
    "title": "用图管理状态和步骤",
    "beats": [
      {
        "say": "模型调用和工具执行分别成为图中的节点。条件边检查有没有工具请求，有就执行工具，再回到模型；没有就结束。"
      },
      {
        "say": "配置 checkpointer 后，图可以保存状态。配合线程标识，我们可以恢复任务；流式事件则用来展示运行进度。"
      }
    ],
    "frame": {
      "layout": "code",
      "codes": [
        ".addNode('model', callModel)\n.addNode('tools', runTools)\n.addConditionalEdges('model', route)\n.addEdge('tools', 'model')",
        ".compile({ checkpointer });\n\nconfigurable: { thread_id }"
      ]
    }
  },
  {
    "id": "framework",
    "chapter": "为什么用框架",
    "kind": "framework",
    "title": "创建最小的网络 Agent",
    "beats": [
      {
        "say": "LangChain 的 createAgent 可以直接构建这套标准循环，底层由 LangGraph 执行。先只传入模型和两个网络工具。"
      },
      {
        "say": "这里暂时不配置自定义中间件、sandbox、Skill 和子智能体。我们先完整运行一次搜索与网页读取。"
      }
    ],
    "frame": {
      "layout": "code",
      "codes": [
        "const agent = createAgent({\n  model,\n  tools: [webSearch, fetchPage]\n});",
        "await agent.invoke({ messages });"
      ]
    }
  },
  {
    "id": "search",
    "chapter": "最小网络 Agent",
    "kind": "search",
    "title": "先搜索价格页面",
    "beats": [
      {
        "say": "模型调用 web_search，查询三家服务的官方价格页。工具返回页面地址和摘要。为方便复现，这里使用固定教学数据。"
      },
      {
        "say": "模型收到结果后，选择网页读取工具，把刚才查到的地址作为参数，继续读取原文。"
      }
    ],
    "frame": {
      "layout": "mechanism",
      "codes": []
    }
  },
  {
    "id": "fetch",
    "chapter": "最小网络 Agent",
    "kind": "fetch",
    "title": "读取原文，核对价格",
    "beats": [
      {
        "say": "网页读取工具逐页返回价格、单位和适用条件。模型核对三份结果，保留页面来源，然后生成带引用的文字回答。"
      },
      {
        "say": "这个网络任务已经完成。接下来增加一项要求：统一价格口径，计算差额，再生成一张对比图。"
      }
    ],
    "frame": {
      "layout": "mechanism",
      "codes": []
    }
  },
  {
    "id": "compute",
    "chapter": "加入 sandbox",
    "kind": "compute-problem",
    "title": "需要执行代码，生成图表",
    "beats": [
      {
        "say": "模型可以生成计算和绘图代码。要得到计算结果与图表文件，程序还需要提供执行代码的工具。"
      },
      {
        "say": "代码会访问文件、使用网络并消耗资源。我们把执行放进 sandbox，限制它能访问的内容和使用的资源。"
      }
    ],
    "frame": {
      "layout": "statement",
      "codes": []
    }
  },
  {
    "id": "sandbox",
    "chapter": "加入 sandbox",
    "kind": "sandbox",
    "title": "在 sandbox 中执行代码",
    "beats": [
      {
        "say": "模型调用 execute，程序把命令交给 sandbox。代码在里面读取价格数据、计算差额并生成图表，再把输出和文件路径返回模型。"
      },
      {
        "say": "execute 是模型调用的工具，sandbox 是代码运行的环境。隔离边界由具体执行后端、权限和资源配置决定。"
      }
    ],
    "frame": {
      "layout": "mechanism",
      "codes": []
    }
  },
  {
    "id": "skill-problem",
    "chapter": "加入 Skill",
    "kind": "skill-problem",
    "title": "每次都要重复说明流程吗？",
    "beats": [
      {
        "say": "下一次制作简报，仍然要说明引用格式、价格口径和出图方法。把所有要求常驻在提示里，也会增加上下文长度。"
      },
      {
        "say": "我们把可复用的说明、脚本和模板放进一个目录，相关任务再读取它。这就是接下来加入的 Skill。"
      }
    ],
    "frame": {
      "layout": "statement",
      "codes": []
    }
  },
  {
    "id": "skill",
    "chapter": "加入 Skill",
    "kind": "skill",
    "title": "通过 Skill 复用流程",
    "beats": [
      {
        "say": "模型通过 read_file 读取 Skill 的说明，了解核对来源、统一口径和生成简报的步骤，再选择对应工具执行。"
      },
      {
        "say": "在这个例子里，Skill 包含绘图脚本，模型会通过 execute 在 sandbox 中运行它。纯文字 Skill 可以只包含说明。"
      }
    ],
    "frame": {
      "layout": "mechanism",
      "codes": []
    }
  },
  {
    "id": "context",
    "chapter": "加入子智能体",
    "kind": "context",
    "title": "主上下文积累了太多检索过程",
    "beats": [
      {
        "say": "资料增加到几十页以后，网页全文、失败重试和中间结果都会进入主上下文。写简报时，需要的信息被大量过程细节包围。"
      },
      {
        "say": "可以把价格核验交给另一个智能体，让它在独立上下文中完成检索，只返回事实、来源和适用条件。"
      }
    ],
    "frame": {
      "layout": "mechanism",
      "codes": []
    }
  },
  {
    "id": "subagent",
    "chapter": "加入子智能体",
    "kind": "subagent",
    "title": "委派子任务，隔离上下文",
    "beats": [
      {
        "say": "主 Agent 通过 delegate 工具提交任务。背后的子智能体运行自己的模型和工具循环。Deep Agents 提供的对应工具叫 task。"
      },
      {
        "say": "我们给子智能体配置核验需要的工具和 Skill。它完成后返回核查摘要与来源，主 Agent 继续汇总；这些额外调用也会增加成本。"
      }
    ],
    "frame": {
      "layout": "mechanism",
      "codes": []
    }
  },
  {
    "id": "composition",
    "chapter": "看清组合关系",
    "kind": "composition",
    "title": "这些能力通过工具接口组合",
    "beats": [
      {
        "say": "现在可以展开调用关系：主 Agent 委派子任务，子智能体读取 Skill，再通过 execute 在 sandbox 中运行脚本，返回图表和证据路径。"
      },
      {
        "say": "Skill 提供知识和流程，sandbox 提供执行环境，子智能体承担委派任务。它们通过工具接口配合，具体依赖由任务决定。"
      }
    ],
    "frame": {
      "layout": "mechanism",
      "codes": []
    }
  },
  {
    "id": "runaway",
    "chapter": "最后一个故障",
    "kind": "runaway",
    "title": "搜索失败以后，还在继续重试",
    "beats": [
      {
        "say": "现在让搜索服务持续返回错误。模型已经连续检索三次，每次都失败了，却还想换个关键词继续搜索。"
      },
      {
        "say": "我们增加一条运行规则：主循环最多检索三次，达到上限就结束，并说明还缺哪些资料。这个规则需要程序保证执行。"
      }
    ],
    "frame": {
      "layout": "statement",
      "codes": []
    }
  },
  {
    "id": "lifecycle",
    "chapter": "控制生命周期",
    "kind": "lifecycle",
    "title": "在下一次模型调用前检查状态",
    "beats": [
      {
        "say": "如果把停止做成工具，就要等模型选择它。这里需要程序在每次调用模型之前检查状态，主动决定是否继续。"
      },
      {
        "say": "模型调用前后、工具执行前后，都是执行器可以介入的位置。中间件通过这些生命周期钩子检查状态、修改调用或结束运行。"
      }
    ],
    "frame": {
      "layout": "mechanism",
      "codes": []
    }
  },
  {
    "id": "middleware",
    "chapter": "加入中间件",
    "kind": "middleware",
    "title": "检索达到三次，结束主循环",
    "beats": [
      {
        "say": "在 beforeModel 钩子里，统计当前状态中已完成的检索。少于三次就继续，达到三次就追加结束说明，并跳转到 end。"
      },
      {
        "say": "计数来自当前运行的状态，各个请求分别计算。本例限制主循环；如果还要限制所有子智能体的总调用量，需要传递并汇总预算。"
      }
    ],
    "frame": {
      "layout": "code",
      "codes": [
        "beforeModel: {\n  canJumpTo: ['end'],\n  hook: (state) => {\n    // 检查已完成的检索次数\n  }\n}",
        "if (countSearches(state) >= 3) {\n  return {\n    messages: [limitMessage],\n    jumpTo: 'end'\n  };\n}"
      ]
    }
  },
  {
    "id": "replay",
    "chapter": "重放与验证",
    "kind": "replay",
    "title": "第三次失败后，程序结束运行",
    "beats": [
      {
        "say": "重新运行相同故障。第三次检索结果回填后，中间件在下一次模型调用之前结束循环，返回失败说明和缺少的资料。"
      },
      {
        "say": "这些钩子还可以记录日志、按状态选择工具、包住调用处理错误。需要等待人工确认时，可以结合 LangGraph 的中断与恢复。"
      }
    ],
    "frame": {
      "layout": "mechanism",
      "codes": []
    }
  },
  {
    "id": "close",
    "chapter": "收束",
    "kind": "close",
    "title": "根据任务的问题，增加能力",
    "beats": [
      {
        "say": "这次演示依次解决了信息获取、连续行动、状态管理、代码执行、流程复用和任务委派的问题。每一步都保留了模型调用工具的基本循环。"
      },
      {
        "say": "最后，当我们需要规定什么时候继续、暂停或结束时，就通过中间件控制循环的生命周期。先明确具体问题，再选择需要的机制。"
      }
    ],
    "frame": {
      "layout": "statement",
      "codes": []
    }
  }
];

export function captionParts(text:string):string[]{
  const parts:string[]=[];
  for(const phrase of text.match(/[^，。！？；：]+[，。！？；：]?/g)??[text]){
    let start=0;
    while(start<phrase.length){
      let end=Math.min(phrase.length,start+22);
      if(end<phrase.length&&/[A-Za-z0-9_]/.test(phrase[end-1])&&/[A-Za-z0-9_]/.test(phrase[end])){
        const tail=phrase.slice(start,end).match(/[A-Za-z0-9_]+$/)?.[0]??'';
        if(tail.length<end-start)end-=tail.length;
      }
      const chunk=phrase.slice(start,end);
      if(parts.length&&parts.at(-1)!.length+chunk.length<=22)parts[parts.length-1]+=chunk;
      else parts.push(chunk);
      start=end;
    }
  }
  return parts;
}

export interface TimedBeat extends Beat { start: number; end: number; }
export interface TimedScene extends Scene { start: number; end: number; beats: TimedBeat[]; }
export interface TimingFile { duration: number; scenes: { id: string; start: number; end: number; beats: { start: number; end: number }[] }[]; }
export function makeTimeline(timing?: TimingFile): TimedScene[] {
  let cursor = 0;
  return scenes.map(scene => {
    const saved = timing?.scenes.find(s => s.id === scene.id);
    const start = saved?.start ?? cursor;
    const beats = scene.beats.map((beat,i) => {
      const span = saved?.beats[i];
      const begin = span?.start ?? cursor;
      const end = span?.end ?? begin + Math.max(7, beat.say.length / 4.8 + 0.8);
      cursor = end;
      return { ...beat, start: begin, end };
    });
    const end = saved?.end ?? cursor + (scene.kind === 'close' ? 3 : 1.2);
    cursor = end;
    return { ...scene, start, end, beats };
  });
}
