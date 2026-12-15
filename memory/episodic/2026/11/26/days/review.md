---
type: Note
title: 2026-11-26 复盘准备：实验比较、区域判级与协作边界
description: 少坤对分割退步、训练步数和标注来源的追问，改变了当天的实验判断。最值得接着讨论的是人工按范围判级时如何处理2／4级交错区域，以及怎样减少少坤亲自补查交付遗漏的工作。
tags:
- daily-review
- personal-reflection
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/episodic/2026/11/26/days/review.md
  title: 2026-11-26 复盘准备：实验比较、区域判级与协作边界（重写前全文）
- resource: "/episodic/2026/11/25/days/review.md"
  title: "2026-11-25 复盘准备：五折结果、交付理解与内存故障"
- resource: "/episodic/2026/11/04/days/review.md"
  title: "2026-11-04 复盘：讲清交付流程，减少逐图用时"
- resource: "/semantic/entities/projects/cyanobacteria/segmentation.md"
  title: "蓝藻分割研究"
- resource: "/episodic/2026/11/26/investigations/cyanobacteria-segmentation-annotations.md"
  title: "五级分割v1.4的216张可信人标合并与发布"
- resource: "/episodic/2026/11/26/investigations/cyanobacteria-segmentation-v15.md"
  title: "五级分割v1.5的260张人标与跨账号任务核查"
- resource: "/semantic/entities/projects/cyanobacteria/experiments/catalog.md"
  title: "蓝藻实验总表"
- resource: "/semantic/entities/projects/cyanobacteria/annotation/version-visibility.md"
  title: "蓝藻标注版本的弃用标识与来源说明"
- resource: "/semantic/entities/projects/codex-yard/sidebar-thread-tree.md"
  title: "Yard 侧边对话与 Summary"
- resource: "/semantic/entities/infrastructure/dcf-xingyao-yard.md"
  title: "星曜 Yard 部署与兼容性排查"
- resource: "conversation://codex/01a2187a-a8a3-70f0-bbd9-f2682df9984f"
  title: "2026-11-26 复盘准备：实验比较、区域判级与协作边界 · preparation-conversation"
- resource: "git://lifekernel/870b1965a13f5dee7bcd082f9ec9900e343f5e4e/wiki/"
  title: "2026-11-26 复盘准备：实验比较、区域判级与协作边界 · notes-location-snapshot"
---

# 2026-11-26 复盘准备：实验比较、区域判级与协作边界

### 分割实验里，哪些差异真正影响选择

少坤希望尽快提高蓝藻分割mIoU，暂时放下等预算归因实验。凌晨完成的v1.4纯监督与半监督虽然各跑40轮，实际成功更新却相差约十倍。随后助手为提高吞吐，同时放大物理batch并加入强增强，首轮800步最佳Student四向翻转TTA只有45.51%。少坤质疑退步后，助手才补做准确率对照。仅保留翻转、有效人标batch同为16时，物理batch从2增至8，360步节省约5分钟，TTA却低了8.73个百分点。MiT配方里的Dice和BatchNorm都会受到物理分组影响。

少坤又指出修正实验停在360步，要求跑完并分析欠拟合。恢复完整状态跑到800步后，训练mIoU从77.44%升至84.88%，验证从49.18%降至39.90%。后半程过拟合明显，继续延长同样训练的优先级随之降低。

### 人工判级的范围有多大

少坤说，标注时会给一个范围定级，很少沿颜色逐像素描画。他提出DINOv2与区域分布损失，选择先合并训练、独立测试后处理，争取80% mIoU。当天v1.5按实际保存者补回3张误筛标签，确认少坤重标的25张全部保留，共260张人标。新配方在Fold0最高可用成绩为59.46%，来自A组220步Student原图，重载复评一致。

我想先和少坤一起看3级误报最多的五张图。五张真值都只有2级和4级，其中三张标签细碎交错，模型却把较大连续区域判成3级。若同类区域有一致的人工判据，可优先研究跨日泛化。若判级随观察范围改变，就需要把适用尺度写进判级参照。当晚还缺少坤的实际判断，也没有逐图操作、等待和返工总用时来衡量标注是否省时。

### 协作工具修到了哪一层

少坤发现Yard侧聊似乎不知道自己的身份。助手查到React入口遗漏说明，CLI的fork指令也没进入模型请求。正式8765部署后，首条消息前会写入侧聊身份及父历史的使用范围，首条消息先作标题，模型之后可改名。两版CLI都核对了实际请求，界面验收使用脚本回复，真实模型长期表现仍待观察。

星曜App改用官方原生SSH，停用18766入口。少坤批准改用NAT后，原生MCP同号端口转发恢复。附件上传、同线程接续和关闭App后Yard继续工作均已验证。

这轮复盘尚未聊完。我建议交付时主动讲清配置变化、成功更新数和最佳权重，工具修复则检查模型实际收到的内容。还想听少坤说说，哪些核对工作仍落在他身上。

延伸阅读　[v1.5 Fold0冲分：DINOv2与区域KL合并训练](/episodic/2026/11/26/experiments/cyanobacteria-v15-dinov2-regional.md) · [v1.4 Fold0快速纯监督：800步、增强、EMA与TTA](/episodic/2026/11/26/experiments/cyanobacteria-v14-fold0-fast800.md) · [v1.4整图Fold0的SORD纯监督与在线半监督对照](/episodic/2026/11/26/experiments/cyanobacteria-v14-fold0-ssl.md) · [v1.5 Fold0：3级误报诊断与两组400步对照](/episodic/2026/11/26/experiments/cyanobacteria-v15-class3-400.md)

[《2026-11-26 复盘准备：实验比较、区域判级与协作边界》的完整记录与原始材料](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/episodic/2026/11/26/days/review.md)
