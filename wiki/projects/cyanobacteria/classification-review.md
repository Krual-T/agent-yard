---
type: Project
title: 蓝藻标注工作台
description: R740的7860统一分类与分割标注；分类采用0—4严重程度标签，旧库备份保留原始标注与修改历史
status: stable
tags: [cyanobacteria, classification, segmentation, annotation, gradio]
generated:
  by: agent:jarvis
sources:
  - resource: conversation://codex/01a1d08c-0a3c-7bc3-bcc0-05995f4aa942
    title: 本人要求分类重标注工作台、统一侧栏和0—4严重程度新标签
    author: human:tang-shaokun
  - resource: command://ssh/hhu-lab-3090-tsk/2026-11-13-classification-review-7861
    title: 实机数据覆盖核验、源码提交、隔离浏览器验收与正式服务启动
    author: agent:jarvis
  - resource: command://ssh/hhu-lab-3090-tsk/2026-11-13-annotation-workspace-7860
    title: 按本人要求统一7860入口，核对原有源码与全部分割队列，完成切换保存及正式页面验收
    author: agent:jarvis
  - resource: command://ssh/hhu-lab-3090-tsk/2026-11-13-segmentation-manual-recovery
    title: 核实22张审核报错，恢复人工待处理队列，验证分级保存与反光选区
    author: agent:jarvis
  - resource: command://ssh/hhu-lab-3090-tsk/2026-11-13-segmentation-save-next
    title: 保存后优先进入待办，待办清空后顺序浏览；隔离保存、CPU回归及正式服务核验
    author: agent:jarvis
  - resource: command://ssh/hhu-lab-3090-tsk/2026-11-13-sidebar-collapse
    title: 桌面侧栏收起为图标栏，记住状态，验证编辑保留及手机菜单
    author: agent:jarvis
  - resource: command://ssh/hhu-lab-3090-tsk/2026-11-13-classification-severity-labels
    title: 分类编号与名称换算，完整旧库备份、人工历史与概率顺序核验，页面保存和导出验收
    author: agent:jarvis
---

# 蓝藻标注工作台

2026-11-13，汤少坤要求开发分类数据重标注网页，最初使用7861端口，技术栈沿用7860分割标注项目；核心界面为一张图片、原标注、模型预测和五个类别按钮，靠布局解释操作，省去说明性段落。同日进一步要求合并到7860，用左侧栏选择分类与分割标注。

当前统一工作台已在R740上线，监听 `127.0.0.1:7860`。入口源码位于 `/home/tsk/projects/cyanobacteria_mae/tools/annotation_workspace`，复用分割工具的Python3.13环境、Gradio6.31和既有两个页面；统一入口初始提交为 `8647829d12cdf56934b380cdb8244eadafa30dfb`。部署记录与日志位于 `/data1/tsk/cyanobacteria_mae/annotation-workspace-20261113/` 的 `launcher.json` 和 `server.log`。原分割工作区的未提交修改逐文件保留，实际运行源码的修改文件快照保存在该目录的 `segmentation-working-source/`。

左侧两个入口分别打开 `/classification/` 和 `/segmentation/`，页面保存在各自iframe中；切换保留当前图片、筛选、撤销状态与尚未保存的分割编辑。首次默认分割，后续记住上次选择，手机通过左上角菜单切换。两个页面继续使用原数据库和运行目录。原7861分类服务在整合时暂留，同日按本人确认已关闭该服务及本机7861转发；分类和分割统一通过7860访问。关闭后已确认7860进程保持运行，两个页面配置与健康入口均正常。

同日，按本人要求增加侧栏收起：桌面点击侧栏顶部箭头，在172像素完整侧栏与56像素图标栏之间切换；收起后仍可直接切换分类、分割，刷新后保留收起状态。切换宽度保留iframe及其中未保存的编辑，手机仍使用左上角菜单。提交 `aacbbf98352409352b94bc1e281167646f034b95` 已快进集成main，仅更新外层静态文件，7860进程保持运行。隔离浏览器覆盖鼠标与键盘切换、状态记忆、编辑保留及手机焦点操作，65项项目CPU回归通过；正式页面的收起、展开、图片加载和手机菜单检查通过。运行目录的 `sidebar-collapse-20261113/` 保存部署与浏览器验证记录。

## 当前分类标签

2026-11-13，汤少坤明确以后统一使用以下严重程度标签讨论分类任务，新的标注、保存和导出采用同一编号；旧标签保留为历史副本。后续训练从新标注导出构建清单。

| 编号与快捷键 | 分类标签 |
| --- | --- |
| 0 | 无水华 |
| 1 | 无明显水华 |
| 2 | 轻度水华 |
| 3 | 中度水华 |
| 4 | 重度水华 |

旧编号0、1、2、3、4依次换算为1、2、3、4、0；旧模型预测的五维概率同步调整为原来的第4、0、1、2、3维（从0计）。当前标签版本为 `bloom-severity/v1`。已冻结的旧模型和实验继续按其原版本解释，原图来源路径保留用于溯源。

## 数据与操作

分类库仍为 `/data1/tsk/cyanobacteria_mae/蓝藻-分类/cls_dataset` 的4161张原图。当前预测采用2026-10-20的ConvNeXtV2全量复测：`experiments/cls-legacy-full-20261020-9jxj8ado/predictions.jsonl`，已核对全部路径覆盖，881张预测与原标注不一致。页面显示模型来源、日期和预测概率；预测作为人工复核参考。既有分类模型复测背景见[分类恢复记录](classification-recovery.md)。

分类页面中图片居左，右侧依次为原标注、模型预测和上述五个新标签按钮。“跳过”放在五个类别按钮下方，跳过的图片保持待复核；桌面和手机布局均已检查。点击类别或按0—4保存并进入下一张；支持上一张、撤销上次、稳定编号跳转、待复核／不一致待复核／已复核／全部筛选，以及原图放大和实际大小。默认优先显示预测不一致且概率较高的图片。

