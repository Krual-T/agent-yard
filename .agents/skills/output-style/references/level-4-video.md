# Level 4: 旁白视频

来源：[Ashrya 的 explainer-videos](https://github.com/ashryaagr/karpathy-output-style/blob/main/skills/explainer-videos/SKILL.md)、[渲染工作流](https://github.com/ashryaagr/karpathy-output-style/blob/main/skills/explainer-videos/references/workflow.md)，以及 [FutureAtoms 的 video.md](https://github.com/FutureAtoms/karpathy-ladder/blob/main/skills/legible-explainer/references/video.md)。英文段落按标注复制；引擎选择、语言和缺失依赖处理为本地适配。

旁白、字幕和标签遵循[共同文字规则](level-1-text.md#共同文字规则)。观众需要能听懂并跟上可见变化；不要把长文分页朗读当作机制讲解。

## 先选可执行的制作方式（本地适配）

先确认现有渲染器、视频合成工具与旁白能力，再制作分镜。数学、几何或 3Blue1Brown 风格优先现有 Manim；其他风格可用当前已有的视频工具或 Remotion 等引擎。只使用本环境实际可用的工具或技能，不假设本技能附带它们。

旁白优先沿用用户已配置或指定的服务，也可用支持目标语言的本地 TTS。生成一小段，确认读音和节奏合适后再生成全片；只有声音选择会影响结果且现有偏好不足时才询问。调用外部配音服务须遵循当前授权范围；密钥只交给对应客户端，不能写进脚本正文、提示词或交付物。

缺少工具或旁白能力时，说明缺口，提供可编辑分镜和已有的源文件，标明尚未渲染或尚未配音。需要增加服务、安装环境或发生额外费用时，沿用当前会话权限处理。本技能不带 `narrate.py`、专用模板或外部 skill 的隐含依赖。

## 分镜（复制自 Ashrya）

1. Choose one question, the audience, and a useful concrete example. Check the source facts. Default to a short explanation; expand only when the concept needs it.
2. Write a scene table: **visual change | narration | duration**. Start with intuition, work through the mechanism, then test the idea on the example. Animate meaningful changes; keep labels readable and narration concise.

## 旁白与画面（选段复制自 FutureAtoms）

- Say what is on the screen: "This arrow is the query. It points at each key in turn."
- Define each term the first time you say it, then never change the word.

Generate the voice one sentence at a time and record each clip's length; time the animation from those lengths, so each visual lands on the sentence that names it.

A table with one row for each scene. Each scene shows one idea.

| # | Seconds | Narration (exact words) | On screen | Motion |
|---|---|---|---|---|
| 1 | 0 to 6 | "Attention lets each word look at the other words." | A sentence of 5 tokens | Tokens fade in from left to right |

### Look (3Blue1Brown style)

- Dark background, light ink, one accent colour for the thing being explained, a second accent only for contrast.
- Show mechanisms as geometry: vectors as arrows on a plane, a dot product as alignment between two arrows, weights as bar lengths.
- Build up, do not cut: objects move, split, combine and transform into the next state. Fade out a text label before you transform its object, so no garbled glyphs show mid-morph.
- One new object or change at a time, timed to the word that names it. Start each visual on the first word of its sentence, so no second of the video is empty.
- Show where each new quantity comes from when it first appears (for attention: q = W_Q x, k = W_K x, v = W_V x).
- Use one symbol for one thing in narration and on screen (for example √d_k everywhere, with "d_k is the key size" on screen once).
- Math in LaTeX (`MathTex`), set in pieces as the narration reaches them.
- Labels at 28 px or more at 1080p; keep everything inside a 5% title-safe margin.
- Hold the final state for 2 to 3 seconds with the message on screen.

本节的数学风格按题材和用户要求采用。中文用实际音频时长安排镜头，不套英文每分钟词数；语音可按句或自然语段切分，以听感连贯和同步准确为准。允许有意义的停顿与最终状态停留，不要求持续运动。字幕应避开关键标签；不强制背景音乐、固定片头片尾时长或一套字体。

## 构建（选段复制自 FutureAtoms）

- One `Scene` class with a section for each row of the scene plan; read the clip lengths from the timings file and use them as `run_time` and `wait` values.
- Render at 1080p (`manim -qh`). Render the title and recap cards as still frames (`manim -s`) in the same colours and fonts.

这些是已有 Manim 环境的参考方式。分辨率、是否使用片头片尾服从用户要求；实际使用的 timings 文件、场景代码和构建命令要随本次产物生成。普通文字使用支持中文的字体，只有数学排版需要时使用 `MathTex` 及其 LaTeX 依赖。

## 合成示例（复制自 Ashrya）

下面假定本次任务已经生成 `visual-01.mp4` 与对应的 `scene-01.mp3`，各场景分辨率、帧率和音频规格相同。文件名替换成实际路径；这些是产物输入，不是技能自带文件。先用 `ffprobe` 取得音频时长，再按时长安排动画。

```sh
ffprobe -v error -show_entries format=duration -of default=noprint_wrappers=1:nokey=1 scene-01.mp3
ffmpeg -n -i visual-01.mp4 -i scene-01.mp3 -map 0:v:0 -map 1:a:0 -vf "tpad=stop_mode=clone:stop=-1" -c:v libx264 -pix_fmt yuv420p -r 30 -c:a aac -ar 44100 -ac 2 -shortest scene-01.mp4
```

为每个场景重复合成，再按顺序创建 `segments.txt`。内容中的绝对路径须对应真实产物，例如：

```text
file '/absolute/path/to/scene-01.mp4'
file '/absolute/path/to/scene-02.mp4'
```

```sh
ffmpeg -n -f concat -safe 0 -i segments.txt -c copy -movflags +faststart explainer.mp4
ffprobe -v error -show_entries stream=codec_type,width,height -show_entries format=duration -of json explainer.mp4
```

## 验证与交付

以下复制自 Ashrya 的交付步骤：

Watch and listen to the exported MP4. Check the factual explanation, readable diagrams, pronunciation, timing, and scene joins. Deliver the video, editable scene source, narration, and references. If rendering tools or credentials are missing, state which output is complete and supply the remaining commands. An MP3 or storyboard alone is an intermediate result.

以下选自 FutureAtoms 的验证步骤：

- The duration is within 15% of the requested length; there is an audio stream.
- Captions never overlap a label or the card footer; check a frame from every scene and both cards.
- Extract frames (`ffmpeg -vf fps=0.5`) and look at them at full size: text is readable, nothing is cut off at the edges, no glyph is garbled mid-transform, each scene matches its row.
- Transcribe the audio locally (whisper.cpp when installed) and compare with the narration.

本地适配：用户给了严格时长时按严格要求验收，15% 仅作非严格目标的参考。检查实际存在的场景、字幕和卡片；没有卡片无需为检查补做。抽帧命令是采样参数，需要与真实输入、输出路径组成完整命令。抽帧覆盖场景及关键转场，自动转写只能辅助核对内容，不能替代听感验证；当前工具无法听取音频时要明确说明。

先在聊天中给出解释的核心结论，再按宿主支持方式展示视频，附所需源文件与重建命令。没有旁白的视频只能标为无旁白版本，不能声称完成了旁白视频。
