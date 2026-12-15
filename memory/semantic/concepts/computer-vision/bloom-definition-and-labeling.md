---
type: Research Report
title: 蓝藻水华、均匀绿水与分割标注口径
description: 均匀鲜绿的水可能已有蓝藻水华，也可能混有其他藻类、植物或倒影。若分割用于测算水面覆盖面积，我建议圈出能定位的蓝藻聚集，给均匀绿水和遮挡区保留待核实状态。
tags:
- cyanobacteria
- algal-bloom
- segmentation
- annotation
- standards
status: draft
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: /archive/records/semantic/concepts/computer-vision/bloom-definition-and-labeling.md
  title: 蓝藻水华、均匀绿水与分割标注口径（重写前全文）
---

# 蓝藻水华、均匀绿水与分割标注口径

### 水样检出蓝藻、水华发生和水面覆盖是三种判断

少坤发现分割标注对绿水的取舍不一致。A01大片淡色水域被圈入，B02大片偏绿水面留作背景。两图的掩膜都与原始ISAT多边形完全一致，标注里缺少对薄藻取舍的说明。要裁决这两张图，得先说清前景要量什么。

HJ 1098—2020《水华遥感与地面监测评价技术规范（试行）》将水面聚集和水中悬浮都纳入水华的表观特征，水华面积则指水面漂浮覆盖范围。水华类型按优势种确定。同一群微囊藻可在弱湍流下形成浮膜，又随湍流增强散回水柱。弥散和聚集适合作为分布状态描述。小片浮渣的局部接触风险可能很高，整幅覆盖率和毒性需分开判断。

标准的Ⅰ至Ⅴ级依次为无、无明显、轻度、中度、重度水华。按藻密度分级，Ⅱ至Ⅴ级下限依次为2×10⁶、1×10⁷、5×10⁷、1×10⁸个/L。按水华占监测水体面积的比例分级，Ⅰ级为0，Ⅱ级大于0且低于10%，Ⅲ至Ⅴ级下限依次为10%、30%、60%。面积评价需覆盖能代表整个水体的范围。无人机局部画面的五级视觉标签应另写判据，RGB也缺少标准遥感方法所用的近红外观测。

### 面积分割的候选规则

- 与已核验样例相符的颗粒聚集、条带、斑片和浮膜沿可见轮廓圈入。颜色淡但形态清楚的也纳入，保留内部水面空隙。
- 可辨的浮萍、水草和植被倒影归背景，混生藻体单独圈。均匀鲜绿却看不出聚集范围、只见水中悬浮颗粒或被反光遮挡的区域留待核实。二值训练可用有效区域掩膜排除疑区，评估报告排除比例和原因。
- 鲜绿而无浮沫也可能发生水华。优先找拍摄时间、位置、水层匹配的显微鉴定、群落与密度资料，结合近景和连续画面定位。叶绿素a升高仍需补充类群证据。

这套规则尚待项目确认。我建议将A01和B02并排，隐藏旧标注和模型预测，先独立复标，再裁决分歧并固定参考样例。若重标改变测试真值，各模型需在同一新版标签下重评。

[HJ 1098—2020 水华遥感与地面监测评价技术规范（试行）发布稿全文](https://www.mee.gov.cn/ywgz/fgbz/bz/bzwb/other/qt/202002/W020200213479102762551.pdf) · [HJ 1098—2020官方现行状态](https://std.samr.gov.cn/hb/search/stdHBDetailed?id=BBE9606ECAE9B39DE05397BE0A0ABBF3)

延伸阅读　[A01与B02标注范围疑点及原始多边形核对](/semantic/entities/projects/cyanobacteria/experiments/mbaunet-v1.md) · [当前五级分类标签及分割重标需求](/semantic/entities/projects/cyanobacteria/annotation/workspace.md)

[《蓝藻水华、均匀绿水与分割标注口径》的完整记录和引用](/archive/records/semantic/concepts/computer-vision/bloom-definition-and-labeling.md)