当前主标注库为 `/data1/tsk/cyanobacteria_mae/classification-review-20261113/review.sqlite3`。`samples.original_label`保留原分类决定并换算到新编号，`prediction`保留换算后的模型预测，`label`单独保存人工新标注；`label`为空表示尚未复核。`events`逐条保存修改前后的类别与撤销记录，修订号和时间继续保留。`metadata`记录有序类别、标签版本、原始预测来源和旧库备份位置。

切换新标签时的完整旧库保存在同一批次的 `backups/before-severity-20261113T090943579390Z/review.sqlite3`，原格式的原标注、预测、人工决定及历史均可从该副本恢复。主库同步换算所有标签和概率顺序，保留4161张图片、492张已复核决定及532条历史事件；分割数据在服务切换前后逐条一致。原图和旧分类目录保持原样，作为图像来源及历史溯源。

预览缓存位于 `previews/`，最新新标签导出为 `exports/classification-labels.csv`。CSV保留原标注、预测、人工复核状态与最终类别，最终编号为0—4；`presence=0`对应无水华，其余为1。未复核图片沿用换算后的原类别，并标记`reviewed=0`。后续训练以新导出为准。

新标签提交 `3f808674509d5a736f2e258c71063ec0d222d7a9` 已快进集成main并部署到7860。9项分类持久化检查、65项项目CPU回归和Ruff通过，隔离浏览器验证五类保存、0键、撤销与4161行导出，正式页面显示新标签且两个标注页均正常。部署与验证记录位于统一运行目录的 `label-remap-20261113/`。

2026-11-13，按本人要求将分割的22张审核失败图片恢复为人工待处理。21张是模型判为存疑却返回空问题列表，1张（#1126）是返回分组版本0与工具后续版本不匹配。原始输出均保留，使用现有提案和原始A/B分组恢复；21张的问题列表补入系统恢复说明，#1126沿用其输出对应的原始分组，#590补入此前缺失的人工队列行。恢复记录带有 `manual_recovery` 来源，仍按存疑等待本人定级，未重新调用模型。恢复时1178张已采纳决定逐条保留，新增22张待处理。备份、操作脚本、原始状态、恢复计划及结果位于统一运行目录的 `manual-recovery-20261113/`。两类故障样例的人工保存和重新读取已在数据库副本验证，正式页面的分级、保存按钮及反光选区可用；7860服务持续运行。

同日，按本人要求调整分割的“保存并下一张”：优先进入下一张待处理图片，后方没有待办时回到前面剩余的待办；全部待办完成后自动切换到全部图片，按稳定编号进入下一张，末张保存后保留当前图片。68项分割检查和65项项目CPU回归通过，隔离浏览器验证待办为0时连续保存按1→2→3翻页。更新时1200张分割图片均已采纳，两个数据库全部表在服务重启前后逐条一致。

导航修订提交为 `f6722bdb1f6d9a59e0c09d57b26b02f760e21a8f`，保存在 `user/tangshaokun/segmentation-save-next`；其父提交 `40754413040e7ca05eca1a463b30357d2f6df217` 独立归档当时已部署的分割源码。主工作目录应用本次导航差量，原有其他未提交修改继续保留，未将整个源码快照合入main。统一运行目录的 `save-next-20261113/` 保存差量补丁、修改前后源码、两个数据库备份、部署与验证记录；`launcher.json` 记录实际导航来源。

## 访问与恢复

当前LifeKernel主机已建立7860的SSH转发，可打开[工作台](http://127.0.0.1:7860)，或直接进入[分类标注](http://127.0.0.1:7860/#classification)、[分割标注](http://127.0.0.1:7860/#segmentation)。其他电脑通过 `ssh -N -L 7860:127.0.0.1:7860 hhu-lab-3090-tsk` 转发后访问同一地址。切换任务保留浏览器中的编辑状态；关闭页面或重启进程后，已保存的人工决定继续保留。

统一服务通过 `tools/luna_annotation/.venv/bin/python tools/annotation_workspace/app.py --segmentation-run experiments/luna_annotation/v1-two-grade-human-review --classification-run /data1/tsk/cyanobacteria_mae/classification-review-20261113 --port 7860` 启动，在项目根目录执行。健康入口为 `/healthz`；完整操作见 `tools/annotation_workspace/README.md`。分类源码仍在 `tools/classification_review`，其 `app.py export --run <分类运行目录>` 可独立导出；已有批次再次执行init会被拒绝并保留原决定。

## 验证

5项持久化、撤销、并发冲突、队列导航和预览检查通过，父训练项目65项CPU回归通过，4项GPU测试按项目约定未运行，Ruff通过。隔离数据库的浏览器验收覆盖五类保存、数字键、刷新恢复、跳过、撤销、双击、多页面旧提交拒绝及错误后恢复、4161行导出、编号跳转、筛选、末张完成与完成后撤销。正式7861另做只读页面检查：五个按钮可用，桌面一屏展示，390像素窄屏无横向溢出，启动时人工进度0／4161。

统一入口新增验证：分割工具67项检查、分类工具5项检查和训练项目65项CPU回归通过；隔离浏览器检查两个任务切换、当前图片与未保存分级保留、保存后切图、分类快捷键与撤销、4161行导出、前进后退、刷新恢复及手机菜单。替换7860服务时，1199条人工队列与1200条模型任务逐条一致，其中939条已采纳决定完整保留。正式7860的图片、按钮、选区资源和手机菜单另做只读检查，页面无脚本错误或资源请求失败。人工进度会继续变化，最新数量以页面或数据库实时查询为准。
