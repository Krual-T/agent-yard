# 从 LLM 调用到可控 Agent

HTML、CSS、TypeScript 制作的 23 镜动画演示，包含中文旁白、单行字幕、章节跳转、倍速与全屏。故事围绕一份价格简报，从原生模型调用讲到工具、ReAct、LangGraph、sandbox、Skill、子智能体和中间件。

画面排版、字数、字号、配色与转场见[制作规范](制作规范.md)，资料与技术边界见 [调研报告](../../wiki/research/langgraph-agent-film/调研报告.md)。完整逐镜旁白由 `src/story.ts` 生成到 `public/media/旁白与分镜.md`。

## 播放

需要 Node.js 24+。

```bash
npm ci
npm run dev
```

打开 <http://127.0.0.1:5199>。空格播放或暂停，左右方向键按旁白段落跳转，F 全屏。没有生成媒体时可观看无声动画预演；有 `public/media/timing.json` 与 `narration.mp3` 时按实测音频播放。

## 执行示例

```bash
npm run verify
```

- `examples/01-native.ts`：原生 HTTP 调用、工具 schema、结果回填与有步数上限的循环。由调用方提供 endpoint、model 与 apiKey，影片不会调用它。
- `examples/02-fixtures.ts`：固定教学模型、搜索和网页工具。A/B/C 的价格为虚构数据，不对应实际服务。
- `examples/03-langgraph.ts`：模型节点、工具节点、条件路由与按线程保存的 checkpoint。
- `examples/04-middleware.ts`：在下一次模型调用前检查搜索次数，三次之后结束主循环。

测试验证编排逻辑，不评价真实模型回答质量。当前预算示例每轮一次搜索、每个请求独立计数；全局子智能体预算和同轮并行搜索需要扩展计数方式。`MemorySaver` 适合演示，跨进程恢复需使用持久化 checkpointer。

sandbox、Skill 和子智能体部分演示工具接口如何组合，影片没有部署云沙箱。`delegate` 是图示中的通用委派名称，Deep Agents 的对应工具名为 `task`。

## 生成旁白与成片

旁白使用 `edge-tts` 的 `zh-CN-YunxiNeural`，发送的内容为公开教学台词。需要联网、uv，以及可运行的 Chromium。FFmpeg 通过脚本固定版本的 `imageio-ffmpeg` 获取。

```bash
npm run story
uv run --script scripts/narrate.py
npm run story
npm run build
npm exec vite preview -- --host 127.0.0.1 --port 5200 --strictPort
```

保持上面的预览服务运行，在另一个终端执行：

```bash
node scripts/render.ts --preview
npm run render
```

输出为 `public/media/agent-film.mp4`，1920 × 1080、24 fps，H.264 + AAC，内含章节信息；字幕已绘入画面，并额外生成 `subtitles.srt`。配音时长约 8 分 22 秒。旁白尚未人工试听，字幕按短句长度分配时长，未做逐词对齐。

可设置 `FILM_URL`、`FILM_CHROME`、`FILM_FFMPEG` 与 `FILM_OUTPUT` 更换服务地址、浏览器、编码器或输出目录。`--resume` 只用于源码、音频和参数完全相同的中断导出。源码变更后使用空目录重新渲染。

`public/media/`、`dist/`、`node_modules/` 与 `.local/` 已忽略，不进入 Git。录制基于 production preview，避免开发服务器热更新打断导出。

## 文件

`src/story.ts` 保存标题与旁白；`src/visuals.ts` 生成 SVG 图示并按时间绘制路径；`src/style.css` 定义三个画面布局；`src/main.ts` 负责播放器和音画同步。导出脚本逐帧设置相同时间轴，因此网页与 MP4 使用同一套画面。
