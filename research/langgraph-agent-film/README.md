# 从一次调用，到可控 Agent

用 HTML、CSS、TypeScript 制作的 30 镜演示片：56 段中文旁白、219 条按实际逐词时间对齐的字幕，时长约 8 分 32 秒。先展开原生 HTTP、工具声明、参数解析、宿主执行、消息回填和 ReAct 循环，再展示 LangGraph 怎样管理同一套执行职责。

故事始终围绕同一份价格简报。需要生成文件时加入 sandbox，需要复用方法时读取 Skill，需要处理更多检索过程时委派子智能体，最后用连续三次搜索失败引出生命周期中间件。

每镜布局、字数、字号、颜色和转场见[制作规范](制作规范.md)，创作资料与技术依据见[调研报告](../../wiki/research/langgraph-agent-film/调研报告.md)。逐镜台词、代码和运行状态由 `src/story.ts` 生成到 `public/media/旁白与分镜.md`。

## 播放

需要 Node.js 24+。

```bash
npm ci
npm run dev
```

打开 <http://127.0.0.1:5199>。空格播放/暂停，左右方向键按旁白段落跳转，F 全屏；支持章节跳转、倍速与关闭旁白。已有服务时用 `npm run dev -- --port 5201` 选择独立端口。

没有媒体时使用估算时间观看无声预演；生成 `timing.json`、`soundtrack.mp3` 后使用实际声音时码播放。完整成片、SRT、干净旁白、执行记录与截图均在 `public/media/`，此目录不进入 Git。

## 运行与核对执行过程

```bash
npm run trace
npm run verify
```

`trace` 启动临时本地 HTTP 服务，再用原生 fetch 完整运行循环：5 次模型接口请求、1 次搜索、3 次网页读取、10 条消息。输出 `public/media/execution.json`，保留实际请求体、响应、工具执行与回填消息。该服务使用确定性的模型回复和虚构价格，便于按 ID 逐步核对，不需要付费模型凭据。

| 文件 | 内容 |
| --- | --- |
| `examples/01-native.ts` | 原生 HTTP 客户端、工具 schema、错误回填、同轮全部结果完成后继续、最多 12 轮 |
| `examples/02-fixtures.ts` | 固定教学模型与 A/B/C 价格、正常和持续失败的工具 |
| `examples/03-langgraph.ts` | 模型/工具节点、条件边、checkpoint、暂停后按保存的下一节点继续 |
| `examples/04-middleware.ts` | beforeModel 检查已完成搜索次数，达到三次后跳转 end |
| `examples/05-execution.ts` | 真实本地 HTTP 请求、参数校验、函数执行和完整事件记录 |

八项测试覆盖原生多工具 ID 对应、失败回填与步数限制、状态保存、三次搜索后结束、并发请求预算隔离、本地 HTTP 完整执行、暂停恢复，以及 Skill 绘图脚本的计算与来源保留。测试针对编排逻辑；模型质量不在此教学夹具的验证范围。

`MemorySaver` 在同一进程内保存状态；跨进程恢复需更换持久化后端。搜索上限属于当前请求的主循环，示例每轮只搜索一次；并行调用和子智能体的总预算需要另行汇总。

sandbox、Skill、子智能体镜头展示接口与调用关系：`task → 子 Agent → read_file → Skill → execute → sandbox`。Skill 文件与 Python 绘图脚本位于 `examples/skills/price-brief/`，可以直接生成真实 SVG。`npm run trace` 同时生成 `prices.json`，可运行：

```bash
python3 examples/skills/price-brief/plot.py public/media/prices.json public/media/chart.svg
```

本项目没有部署云沙箱或真实子智能体服务；本地运行绘图脚本用于核对输入与文件输出。

## 生成配音与视频

旁白使用 edge-tts 的 `zh-CN-YunxiNeural`，语速 `+14%`。只发送教学台词；需要联网、uv 与 Chromium。FFmpeg 来自脚本锁定的 `imageio-ffmpeg`。

```bash
npm run story
uv run --script scripts/narrate.py
uv run --script scripts/mix-audio.py
npm run story
npm run trace
npm run build
npm exec vite preview -- --host 127.0.0.1 --port 5202 --strictPort
```

保持 production preview 运行，在另一个终端执行：

```bash
node scripts/render.ts --preview
node scripts/verify-film.ts
npm run render
```

导出期间保持 production build 不变。输出为 `public/media/agent-film.mp4`：1920 × 1080、24 fps、H.264 + AAC，含章节信息与画面字幕；另有 `subtitles.srt`。

`narrate.py` 保存服务返回的 WordBoundary 元数据，将全部原文字符与逐词时间对齐，生成网页和 SRT 共用的字幕。对齐不完整会直接报错。配音段间停顿 0.12 秒，镜头末尾 0.25 秒。`mix-audio.py` 只添加八次低音量原创章节提示音，干净旁白保留为 `narration.mp3`。合成语音尚未经过人工试听。

`render.ts --preview` 检查全部 56 段的代码裁切与运行结果区域，`verify-film.ts` 检查全部 219 条字幕、原文完整性、播放器操作与移动端页面宽度。截图和验证结果保存到媒体目录。可以设置 `FILM_URL`、`FILM_CHROME`、`FILM_FFMPEG`、`FILM_OUTPUT`。`--resume` 仅用于来源、声音、参数完全相同且所有已存在片段均导出成功的中断任务；变更后使用空输出目录。

## 画面实现

`src/story.ts` 保存旁白、逐步代码、焦点行和执行输出；`src/visuals.ts` 生成可编辑的 HTML/SVG 场景；`src/style.css` 定义空间、光线、透视和构图；`src/main.ts` 用同一时间轴驱动画面、逐词字幕与播放器。

动画用电影时间直接求值：可以暂停、跳转并逐帧导出。代码镜头保持稳定阅读区；构图改变时用前后景推移衔接。框架接管时合拢已讲过的职责，sandbox 展开执行边界，子任务保留独立上下文。没有使用外部图片或商业音乐。
