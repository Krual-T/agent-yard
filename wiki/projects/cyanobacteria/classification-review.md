---
type: Project
title: 蓝藻分类重标注网页
description: R740的7861五分类复核页已上线，接入4161张原图与既有预测，支持保存切图、撤销、回看和CSV导出
status: stable
tags: [cyanobacteria, classification, annotation, gradio]
generated:
  by: agent:jarvis
sources:
  - resource: conversation://codex/01a1d08c-0a3c-7bc3-bcc0-05995f4aa942
    title: 本人要求开发7861分类重标注网页，沿用7860技术栈，以布局表达操作
    author: human:tang-shaokun
  - resource: command://ssh/hhu-lab-3090-tsk/2026-11-13-classification-review-7861
    title: 实机数据覆盖核验、源码提交、隔离浏览器验收与正式服务启动
    author: agent:jarvis
---

# 蓝藻分类重标注网页

2026-11-13，汤少坤要求开发分类数据重标注网页，使用7861端口，技术栈沿用7860分割标注项目；核心界面为一张图片、原标注、模型预测和五个类别按钮，靠布局解释操作，省去说明性段落。

同日已在R740实现并启动。源码位于 `/home/tsk/projects/cyanobacteria_mae/tools/classification_review`，使用独立Python3.13环境、Gradio6.31和SQLite；当前部署提交 `c24ca96cc7adcad95a957410adc7caabf4ee8a0d` 已从任务分支快进集成到本地 `main`。正式服务监听 `127.0.0.1:7861`，启动记录保存在运行目录的 `launcher.json`，后续进程与在线状态实时核验。7860分割服务保持运行。

## 数据与操作

分类库仍为 `/data1/tsk/cyanobacteria_mae/蓝藻-分类/cls_dataset` 的4161张原图。当前预测采用2026-10-20的ConvNeXtV2全量复测：`experiments/cls-legacy-full-20261020-9jxj8ado/predictions.jsonl`，已核对全部路径覆盖，881张预测与原标注不一致。页面显示模型来源、日期和预测概率；预测作为人工复核参考。既有分类模型复测背景见[分类恢复记录](classification-recovery.md)。

桌面左侧为完整图片，右侧依次为原标注、模型预测和颗粒状／带状／片状／片状堆积／无蓝藻水华五个按钮。按本人后续要求，“跳过”放在右侧五个类别按钮下方，跳过的图片保持待复核；桌面和手机布局均已检查。点击类别或按1—5保存并进入下一张；支持上一张、撤销上次、稳定编号跳转、待复核／不一致待复核／已复核／全部筛选，以及原图放大和实际大小。默认优先显示预测不一致且概率较高的图片。

人工决定、修订历史、预览和CSV分别位于 `/data1/tsk/cyanobacteria_mae/classification-review-20261113/` 下的 `review.sqlite3`、`previews/`、`exports/`。CSV保留原标注、预测、人工复核状态与最终类别；未复核图片沿用原类别，`reviewed=0`。原图、分类目录和已冻结训练清单保持原样，后续训练采用新结果时另行构建清单。

## 访问与恢复

当前LifeKernel主机已建立SSH转发，可打开 http://127.0.0.1:7861 。其他电脑通过 `ssh -N -L 7861:127.0.0.1:7861 hhu-lab-3090-tsk` 转发后访问同一地址。关闭页面或重启进程保留人工决定；再次打开从剩余待复核图片继续。

在工具目录用 `.venv/bin/python app.py serve --run /data1/tsk/cyanobacteria_mae/classification-review-20261113 --port 7861` 启动，用 `app.py export --run <同一目录>` 导出；完整依赖锁定与操作入口见该目录的 `README.md`。已有批次再次执行init会被拒绝并保留原决定。

## 验证

5项持久化、撤销、并发冲突、队列导航和预览检查通过，父训练项目65项CPU回归通过，4项GPU测试按项目约定未运行，Ruff通过。隔离数据库的浏览器验收覆盖五类保存、数字键、刷新恢复、跳过、撤销、双击、多页面旧提交拒绝及错误后恢复、4161行导出、编号跳转、筛选、末张完成与完成后撤销。正式7861另做只读页面检查：五个按钮可用，桌面一屏展示，390像素窄屏无横向溢出，启动时人工进度0／4161。
