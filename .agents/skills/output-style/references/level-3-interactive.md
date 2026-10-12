# Level 3: 交互解释

来源：[Ashrya 的 explain-webpage](https://github.com/ashryaagr/karpathy-output-style/blob/main/skills/explain-webpage/SKILL.md) 与 [Nico 的 diagrams.md](https://github.com/nicobailon/visual-explainer/blob/main/plugins/visual-explainer/references/diagrams.md)。以下标出的工作流与交互段落直接复制；宿主交付和依赖处理为本地适配。

页面文字遵循[共同文字规则](level-1-text.md#共同文字规则)。在生成前明确：读者操作什么、什么发生变化、这一变化回答哪个问题。只有切换颜色或展开无关信息的页面，没有增加解释价值。

## 页面工作流（复制自 Ashrya）

以下完整 HTML 工作流用于独立页面。在聊天内展示时，若有 `visualize` 技能，使用其规定的片段、展示入口和资源限制；解释流程保持相同。

1. Find the reader's main question. Choose one example that makes the mechanism
   concrete. Keep facts, assumptions, and unknowns distinct.
2. Create a complete HTML page. Prefer one self-contained file with embedded CSS
   and JavaScript unless the user already has an app or needs separate assets.
3. Add interaction where it teaches: change an input, reveal a step, compare
   scenarios, or watch a mechanism. Show what changed and why. Avoid decorative controls.
4. Use clear hierarchy, readable type, and short explanations. Give controls
   labels, keyboard access, and visible focus. Support narrow screens and reduced motion.
5. Open the page, exercise its controls, and check a narrow viewport. Verify the
   underlying example as well as the appearance. Fix issues and return the HTML
   with a short instruction for opening it. Disclose anything you could not test.

Use animations to direct attention. Keep the page as small as the explanation
allows. Do not publish it unless the user asks.

## 交互方式（选段复制自 Nico）

按理解障碍选择一种或少数几种，不要求全部出现。下面的 `data-*`、类名和函数描述的是可实现的约定，本技能不携带上游运行时；生成时在当前产物内实现实际使用的行为，或使用现有宿主组件。

### Linked highlighting

Elements that share a `data-ref` light up together: a prose term, a node, an edge, a card, a button. Hovering any of them, or focusing a prose term or button, lights all of them while the other shapes dim. Prose terms get `tabindex="0"`. One element can carry several refs (`data-ref="hit miss"`). Link 2–4 key terms per figure, not every noun.

### Stepper and scene player

The most useful interaction for teaching: each step brings its parts forward with a one-line caption. Add Play and a scrub bar and it becomes a scene player, a small explainer video in one file.

Open on the complete picture, because the first viewport must show the answer. One claim per scene; something visibly changes at every step. Never autoplay. Play stays available under reduced motion, because the reader starts it.

这里的 scene player 是可操控的网页演示，属于三级，不代替用户要求的视频文件或旁白。

### Before / after

One drawing, same coordinates, a toggle (`button[aria-pressed]` flips `figure[data-view]`; `.only-before` / `.only-after` groups). The reader sees exactly what moves. Added = `--ok` stroke; removed = `--risk` dashed. For a static version, two panels side by side at the same scale.

### Live figure

Controls that recompute the picture, so the reader feels a setting instead of reading about it: a TTL slider moves the hit rate, the flow-dot split, the load bar, and the headline. A policy toggle is a why-demo: on the same data the bad rule gives a nicer, wrong number.

- One to three controls (`input[type=range]`, `button[aria-pressed]`). Each changes something the reader cares about.
- One pure `model(settings)` feeds the figure, the numbers, and the sentence. Nothing else holds state.
- Default to the real current value and mark it on the scale, so the first screen is still the answer. Print and no-JS show that state with no controls: insert them from JS and hide them in print. Reduced motion keeps the controls live and drops only the transitions.
- Show the formula in the caption or a `<details>`. Label a simplified model "illustrative".
- Model the concept, never copy production logic into the page; a copy drifts.

只有掌握真实当前值时才用它作默认值；否则标注示例参数。用户明确要求复现真实算法时，以其规范或代码为依据，并交代模型简化了什么。示例中的 TTL 与命中率关系必须由明确的工作负载假设和计算支持，不能仅让滑杆带动任意数值。

## 验证与交付（本地适配）

验证控件确实改变同一份模型状态，图、数值和解释随之保持一致。对所选机制检查默认情景及一个会改变结论的边界情景；分步演示检查前进、后退和重置；没有使用的交互无需检查。

在浏览器里检查实际控件、窄屏布局、文字大小和运行错误。图示或模拟的因果关系也要验证，页面能打开不足以证明解释正确。

交付方式随宿主：聊天内呈现可直接操作的可视化，独立页面给出文件与必要的打开说明。回答中点明读者可以改变什么、从结果看懂什么，避免再复制整页文字。无法完成验证时说明具体缺口。
