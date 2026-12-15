---
type: Experiment Record
title: v1.4整图Fold0的SORD纯监督与在线半监督对照
description: v1.4整图Fold0两组40轮训练完成，纯监督Student与在线半监督Teacher最佳mIoU分别为41.03%和51.15%。半监督组更新次数约为前者十倍，未标损失尚为零时Student已达52.81%，未标监督的独立收益仍待拆分。
tags:
- cyanobacteria
- segmentation
- semi-supervised
- sord
- date-isolation
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/episodic/2026/11/26/experiments/cyanobacteria-v14-fold0-ssl.md
  title: v1.4整图Fold0的SORD纯监督与在线半监督对照（重写前全文）
- resource: "conversation://codex/01a21320-3b7a-7d20-80c9-1be3d29ee888"
  title: "确认直接执行附件Fold0实验，将未标池更正为984张，要求不裁剪，最终选择3090并核查A100占用"
- resource: "https://proceedings.neurips.cc/paper_files/paper/2017/hash/68053af2923e00204c3ca7c6a3150cf7-Abstract.html"
  title: "Mean Teacher，权重指数滑动平均生成一致性目标"
---

# v1.4整图Fold0的SORD纯监督与在线半监督对照

少坤要求先在Fold0依次跑完纯监督和在线半监督各40轮，看清3／4级表现再决定其余折。他将未标池数量更正为984张，要求整图训练，最终选用R740的RTX 3090 GPU1。同期两张共享A100分别驻留ComfyUI和运行问答训练，容量试跑batch8显存不足、batch4成功，其他账号的进程保持原样。

v1.4有216张可信人标。助手重新按整日期划五折，调整日期分配，让每折训练和验证都有0—4级。Fold0留出2025年4月16日、4月20日和8月24日的43张，训练用173张。984张未标图再排除同验证日期的21张，剩963张，只读取RGB和冻结的SegEarth水面范围。

两组从同一ImageNet编码器和随机五类头起跑，使用DeepLabV3+／MiT-B3、1024×768整图、SORD＋0.5 Dice和seed42。纯监督每批2张人标，累积16次。半监督每批各2张人标和未标，累积8次，每轮遍历963张未标图并循环人标。EMA Teacher在有效水面中选熵最低的55%提供软标签，温度0.8，未标KL权重前10轮为0，随后逐步升至0.2。

两组串行耗时4小时47分30秒，06:02完成。纯监督实际更新239次，人标曝光6,920次，第40轮最佳41.0266%。半监督更新2,439次，人标和未标各曝光38,520次，Teacher第14轮最佳51.1486%。3／4级IoU分别从18.47%／34.31%升到21.96%／42.86%，3级仍最弱。

半监督Student在第6轮第365次更新已达52.8111%，该轮只留下指标，保存的最佳检查点按Teacher选择。后来检查实现发现，未标损失为零时，强增强未标图仍经过训练模式的Student，影响BatchNorm及Dropout、DropPath随机状态。要解释两组10.12个百分点的差距，还需对齐更新预算并拆开EMA和未标KL。少坤优先选择快速提分，暂停这组对照，转入800步增强纯监督。Fold1—4当时未启动。

[对话《确认直接执行附件Fold0实验，将未标池更正为984张，要求不裁剪，最终选择3090并核查A100占用》](conversation://codex/01a21320-3b7a-7d20-80c9-1be3d29ee888) · [Mean Teacher，权重指数滑动平均生成一致性目标](https://proceedings.neurips.cc/paper_files/paper/2017/hash/68053af2923e00204c3ca7c6a3150cf7-Abstract.html)

延伸阅读　[五级分割v1.4的216张可信人标合并与发布](/episodic/2026/11/26/investigations/cyanobacteria-segmentation-annotations.md) · [v1.4 Fold0快速纯监督：800步、增强、EMA与TTA](/episodic/2026/11/26/experiments/cyanobacteria-v14-fold0-fast800.md) · [156张五级分割的SORD与EMD加Dice损失对照](/episodic/2026/11/24/experiments/cyanobacteria-sord-emd-dice.md) · [185张五级分割的日期分组五折测试](/episodic/2026/11/24/experiments/cyanobacteria-185-fivefold.md)

[《v1.4整图Fold0的SORD纯监督与在线半监督对照》的完整记录与原始材料](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/episodic/2026/11/26/experiments/cyanobacteria-v14-fold0-ssl.md)
