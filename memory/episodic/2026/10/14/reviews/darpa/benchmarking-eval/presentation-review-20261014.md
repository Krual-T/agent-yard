---
type: Research Record
title: 三段真实对话的内容组织与表达审阅
description: 少坤指出 benchmarking 回复的标题和组织不够专业。我审阅三个真实会话的四份答复后，将专业语气、请求遵循、信息层次和证据呈现纳入评测草案。
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/episodic/2026/10/14/reviews/darpa/benchmarking-eval/presentation-review-20261014.md
  title: 三段真实对话的内容组织与表达审阅（重写前全文）
- resource: "git://lifekernel/cf433a9a74ce8ec1540e970367655a9e111f89b1/research/darpa/benchmarking-eval/presentation-review-20261014.md"
  title: "三段真实对话的内容组织与表达审阅 · original-research-record"
- resource: "s3://lifekernel/data/wiki/darpa/research-202610/benchmarking-eval/presentation-cases.json?versionId=99ec8819-e37e-4ede-9757-23f442c10d7c"
  title: "三段真实对话的内容组织与表达审阅 · presentation-cases.json"
---

# 三段真实对话的内容组织与表达审阅

四份答复都围绕小设备运行 AI 耗电的问题。最值得保留的是第三个会话中用户的纠正。原答复先列六行总览，再分四组重复介绍七个项目，标题里还有“先抠软件功耗”“功耗预算可抄”。用户要求“用项目名+描述来回复 这样有点乱”。改写删掉了表格，也为每个项目写了描述，但仍把能否改硬件分成三档放在最上层。更贴合这次要求的写法是直接逐项介绍项目，把硬件条件放进各自的描述。

另一个答复把 OPTIMA 写成“最接近落地”，从兼容 VLSI 推到可采购，又承诺软件节能“立竿见影”。这类措辞会改变技术结论，需要补充成熟度和目标平台上的实测依据。第二个会话的“结论”“给你的建议”都很自然，问题出在声称四条路线却列了五条，分类维度混杂，具体指标也没有来源链接。

我把表达与事实正确性分开评，逐项检查标题和语气、组织是否服从请求、各层是否推进信息、证据是否支持结论且方便查阅。四份试评都需要改写，最后一份已有改善。精简时仍应保留研究目标与已获成果的区别，以及功耗是否包含相机、电台等条件。

当时共享 Prompt 已要求简洁和就近引用，benchmarking Skill 对业务语体和重组方式写得较少。建议先小幅调整“表达与交付”，再用完整会话复测。样本由不满意的体验选出，历史模型和 Prompt 版本未逐次恢复。本轮完成了审阅和评测草案，未修改应用或验证改写效果。

延伸阅读　[Benchmarking 内容组织与表达评审](/semantic/concepts/writing/research-presentation-rubric.md) · [DARPA 真实材料 demo](/episodic/2026/10/09/investigations/darpa/2026-10-09-real-material-demo.md)

[《三段真实对话的内容组织与表达审阅》的完整记录与原始材料](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/episodic/2026/10/14/reviews/darpa/benchmarking-eval/presentation-review-20261014.md)
