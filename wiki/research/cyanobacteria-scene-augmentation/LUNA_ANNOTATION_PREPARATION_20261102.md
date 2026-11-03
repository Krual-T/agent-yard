---
type: Research Record
title: 蓝藻三类标注：Luna 前置准备与操作指令
description: 3090项目内Python与Gradio双Luna标注审核；旧范围三组映射0/1/2，明确图片附件与Schema，通过单图、存疑双方案、中文备注，全量暂停
status: draft
tags: [cyanobacteria, annotation, segmentation, luna, color-clustering]
sources:
  - id: owner-request-20261102
    resource: conversation://codex/01a19b00-3b0e-76c3-ae9f-fb7a0ba34790
    author: human:tang-shaokun
  - id: previous-probe
    resource: COLOR_PARTITION_PROBE_20261030.md
    author: process:codex
  - id: openai-luna
    resource: https://developers.openai.com/api/docs/models/gpt-6-luna
    author: OpenAI
  - id: openai-vision
    resource: https://developers.openai.com/api/docs/guides/images-vision
    author: OpenAI
  - id: slic
    resource: https://www.epfl.ch/labs/ivrl/research/slic-superpixels/
    author: EPFL
  - id: luna-draft-pilot
    resource: file:///home/Shaokun.Tang/.codex/visualizations/2026/11/02/01a19b00-3b0e-76c3-ae9f-fb7a0ba34790/luna-annotation/pilot-luna/
    author: process:codex-gpt-6-luna
  - id: v1-inventory
    resource: file:///home/Shaokun.Tang/.codex/visualizations/2026/11/02/01a19b00-3b0e-76c3-ae9f-fb7a0ba34790/v1-annotation-source.json
    author: process:codex-gpt-6-luna
  - id: v1-runtime
    resource: file:///home/Shaokun.Tang/.codex/visualizations/2026/11/02/01a19b00-3b0e-76c3-ae9f-fb7a0ba34790/v1-dual-luna/
    author: process:codex
  - id: dual-agent-method
    resource: https://docs.cvat.ai/docs/qa-analytics/manual-qa/
    author: CVAT
  - id: masked-color-owner-request-20261103
    resource: conversation://codex/01a19b00-3b0e-76c3-ae9f-fb7a0ba34790
    author: human:tang-shaokun
  - id: masked-color-pilot-10
    resource: file:///home/Shaokun.Tang/.codex/visualizations/2026/11/02/01a19b00-3b0e-76c3-ae9f-fb7a0ba34790/v1-masked-color-pilot-10/
    author: process:codex
  - id: human-review-pilot-10
    resource: file:///home/Shaokun.Tang/.codex/visualizations/2026/11/02/01a19b00-3b0e-76c3-ae9f-fb7a0ba34790/v1-human-review-pilot-10/
    author: process:codex
---

# 蓝藻三类标注：Luna 前置准备与操作指令

2026-11-02，汤少坤希望使用 **GPT-6 Luna（`gpt-6-luna`）**，沿颜色分区的方法辅助标注，前置准备应让它通过简单操作完成识别。本人明确：**反光区域如果无法识别，可以归背景类。** 2026-11-03，本人确认轻重按“藻体的局部视觉浓重感”综合判断，并再次要求通过项只展示一张、备注使用中文；具体样例仍由本人逐张复核。

## 当前开发与审核入口：3090 项目内 Gradio

2026-11-03，本人明确要求代码写在 **3090，不能在 ThinkPad 开发**，优先用 Python 快速构建 Gradio，并与蓝藻项目放在一起。当前源码、环境、测试和服务均已迁到 `hhu-lab-3090-tsk`，固定目录为 `/home/tsk/projects/cyanobacteria_mae/tools/luna_annotation`。父训练项目仍没有 Git 仓库，本工具目录单独维护 Git，已集成到本地 `main`，初版 `9297372`、卡片修复 `107eb14`；开发分支为 `user/tangshaokun/luna-annotation-gradio`。LifeKernel 的 `scripts/cyanobacteria_*` 仅保留迁移前实现，后续改工具应在 3090 进行。

