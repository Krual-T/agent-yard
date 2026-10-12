# Level 2: 图解

来源：[FutureAtoms 的 diagram.md](https://github.com/FutureAtoms/karpathy-ladder/blob/main/skills/legible-explainer/references/diagram.md) 与 [Nico 的 Show, don't tell](https://github.com/nicobailon/visual-explainer/blob/main/plugins/visual-explainer/SKILL.md)。标出的英文段落直接复制；工具选择与交付为本地适配。

图中文字遵循[共同文字规则](level-1-text.md#共同文字规则)。先确定读者要看到的关系，再选绘图工具。

## 选择图种（复制自 FutureAtoms）

Use a diagram when the reader must see a shape: an order of steps, who talks
to whom, what contains what, which state follows which. A diagram that only
restates a list in boxes adds nothing; use a list instead.

| The content is | Draw | Layout |
|---|---|---|
| Messages between parties over time (OAuth, TCP handshake, an API call chain) | Sequence diagram | One vertical lifeline for each party, time runs down, numbered arrows |
| Steps with decisions (a deploy pipeline, a support triage) | Flowchart | Top to bottom or left to right, diamonds only for real decisions |
| States and the events that move between them (a TCP connection, an order) | State diagram | States as boxes, events as arrow labels, start and end marks |
| Parts inside parts (a system, a document, a team) | Tree or nested boxes | Root at the top, siblings aligned |
| Data moving through components (a request through a CDN, a cache, an origin) | Data-flow or architecture | Components in columns by tier, arrows labelled with what moves |

## 图要说明什么（复制自 Nico）

- **One claim per figure.** Put each figure in `<figure>`; the `<figcaption>` states the claim in one sentence.
- **Draw the mechanism, not the name.** A request path through a cache beats a box labeled "cache". Label every arrow with a verb: `writes`, `invalidates`, `polls 30s`.
- **Draw the difference.** To compare options, show the edge or box each one adds or removes.
- **Encode state in form.** Shape, position, and pattern, plus color. Never color alone.

`figure` / `figcaption` 用于 HTML；在 Mermaid 或独立图片中，以邻近的简短图注表达同样含义。箭头说明动作或所承载的关系，避免把静态归属误画成数据流。只画来源支持的组件、边界和连线，未确认关系标注为假设。

## 选择实现（本地适配）

- 简单静态流程、时序、层级或状态图，宿主能直接展示时优先 Mermaid。
- 需要精确布局、空间关系、直接标注数值或独立矢量文件时用 SVG。HTML 可作为承载与查看方式，不因此升级成三级。
- 用户要继续拖拽编辑时用 Excalidraw；有对应工具就使用，没有则生成可导入的 `.excalidraw` 文件，并检查导入后的结果。
- 有既有图或用户指定格式时延续它。图多大、用什么颜色和字体由内容、显示位置与用户要求决定。

## SVG 与小屏指导（选段复制自 FutureAtoms）

- Use a `viewBox` and `width="100%"`; set no fixed pixel height. Draw at the size it will show on a desktop panel (about 900 to 1300 units wide), so 1 unit is about 1 px and 13-unit text reads at 13 px.
- Arrowheads: one `<marker>` whose path uses `fill="context-stroke"`, so each arrowhead takes the colour of its own line. (A marker filled with `currentColor` takes the colour of the SVG, not of the line, and gives black heads on blue lines.)
- Straight or orthogonal lines; no curves unless the curve carries meaning.
- Label every arrow with what moves or what happens, in STE: "Sends code_challenge" says what the step does. Names of fields, headers and parameters stay as they are, in mono.
- Keep 24 or more units between parallel arrows and between a label and the next line. No label crosses a line. No two labels touch.
- Give the SVG `role="img"` and a `<title>` that says what the diagram shows.

An SVG scales down with its panel. A wide sequence diagram at 390 px becomes
unreadable text. Choose one:

- wrap the SVG in `<div class="table-wrap">` and give the SVG a `min-width` (for example 760 px) so it scrolls sideways inside the panel and the page does not, and add a mono caption "Scroll sideways to see all parties", or
- draw a second, vertical version for small screens and switch between them with a media query.

The numbered steps list beside the diagram carries the meaning on any screen
and for a screen reader.

尺寸是独立图的参考值，嵌入当前宿主时按实际可读性调整。`table-wrap` 需要在产物内提供 `overflow-x: auto` 等样式，不依赖上游模板；横向滚动提示使用读者的语言。

## 验证与交付（本地适配）

在实际展示方式下看图，确认主要关系完整、箭头准确、文字和连线不相互遮挡，显示尺寸可读。文件型产物用现有渲染器或浏览器查看；聊天内 Mermaid 检查语法与关系，无法取得渲染预览时说明这一限制。

修复已发现的内容或阅读问题；这些问题解决后交付，不为凑迭代次数重复重画。图配上直接回答问题的短说明；用户需要编辑时一并交付源文件。保留一级答案即可说清的内容，别把每一句话都塞进图里。