服务使用工具自己的 `.venv`（Python 3.13、Gradio 6.31.0，依赖锁定），不改父项目训练环境。批次位于 `/home/tsk/projects/cyanobacteria_mae/experiments/luna_annotation/pilot-10-human-review`；服务器绑定 `127.0.0.1:7860`，通过 SSH 转发访问 [Gradio 人工复核页](http://127.0.0.1:8772/)。启动与调用方式、JSON 示例和完整约束见工具目录的 `README.md`。ThinkPad 旧 `8770` 审核服务已停止。

10 张历史结果已迁移，正式队列仍为 **1 已采纳、9 待复核、0 待重评估**，机器通过 4、存疑 6。实际并发配置为标注 2、审核 2，模型 supervisor 停止；页面改并发不会启动它。迁移核对了 10 张原图 SHA-256、当前材料路径、机器与人工队列内容，以及第一份人工采纳的 5 个导出文件哈希。原请求、历史规则和已采纳文件保持原样，旧路径元数据另存 `history/pre-migration-to-3090/`。

Gradio 复用原 SQLite 队列和像素制图逻辑，33 项工程测试通过。在独立副本完成了通过项单图、存疑项四预览、采纳标注员、采纳审核员、停放、卡片按需加载与两个并发独立配置的浏览器验证；正式队列没有被这些测试采纳。每五秒只轮询计数，切换图片时清空旧详情；无待评图片时可手动刷新。页面可展开本张实际图片清单、角色规则版本与两个完整 Schema。

### 3090 单张实调与卡片歧义修复

`r4-integration-one` 用通用 r4 规则重新评估 `DJI_20250408140742_0072_V.jpeg`，标注和审核分别实际附 4、5 张图片，没有加入 C=2 的本人答案。标注员给 A/B/C=1/1/0；审核员维持该映射但判存疑，理由把 C 卡片大部分描述为暗色水面。该结论仍与本人确认的 C=2 冲突，不能视为图像质量验收通过。首次审核在 180 秒超时并终止进程组，单独重试审核、放宽到 600 秒后返回完整中文提案，进入独立人工队列，没有替换正式 10 张。

检查实际卡片可见：C 组原色像素主要位于角落，原卡片右侧的大片暗色实际上是人为压暗的非 C 区域。模型对 C 的暗水描述与这些排除区域相符，主控据此判断存在将非组区域误认成组内容的输入歧义；这不证明全部判级误差都由卡片引起。新卡片格式 `original-and-isolated-rgb/v2` 让非本组区域统一为浅灰，仅当前组保持原色，图上标明 `gray = excluded`；任务中的中文 `card_guide` 说明这些像素不代表水面、藻体或反光，不参与判级。移除右侧人为边缘染色，保留组内原始 RGB；原尺寸图和组 ID 不变，分级 Prompt 不变。

新材料对照批次为 `/home/tsk/projects/cyanobacteria_mae/experiments/luna_annotation/r4-card-v2-integration-one`，材料格式与未变更的规则、原图／组 ID 哈希记录在 `material-change.json`。历史 10 张继续保留旧卡片及旧模型原文，Gradio 的卡片说明明确历史暗色也是排除区域。

**15:56，新卡片双 Luna 实调完成：两者均为 A/B/C=1/2/1，审核 `pass`。** 标注员已将 C 定位到右上方可辨藻体，未再将大片排除区域作为暗水；但轻度 1 仍与本人确认的 C=2 冲突。因此调用、结构化返回和串行入队验证通过，**该图的轻重判级回归未通过**，两模型一致不能代表正确。两次隔离实调各为 1 待人工复核、0 采纳，没有导出最终掩膜，结束后写入 `STOP`。各批次 `integration-validation.json` 和正式 10 张批次的 `model-call-validation.json` 记录工程与判级的不同结论。V1 全量继续暂停，不因这次机器通过而恢复。

工具交付后已回收 3090 的开发工作树，保留 `main`、主题分支和提交；正式 Gradio 从固定工具目录运行。测试副本的服务与 SSH 转发已停止。

## 当前流程：旧范围内三组映射

2026-11-03，汤少坤看过旧流程的存疑分区后提出：**直接根据之前的标注范围聚类，其他区域设置为背景；模型只需判断三个颜色组分别是 0、1 还是 2。** 随后要求改好 pipeline，用 10 张查看效果，并提出并发运行。该要求取代下文旧流程的全图 SLIC 局部编号方法；原 1200 张批次继续暂停。

实现复用原有标注、流水线与人工审核逻辑，以及 SQLite 领取、串行审核和导出门禁。当前规则为 3090 工具目录的 `cyanobacteria_masked_color_rules.md`，版本 `cyanobacteria-masked-color-20261103-r4`；[迁移前规则快照](../../../scripts/cyanobacteria_masked_color_rules.md)保留在 LifeKernel。r4 使用本人确认的局部视觉浓重感，取消以稀疏／致密为主判据，通用提示词不包含待评图片的预设答案。输入是 V1 完整原图与同名旧二值掩膜，保留原尺寸像素网格：

1. **旧掩膜非零处为候选范围，范围外固定 0。** 校验两图尺寸、EXIF 方向及二值编码，不缩放旧标签；接受灰度 0/1 或 0/255，拒绝空候选范围。旧标注的遗漏与边界误差会继承，本轮不扩展原范围。
2. **仅在候选内逐图拟合 Lab a*b* 的 K=3。** 固定 seed `20261103`，最多采样 60000 个前景像素，程序回填全部原尺寸像素。三个组按平均归一化 ExG 排成 A/B/C，保存本图中心与拟合信息；不再切 SLIC、连通块或局部 R 编号。实际颜色不足三种时只保留存在的组。
3. **Luna 给 A/B/C 分别填 0/1/2。** 同一组可以包含多个不连通片，多个组可以同类，不强制每图三类齐全。旧范围内仍可判 0；只有反光导致藻体无法辨认时才归背景，少量亮点或局部反光不改变仍可辨藻体的等级。组内难以统一时先给提案、用中文写明疑点，由审核员判存疑，不增加分组。
4. **另一个独立 Luna 上下文审核并给出第二份方案。** 同图先标注再审，跨图并行。审核结论为 `pass` 或 `suspect`，存疑引用 A/B/C 及可见依据；两种结论都必须附完整 `proposal`。范围外的岸上目标、同组不连通，或不同物体都可归 0，本身不再触发存疑。两份方案一起进入人工队列，人工选择后才导出原尺寸 0/1/2；机器通过本身不触发最终导出。

旧全量运行总并发为 2：1 个标注员、1 个审核员，在途上限 2。第一轮三组试跑使用 2 标注＋2 审核。当前两个阶段分别用 `--producer-workers` 和 `--reviewer-workers` 配置，各允许 0～16；每个 worker 有独立领取身份，防止重复领取和自审。实际模型全部为 `gpt-6-luna`、medium。

### 串行队列与人工选择

2026-11-03，本人进一步要求：审核存疑时仍应给出认为正确的标注；两名 Luna 串行生产，第二名同时消费原稿、生产审核方案。本人通过 HTML 每次只复核一张，采纳其中一人或加入待重评估队列；暂不启动重评估消费者，并要求两阶段并发可分别配置。

```text
输入待办 → Luna 标注 A → 队列一：待机器审核
                         ↓ Luna 审核 B：通过/存疑＋完整方案
                       队列二：待人工复核
                         ├─ 采纳 A 或 B → 导出原尺寸 0/1/2
                         └─ 待重评估 → 仅持久保存，消费者禁用
```

审核入口为 3090 工具目录的 `app.py`（Gradio）；原 [HTTP 脚本](../../../scripts/cyanobacteria_review.py)和[HTML](../../../scripts/cyanobacteria_review.html)仅为迁移前实现。通过且类别及反光列表一致时，默认只加载**一张标注图**，提供“采纳此标注”；原图、聚类、旧范围与全部卡片点击后加载。存疑项展示当前场景、A/B/C 聚类、两份方案、组到类别的映射及审核依据，共四张预览，可分别采纳 A/B。每五秒只刷新计数。点击任一决议后持久化并进入下一张，重复或过期提交会拒绝。

采纳记录保存所选角色、备注、时间和版本，导出掩膜、反光背景掩膜及来源说明，并更新 `accepted.jsonl`。即使机器判存疑也可由人工采纳其中一份方案。待重评估项只记录在 SQLite，不导出、不调用模型。原稿、第二份方案和机器审核原文全部保留。机器 `all_reviewed=true` 与人工 `human_counts.pending=0` 分别表示机器环节和人工环节完成。

页面的两个“保存”按钮只更新各自阶段，并发配置保存到 SQLite，运行中的 supervisor 持续读取。设为 0 停止该阶段领取新任务，已有调用完成后退出；再改为正数可由仍运行的 supervisor 恢复。两阶段都为 0 时保持等待。已处理完模型任务、已停止或带 `STOP` 的运行不会因修改并发自动重启，仍须执行 `run`。在途任务上限为 `max(1, 标注并发 + 审核并发)`，审核暂停时可阻止标注无限堆积。

### 如何调用 GPT-6 Luna

脚本通过 Python `subprocess` 启动 **3090 已登录的 Codex CLI**；使用其既有模型服务配置，不在源码或 Gradio 中保存 API key。每张图、每个角色分别执行一次 `codex exec`，固定 `--model gpt-6-luna`、medium、`--ephemeral`、只读沙箱，关闭应用及无关 MCP。服务器未配置桌面 MCP，不能添加缺少 transport 的 `mcp_servers.<名称>.enabled=false` 表；3090 实现使用整表覆盖 `-c 'mcp_servers={}'`。图片逐项作为真实 `--image` 附件传入，冻结的 `RULES.md`、任务元数据和角色材料从标准输入传入；`--output-schema` 限定完整 JSON，`--output-last-message` 保存原始回复。新 r4 审核调用形式如下，实际附件列表见每次请求文件：

```bash
codex exec --model gpt-6-luna --sandbox read-only --ephemeral \
  -c 'model_reasoning_effort="medium"' \
  -c 'mcp_servers={}' --disable apps \
  --output-schema /任务目录/reviewer.schema.json \
  --output-last-message /任务目录/本次审核.json \
  --image /任务目录/scene.jpg --image /任务目录/bloom-range.jpg \
  --image /任务目录/groups.jpg --image /任务包/regions-01.jpg \
  --image /任务目录/draft-overlay.png -
```

程序校验完整组映射、值域、反光必须属于背景、审核结论和依据的一致性。r3 新输出的备注、审核理由须含中文；纯英文会被拒绝并保留调用记录。通过时两份方案的类别及反光列表必须一致；需要改任何一项应判存疑，防止单图界面隐藏分歧。每次调用留存请求元数据、实际图片路径、规则版本、schema、原始回复和事件日志。超时终止该调用的整个进程组；图片失败单独保留并可 `retry`，其他图片继续。两个角色上下文分离，但同模型可能共享偏差，仍需人工选择。

### 模型实际收到什么、怎样完成标注

模型的标注接口是**返回组到类别的 JSON 映射**。程序提前准备好固定像素组，模型不需要画多边形、操作 HTML 或自己生成图片。任务材料包含组名、对应编号、位置、范围、图片附件列表和规则；r4 不再把全为 0 的空白模板传给模型，避免将字段示例误读成建议答案。

既有 10 张试跑均带一张草案参考图，因此标注员有 5 张真实附件，审核员有 6 张。该图标为待本人确认，并使用旧版 sparse／dense 措辞；新 r4 批次默认不附此图，改用 4 张／5 张附件，待本人确认分级参考图后再配置：

| 顺序 | 附件 | 用途 |
| --- | --- | --- |
| 1 | `scene.jpg` | 保留完整场景的原色预览，最长 1600×1200；原尺寸原图另外保存在任务包 |
| 2 | `bloom-range.jpg` | 原图与旧二值候选范围的对照，预览最长 1920×1440 |
| 3 | `groups.jpg` | 带 A/B/C 的聚类总览，预览最长 1920×1440，人工颜色只用于定位 |
| 4 | `regions-01.jpg` | 全部三组卡片合在一页，每组左侧完整原色；新版右侧仅该组保持原色，浅灰为非组区域，历史卡片采用压暗非组区域 |
| 旧试跑第 5 张 | `reference-01.jpg` | 未经本人确认的草案样例，r4 新批次默认不再附上 |
| 审核额外一张 | `draft-overlay.png` | 程序按原稿映射生成的叠加预览；审核员还收到原稿 JSON |

全部原尺寸像素都保留在 `image.png` 和 `region-ids.png`，掩膜导出不使用缩略图坐标。多个不连通片可属于同一组。每组给一个值是当前方法的粒度上限；同组混合轻重时，两名 Luna 说明疑点，人工可以停放待重评估。

### 返回 Schema 与实际 JSON

Schema 由 3090 工具的 `cyanobacteria_pipeline.output_schema` 根据每张任务的实际组名生成，调用前写入 `producer.schema.json`／`reviewer.schema.json`，通过 `--output-schema` 传给 Codex CLI；[LifeKernel 旧实现快照](../../../scripts/cyanobacteria_pipeline.py)保留作历史。所有对象都禁止额外字段，列出的字段全部必填；`image` 锁定本图文件名，`assignments` 恰好覆盖实际组名且值为整数 0/1/2，反光组名只能来自这些组。下列是**格式示例，不是某张图片的标注结果**。

迁移前导出的完整 Schema 与中文示例保存在 ThinkPad 的 `v1-human-review-contract-r4/`，相邻 `v1-human-review-tool-r4/` 为历史执行快照。当前完整 Schema 可在 Gradio 展开查看，示例位于 3090 工具 `README.md`。既有 10 张继续保留原始 r1/r2 与单张 r3 纠错结果，未以 r4 追溯覆盖；新 Prompt 的图像质量需另行验证。

标注员返回：

```json
{
  "image": "示例.jpeg",
  "assignments": {"A": 0, "B": 1, "C": 1},
  "glare_background_groups": [],
  "note": "A组为普通水面；B组藻体观感淡薄；C组暂判轻度，局部厚重感仍有疑点。"
}
```

审核员返回：

```json
{
  "schema": "cyanobacteria-audit/v1",
  "image": "示例.jpeg",
  "verdict": "suspect",
  "issues": [
    {"groups": ["C"], "reason": "C组虽面积较小，但原色中有明显浓实、厚重的藻质感，建议重度。"}
  ],
  "note": "建议将C组从轻度改为重度，交人工比较两份方案。",
  "proposal": {
    "assignments": {"A": 0, "B": 1, "C": 2},
    "glare_background_groups": [],
    "note": "A组为普通水面；B组观感淡薄；C组呈现明显厚重感。"
  }
}
```

`glare_background_groups` 只记录因反光不可辨而判 0 的组，普通水面判 0 时为空。`issues[].groups` 定位疑点；全图范围问题允许空列表。通过与存疑都返回完整 `proposal`，审核员不只给改动项。

审核过程是：在原图定位每组并形成判断，检查原稿类别与反光列表，再给完整第二方案。`pass` 要求有图像依据、无未解决疑点、两方案一致且 `issues=[]`；`suspect` 至少给一条具体理由，可以保留原映射但说明仍存疑，也可以修改方案。模型之间一致不替代图像证据。

### 哪些工具负责画图与入队

| 程序入口 | 具体动作 |
| --- | --- |
| `cyanobacteria_annotation.prepare_masked_colors` | 在旧范围内聚类，保存原尺寸组编号图及全部观察材料 |
| `cyanobacteria_pipeline.decode_assignments`、`submit` | 校验标注员 JSON，按固定像素组生成 `draft-overlay.png`，提交队列一 |
| `cyanobacteria_pipeline.decode_group_audit`、`audit_job` | 校验审核 JSON 与完整提案，生成 `reviewer-overlay.png`，提交队列二 |
| `cyanobacteria_annotation.preview_decisions` | 按类别表查每个原尺寸组像素，用固定调色板叠加到原图 |
| `cyanobacteria_pipeline.human_decide`、`cyanobacteria_annotation.export` | 人工采纳后，把所选映射应用到原尺寸组编号图，导出 0/1/2 掩膜 |

例如某像素的组编号属于 C，选定方案 C=2，程序将该像素写为 2；组编号 0 的范围外像素始终写 0。JSON Schema 管结构，程序另外验证组名完整性、反光属于背景、中文备注和通过时两方案一致。工程校验通过后才交给人工，最终类别判断仍由看图复核完成。

### 历史：迁移前的试跑入口

ThinkPad 的 `v1-human-review-pilot-10/` 最初沿用同 10 张图及真实 Luna 原稿，以 `producer-origin.json` 标明来源，另调用 10 次审核员生成 r2 第二方案。执行快照依次为相邻 `v1-human-review-tool/`、`v1-human-review-tool-r2/`、`v1-human-review-tool-r3/`；r3 增加本人的反光纠错。当时页面为 `http://127.0.0.1:8770/`，现已停止并迁到上文 3090 Gradio。原始试跑、旧审核和 1200 张暂停批次均保留。人工操作测试使用独立队列，正式队列的采纳由本人执行。

**11:08，10 次新审核全部完成，无调用错误：机器判通过 4、存疑 6，其中 5 张的第二方案与原稿类别映射不同。** 所有图片仍为待人工复核，已采纳 0、待重评估 0，没有生成正式训练掩膜；有效并发配置为标注 2、审核 2。第 8 张已不再仅因普通水面未被旧掩膜覆盖而判存疑，但第 2 张仍维持 `1/2/0` 并通过，此前对 C 被判反光背景的视觉疑问没有因此消除。机器结论仍不代表标注准确率。

### 本人复核：少量反光、单图通过项与中文备注

2026-11-03，本人认为流程大致可行，并明确指出 `DJI_20250408140742_0072_V.jpeg` 的 **C 区域明显为重度 2，反光只占少量**，不能因为存在反光便标背景；同时要求审核通过时只展示一张，备注使用中文。本条取代该图先前两名 Luna 一致给出的 C=0 和通过结论；这是对具体 C 组的确认，其他图片的 C 类别仍需分别判断，也不代表通用轻重标准已经全部确认。

已按 r3 对这一张分别重新调用标注员和审核员，**14:17 完成，两者均给 A/B/C＝1/2/2、反光背景列表为空，审核通过**。两份新备注明确局部少量反光不妨碍辨认 C 组致密藻体。该任务旧派生材料及队列记录保存在 `jobs/000002/history/r2-before-owner-correction/`，旧请求和原始回复保持原样；`owner-feedback.json` 记录本人的纠正，人工修订号递增以拒绝旧页面提交。其他图片未重跑，重评估消费者未启动。

本人在本轮前已采纳第一张的审核员方案，该决议和导出文件均保留；纠错重跑完成时，正式队列为 1 已采纳、9 待人工复核。旧第 7、9、10 张原稿中的英文备注补充 `note_zh` 用于中文展示，原始英文和类别映射保留，新模型输出直接要求中文。通过项单图与存疑项双方案的浏览器切换使用独立队列验证，正式队列未被测试操作采纳。31 项工程测试通过，增加了中文门禁、通过方案一致性、重跑期间不展示未完成任务，以及旧备注翻译保留原文的检查。

随后本人指出“少量反光不影响判为重度”的提示词表述有误，要求先展示拟用 prompt，由本人审核后再改。待审方向是分开判断组的位置、可辨内容和藻体轻重：反光只影响可辨认性，不能以反光多少推导等级。上述 r3 仍待修订；该次重跑已在输入规则中提供本人确认的 C=2，因此只能作为遵从纠正的记录，不能视为独立识别能力验证。具体 C=2 的本人确认继续保留，通用提示词不写入待评图片的预设答案。

本人进一步纠正：轻重也不能按稀疏程度简单区分，有时藻体区域很小，但人眼仍明显觉得更厚重、更严重，希望准确描述这种视觉判断。随后认可“藻体的局部视觉浓重感”及小而厚重／大而淡薄的区分，批准据此调整提示词；这不表示已经逐张审核所有样例。

本轮 27 项工程测试通过，覆盖独立并发配置和运行中恢复、人工选择任一完整方案、存疑也能人工采纳、过期提交拒绝、重评仅停放、导出门禁和 HTTP 资源访问边界。浏览器在隔离队列实际完成采纳 A、采纳 B、待重评估，保存后的状态为 2 已采纳、1 待重评估，刷新仍保留；正式队列没有执行这些操作。桌面与窄屏检查均只含当前图的四张预览，原图和卡片按需加载，状态轮询不重载图片。

10 张逐像素检查通过：每张 4032×3024，三组并集严格等于旧二值候选范围，两份方案均完整且只有 0/1/2，范围外为 0，两个叠加预览均与相应方案逐像素一致。隔离队列采纳 A/B 后的原尺寸掩膜与选定方案完全一致，待重评估未导出。证据保存于本批 `validation.json`、`engineering-tests.log` 和 `review-desktop.png`／`review-mobile.png`；实际原始调用留存在各任务目录。

10 张试跑目录为 `/home/Shaokun.Tang/.codex/visualizations/2026/11/02/01a19b00-3b0e-76c3-ae9f-fb7a0ba34790/v1-masked-color-pilot-10/`，执行快照另存相邻 `v1-masked-color-pilot-tool/`。选择旧任务 #1、12、22、26、59、196、215、292、316、388，覆盖岸边、反光及明显藻带，均为此前存疑图，用于前后对照，不代表随机验证集。原 train/test 归属保留；其中的 test 图本轮用于方案诊断，后续不能充当未打开的独立评测。

第一轮工程检查共 19 项通过，包括旧队列合同与失败恢复、新三组的确定性和范围一致性、非法范围拒绝、组到类别的映射与反光约束、审核引用、原尺寸导出、旧领取身份续跑、2＋2 并发交接、超时停止包装器及其子进程，以及单图超时后继续其他图。该轮运行、逐图结果与可视化以本批 `summary.json`、`manifest.jsonl` 和 `review/` 为准。

试跑发现 CLI 包装器超时退出后，底层原生进程仍存活。已回收本批遗留进程，并将模型调用改为独立进程组，超时时终止整组；单图超时记录为可重试错误，不再停止其他图。修正后的执行快照为相邻 `v1-masked-color-pilot-tool-r2/`，图像、聚类和判级规则不变，首次超时的请求与错误保留。该运行修正不自动重启旧全量批次。

### 历史：第一轮 10 张试跑结果（r1）

北京时间 10:41 全部完成：**Luna 判通过 3、存疑 7**，`all_reviewed=true`、`pending_exports=0`，无未解决的调用错误。共 22 次请求，其中两次首次标注超时，重试后共得到 20 份有效标注／审核回复。旧全量仍保持 8 通过、383 存疑、1 待审、808 未开始，`STOP` 保留。

| 本批 | 旧任务编号 | A/B/C 提案 | Luna 审核 | 主要依据 |
| ---: | ---: | --- | --- | --- |
| 1 | 1 | 0/1/1 | 通过 | 普通水面与较淡窄藻带 |
| 2 | 12 | 1/2/0 | 通过 | 轻重藻带与所谓反光；主控对 C→0 有疑问 |
| 3 | 22 | 0/0/0 | 存疑 | 审核认为可见藻带被当成不可辨反光 |
| 4 | 26 | 1/2/1 | 存疑 | B 是否足够致密而应判重度 |
| 5 | 59 | 1/1/2 | 存疑 | 颜色组内部混有平滑水面与不同密度 |
| 6 | 196 | 1/1/1 | 通过 | 岸边浅淡、零散或细丝状藻色 |
| 7 | 215 | 0/0/0 | 存疑 | 岸边浅水、普通水面与藻体难以确认 |
| 8 | 292 | 0/0/0 | 存疑 | 审核仅以旧范围未覆盖大面积水面否决；主控认为该理由不足 |
| 9 | 316 | 0/1/2 | 存疑 | 反光、普通水面和不同密度在组内混合 |
| 10 | 388 | 0/1/1 | 存疑 | A 含反光与其他可见物，B/C 全组轻度仍有疑点 |

逐像素检查 10 张均为 4032×3024、恰好三个组，组的非零范围与旧二值掩膜完全一致，范围外组编号与语义值均为 0，类别值只在 0/1/2 内。三个通过项的导出掩膜与原稿映射完全一致。核验见 `review/verification.json`。

**这些是模型一致性结果，不是人工标注准确率。** 主控看图认为第 2 张右上 C 仍像可见黄绿色聚积，两个 Luna 将其一致判为反光背景也可能错误；第 8 张只因旧掩膜没有覆盖其余大面积水面而判存疑，没有指出具体的范围外可见藻体，这不足以证明蓝藻候选范围错误。原稿和审核不被主控观察覆盖。当前三组流程减少了操作数量，反光与可见藻体的判断、颜色和密度不一一对应，以及审核理解偏差仍需人工对照。

完整对照页为本批 `review/index.html`，本机服务地址 `http://127.0.0.1:8767/v1-masked-color-pilot-10/review/index.html`。每张包含完整原图、旧范围、A/B/C 聚类、标注、审核原文、全部原色卡片、模型实际收到的 5/6 张附件和原始 JSON，并支持放大、纯标签切换及点击定位组。`review/case-01.jpg` 至 `case-10.jpg` 可分别查看或分享。正式训练前仍需本人确认轻重标准并复核这些预标注。

## 历史：已暂停的 V1 全量双 Luna 流程

同日，本人进一步要求双子智能体串行审核，结果为“通过／存疑”，采用生产者—消费者流程处理全量，并明确数据范围为 **V1**。本次批次保留原始分辨率、完整场景与既有划分；此前 8 张 V2 水面裁图保留为方法开发历史。

入口：[cyanobacteria_pipeline.py](../../../scripts/cyanobacteria_pipeline.py)。完整标注与审核口径统一保存到 [cyanobacteria_annotation_rules.md](../../../scripts/cyanobacteria_annotation_rules.md)，复制为批次 `RULES.md`，当前版本为 `cyanobacteria-visual-draft-20261102-r2`。r2 使用逐编号固定字段表，轻重语义标准沿用；初跑规则保留为批次 `RULES.20261102-r1.md`，实际请求各自记录使用版本。

V1 只读实查为 **1200 张、6,217,809,920 字节**，原目录 `/data1/tsk/cyanobacteria_mae/蓝藻-分割/v1/dataset/images`。固定 `splits/v1-date-group-s42` 的 train／val／test 为 821／186／193，原清单无重复、漏分及日期泄漏。远端图像与旧标签保持原样；本次工作副本与生成结果放在会话产物目录，均不进入 Git。

```text
V1 完整原图 → 编号任务包 → Luna 标注员 → 待审核队列 → Luna 审核员
                                                        ├─ pass → 原尺寸 0/1/2 掩膜
                                                        └─ suspect → 原稿、编号、依据与建议
```

两个角色均固定为 `gpt-6-luna`，每张图使用独立的 Codex CLI 上下文，实际附上图片内容并要求结构化 JSON。标注员给每个编号的固定字段选择背景／轻度／重度／不可辨反光／存疑，所有字段均为输出 schema 的必填项；程序据此生成标准类别与反光列表。同图先标后审，跨图可重叠执行；在途上限为两张。SQLite 保存领取、原稿、审核结论和错误，后台 supervisor 持续消费直至任务耗尽。模型调用失败会留下错误并停止领取，便于修复后续跑；语义存疑会正常分流并继续下一张。

审核员拥有原始图片与独立角色指令，先自行判断，再比较原稿。相同模型的两次判断可能共享偏差，结果保留为预标注。通过后的来源说明仍明确 `human_review=pending`、`rules_status=draft`。

### 每名 Luna 实际收到的内容

| 输入 | 标注员 | 审核员 |
| --- | --- | --- |
| 完整 RGB 场景预览 `scene.jpg`，最长边不超过 1600，保留岸上与所有干扰 | 附图 | 附图 |
| 带区域编号总览 `overview.jpg`，最长边不超过 1920 | 附图 | 附图 |
| `task.json` 列出的全部 `regions-XX.jpg`，每页 12 个区域、原色和高亮并排 | 附图 | 附图 |
| 同批冻结的参考样例提案 | 附图 | 附图 |
| 标注叠加图：背景灰、轻度黄、重度红、存疑紫 | — | 附图 |
| 完整 `RULES.md`、区域清单、原图名、范围和模板 | 提示词正文 | 提示词正文 |
| 标注员的结构化 JSON 原稿 | — | 提示词正文 |

工作包的 `image.png` 与 `region-ids.png` 保留输入原像素尺寸，模型接收上表所列的可读预览与卡片，最终掩膜回填到这些既定像素区域。旧掩膜不作为新类别依据。首次 V1 实测有 38 个候选编号、4 页区域卡片，标注员实际附 7 张图，审核员附 8 张。精确图片路径、规则版本和模型配置保存为 `*-request.json`，输入元数据保存为 `producer-input.json`／`reviewer-input.json`。

岸上植被、建筑、船只、设施、明确倒影等归背景。难分的浮草、藻体、水色或阴影进入存疑；编号同时跨岸线与水面、同时含藻体与背景或不同等级时，也进入存疑。不可辨反光依本人规则归背景，另存反光位置。完整细则以批次规则文件为准。

### 启动、进度与续跑

```bash
uv run --script scripts/cyanobacteria_pipeline.py init \
  --images /绝对路径/V1原图目录 --splits /绝对路径/原始划分目录 \
  --centers /绝对路径/冻结颜色中心.json --reference /绝对路径/参考图.jpg \
  --dataset V1 --out /绝对路径/新批次
uv run --script scripts/cyanobacteria_pipeline.py run --run /绝对路径/新批次 --detach
uv run --script scripts/cyanobacteria_pipeline.py status --run /绝对路径/新批次
```

`stop --run 批次` 在当前调用完成后停止领取；再次 `run` 继续原队列。模型调用失败的任务先用 `retry --run 批次 --job 编号` 恢复，再运行。审核已通过而导出中断时，重启自动补导出，失败原因保存在任务中。已完成的通过与存疑结论保持原样。

`summary.json` 随每次审核更新；`status` 或批次结束时生成完整 `manifest.jsonl`、`accepted.jsonl` 和 `suspect.jsonl`。通过清单只包含已经导出掩膜的记录，保留原 train／val／test 归属；存疑清单保存原稿、具体编号与理由。`all_reviewed=true` 表示全部图已得到通过或存疑结论；完整 `status` 中的 `pending_exports=0` 表示通过项导出齐备。人工确认口径和抽查在正式训练发布前完成。

本批次位于 `/home/Shaokun.Tang/.codex/visualizations/2026/11/02/01a19b00-3b0e-76c3-ae9f-fb7a0ba34790/v1-dual-luna/`。执行快照保存在其 `tool/`，供长任务运行。已创建 1200 张队列并启动后台；运行情况以实时队列及汇总为准。

首张 V1 原图已完成两次真实 Luna 调用：标注员将 31/38 个编号保留复核，审核员判 `suspect`。主要依据是均匀泛绿但缺少稳定可辨藻体，以及近岸设施、阴影和反光混合；该图没有导出可用掩膜。该结果验证了存疑分流。全量初跑中出现漏填编号与反光字段冲突，当前 r2 使用每个编号一个必填字段、五选一的格式；程序生成互斥类别及反光子集，旧请求和回复保持原样。针对性工程验证共 11 项，覆盖并发领取、在途上限、领取恢复、禁止自审、未解决项阻止通过、通过后原尺寸掩膜、导出中断恢复、导出错误持久化、来源清单与既有划分并存、固定编号表转换及漏填／未知选择拒绝。

### 2026-11-03 运行复查

北京时间 09:21 实查 SQLite：1200 张中 **386 张完成双角色审核（32.2%）**，其中通过 7、存疑 379；另有 5 张待审或正在审核、809 张尚未开始。原 supervisor 在 08:14 因第 390 张审核调用超过 300 秒而退出；此前第 98、196、215 张出现审核结论与字段矛盾，均被程序拒绝。09:20 已将这四项重新入审核队列并恢复后台，将本次调用超时上限改为 600 秒，保留已有通过和存疑结果。

上述 7 张通过项均已导出，类别全部为背景，尚无通过审核的轻度或重度样本。379 张存疑中，333 张在标注阶段已有 `review` 编号；审核记录反复出现岸线／反光混合、均匀泛绿水面缺少可辨藻体、轻重难以确定，也存在审核员对规则或叠加图的解释矛盾。当前流程能积累待复核证据，可用三类标注的产出仍很低；后续处理须结合分区细化、口径确认和人工抽查。该快照来自批次队列、逐图原稿及审核记录；后续数量以实时队列为准。

**09:25，汤少坤明确要求暂停。** 已通过 `stop` 写入批次 `STOP`，停止领取新任务；09:26 实查已有 391 张完成审核（通过 8、存疑 383），第 392 张标注仍在收尾，另 808 张尚未开始。当前调用完成后 supervisor 自动退出，所有原稿和审核结果保留。本人明确要求继续前，不重新启动批次。

## 标注目标与当前标准

每个像素最终使用 `0 / 1 / 2` 三类。任务按 RGB 图像中的可见外观划级，后续训练也按此解释标签。当前没有浓度、生物量或叶绿素实测标定。

| 值 | 名称 | 操作标准 | 状态 |
| --- | --- | --- | --- |
| 0 | 背景 | 已确认的普通水面、陆地、岸边植被、设施；反光使藻体不可辨认的像素也归此类 | 不可辨认反光归 0 已由本人确定；其余沿背景类用途 |
| 1 | 轻度可见蓝藻 | 局部藻体观感较淡、较薄，水面仍是视觉主体；综合色泽、纹理、遮盖与形态 | 2026-11-03 本人认可该表述，具体样例继续人工复核 |
| 2 | 重度可见蓝藻 | 局部藻体有明显浓实、厚重、藻质、凝聚或堆积感；小面积也可判重度 | 2026-11-03 本人认可该表述，具体样例继续人工复核 |

有反光但藻体仍清楚的局部，照常判 1 或 2。旧局部编号流程对难判区域使用 `review`；当前三组流程给出三类提案并由独立审核判 `suspect`，疑点写入 note 和审核依据。训练掩膜仍只有三类。

在当前约定下，背景类包含不可辨认的反光水面。面积统计应同时报告这一规则及对应像素比例。程序额外导出 `glare-background.png` 保存这些位置，供复核使用，主掩膜中的值保持 0。

## 历史准备方法：水面范围与 SLIC 局部编号

实现入口：[cyanobacteria_annotation.py](../../../scripts/cyanobacteria_annotation.py)。脚本通过 `uv run --script` 使用独立依赖，不调用模型。

1. **水面范围。** 优先提供与原图同尺寸的水域掩膜；水域外按背景处理。现有演示使用 10 月 30 日已经裁好的水面矩形图，设施等残留仍需判背景。正式数据的水域掩膜须先复核；旧的蓝藻二值掩膜不能代替水域掩膜。
2. **颜色候选。** 冻结上次水面小试的三个 Lab `a*b*` 中心，交接包保存原数值。新图直接分配到这些颜色中心，保持跨图一致。A/B/C 仅是颜色组，语义类别由看图决定。
3. **局部编号。** 将颜色组与 SLIC 局部分区取交集，生成区域编号。一个编号可能含若干颜色相近的小片，须查看全部高亮位置。区域 0 表示水域外。
4. **阅读材料。** 每张图提供完整 RGB、带编号总览、每页 12 个区域的放大卡片、区域清单，以及待填写 JSON。卡片左边保留原色，右边压暗区域外的内容。

单张准备命令默认约 12 个空间分区，全量 pipeline 默认约 24 个，和颜色分组相交后最多约三倍数量。混合区域进入 `review`；后续可对存疑图增加分区数量、复核新编号图后重新标注。新增区域的语义仍需看 RGB 判断。

## 历史：局部编号的直接指令

全量批次使用上方链接的完整规则文件。下列是早期单张交接的简版示例，补齐干扰物细则时以完整规则文件为准。各包 `task.json`、`overview.jpg`、`region_pages` 与模板均已准备好。

```text
你负责蓝藻 RGB 图像的三类预标注。每次只处理一个任务包。

先读 task.json，再实际查看 image.png、overview.jpg 和 task.json 中列出的全部区域卡片。
使用任务附带、经本人确认的参考样例判断：
0 背景；1 稀疏、较淡但可辨认的蓝藻；2 较致密、连续、明显的藻带或聚积。
反光处无法辨认藻体，标 0，并把对应编号加入 glare_background。
反光处能清楚看见的藻体，仍照常判 1 或 2。

把每个候选编号恰好分到 background、light、heavy 或 review 的一个列表。
glare_background 是 background 的子集，用于保存判背景的反光位置。
按原图、参考样例和区域内全部高亮像素判断，A/B/C 颜色组编号仅供辅助。
同一编号同时覆盖可见藻体和不可辨反光、包含不同等级，或普通水色与藻色难区分时，放 review。

沿用 labels.template.json 的 schema 和 image，填写 labels.json。只输出 JSON；
note 用一句话说明待复核原因；没有问题写空字符串。
本轮只做预标注，原图、旧掩膜和模型权重保持原样。
```

如果通过 Codex 文件工具执行，Luna 的操作就是读任务、看图、填 JSON。通过 API 执行时，调用方实际附上图片内容；本地路径字符串本身不会传入图像。

输出结构如下；编号仅演示格式，执行时使用任务包真实编号：

```json
{
  "schema": "cyanobacteria-regions/v1",
  "image": "05-original.png",
  "background": [1, 2],
  "light": [3],
  "heavy": [4],
  "glare_background": [2],
  "review": [],
  "note": ""
}
```

## 历史：局部编号的单图命令

在 LifeKernel 仓库根运行。下列 `/绝对路径/` 是需要替换的参数，输出目录须为新目录。

```bash
uv run --script scripts/cyanobacteria_annotation.py prepare \
  --image /绝对路径/原图.png \
  --water-mask /绝对路径/水域掩膜.png \
  --centers /绝对路径/冻结颜色中心.json \
  --out /绝对路径/任务包
```

输入已经是检查过的水面裁图时，可以省略 `--water-mask`。`--roi 左,上,右,下` 可裁取输入的局部；导出尺寸为该裁图尺寸。脚本保留输入像素网格，预览图另行排版。输出尺寸、原图尺寸及裁剪位置都写入 `task.json`。

Luna 填好 JSON 且 `review` 清空后：

```bash
uv run --script scripts/cyanobacteria_annotation.py export \
  --pack /绝对路径/任务包 \
  --labels /绝对路径/labels.json \
  --out /绝对路径/预标注结果
```

程序检查编号覆盖、重复与未知编号、图片对应关系、反光子集及待复核状态；通过后输出灰度 `mask.png`（值 0/1/2）、`overlay.png`、`glare-background.png`、标注决策和来源说明。结果状态标为 `preannotation_pending_human_review`。

## 历史：8 张裁图交接

产物位于 `/home/Shaokun.Tang/.codex/visualizations/2026/11/02/01a19b00-3b0e-76c3-ae9f-fb7a0ba34790/luna-annotation/`。包含上次 8 张水面裁图的任务包、冻结颜色中心、参考样例提案和启动文件。

这些图源自已经用于诊断的 V2 test，本轮沿用为开发与标注校准材料。裁图最大边约 960 像素，掩膜也只覆盖该裁图网格。正式原图需要重新按原分辨率准备；裁图外的水域仍需标注。

本轮完成准备材料，并使用用户指定的 GPT-6 Luna 对第 5、6、7 张做了草稿试标。执行者实际读取图片与区域卡片，产物位于 `pilot-luna/labels-05.json`、`labels-06.json`、`labels-07.json`。主控核对区域覆盖及反光子集；第 7 张的掩膜已导出，第 5、6 张保留待复核项。

| 样例 | 背景编号数 | 轻度编号数 | 重度编号数 | 待复核编号数 | 背景中另记反光的编号数 |
| --- | ---: | ---: | ---: | ---: | ---: |
| 05 | 4 | 9 | 2 | 8 | 0 |
| 06 | 9 | 1 | 1 | 10 | 2 |
| 07 | 11 | 0 | 0 | 0 | 0 |

这些数量按候选编号计。编号大小不同，数量比例不代表像素面积或准确率。主要待复核原因是同一编号内的藻体、水色及反光混合，以及少数极小碎片；候选分区与当前外观标准仍需调整，现阶段保留为预标注。轻重样例尚待本人确认，未做人工金标准对照或全量标注。

技术验证已覆盖三类像素映射、反光位置记录、漏标／重复／未知编号／图片错配／反光不属于背景／待复核项的拒绝，以及水域掩膜、裁剪坐标、输出像素尺寸与水域外背景。后续先处理这组真实待复核区域；确认标准后，再选按日期隔离的正式训练数据，并保留独立评测数据。

## 方法依据

[OpenAI Docs 的 Luna 模型页](https://developers.openai.com/api/docs/models/gpt-6-luna)列明其支持图像输入；[图像使用文档](https://developers.openai.com/api/docs/guides/images-vision)提示精确空间定位有局限。本方案由程序提供像素区域，Luna 输出编号与类别，程序据此生成掩膜。

[SLIC 原作者页面](https://www.epfl.ch/labs/ivrl/research/slic-superpixels/)介绍了颜色与空间联合分区；实现使用 [scikit-image 的 SLIC 接口](https://scikit-image.org/docs/stable/api/skimage.segmentation.html#skimage.segmentation.slic)。固定颜色中心来自[已有颜色小试](COLOR_PARTITION_PROBE_20261030.md)，适用性仍须结合新图复核。
