---
type: Experiment
title: MBAUNet 的 V1 RGB 迁移实验
description: RGB迁移版在V1测试前景IoU为72.69%、低于E0的76.33%；469万参数、约快三倍，低分集中在低对比度漏检和浑浊水面误检
status: stable
tags: [cyanobacteria, segmentation, mbaunet, v1]
generated:
  by: agent:jarvis
sources:
  - resource: conversation://codex/01a1d551-18d5-71a2-acd9-46a99cf10720
    author: human:tang-shaokun
    title: 查找MBAUNet并在我们的v1数据集上运行查看效果
  - resource: https://doi.org/10.1109/JSTARS.2025.3571766
    title: A Deep Learning Approach for Extracting Cyanobacterial Blooms in Eutrophic Lakes From Satellite Imagery
  - resource: command://ssh/hhu-lab-3090-tsk/2026-11-13-mbaunet-v1
    author: agent:jarvis
    title: 论文与代码检索、实现及回归、完整训练评测和低分样本诊断
  - resource: command://ssh/hhu-lab-3090-tsk/2026-11-14-a01-b02-label-audit
    author: agent:jarvis
    title: A01和B02原始ISAT多边形与掩膜一致性核对、保留原色的标注边界图
---

# MBAUNet 的 V1 RGB 迁移实验

2026-11-13，汤少坤要求查找 MBAUNet，并在我们的 V1 上运行查看效果。本轮使用原 V1 背景／蓝藻二值标签，保留日期隔离和原有评测入口。

## 论文与适配范围

对应论文为 Wang、Tan、Yang、Ma、Duan 的 *A Deep Learning Approach for Extracting Cyanobacterial Blooms in Eutrophic Lakes From Satellite Imagery*，IEEE JSTARS 18:13719–13732，2025，DOI [10.1109/JSTARS.2025.3571766](https://doi.org/10.1109/JSTARS.2025.3571766)。已读取[论文全文](https://www.researchgate.net/publication/391927322)。论文使用 MobileNetV3 编码器、U-Net 跳连、空间／通道注意力及 CE＋signed-distance 边界损失，输入为 Sentinel-2 的12波段＋FAI，共13通道，256×256。

本轮论文正文、公开网页及 GitHub 仓库检索均未找到作者代码。实现按正文复现并记录为 RGB 迁移版：MobileNetV3-Large ImageNet1K V2 初始化，去除分类扩展与头；解码通道256／128／64／32／16，采用上采样、跳连、普通和空洞卷积；瓶颈与输出前各放空间／通道注意力。具体编码器版本、解码器宽度及注意力内部接线是本次补定的实现细节，论文图表图像未成功取得可读取版本。

训练损失为 `(1−α) CE＋α mean(P_fg×signed_distance)`，α从0.01逐轮加0.01，最高0.99；距离图在几何增强后计算。论文前后对α初值分别写0.01和0.1，本次按公式说明取0.01。采用原像素距离，全空／全满裁剪的内部边界项为0。优化与输入适配沿用项目机制，详见R740源码中的 `docs/mbaunet-v1.md`。

## 固定实验协议

- 数据：原V1的1,200对，`splits/v1-date-group-s42` 的821／186／193张、17／6／6日期，使用`masks`二值标签。
- 输入与增强：RGB、896，训练gamma轻量增强，ImageNet归一化；验证和测试沿用resize＋896中心ROI、argmax。
- 优化：AdamW，head LR 1e-3、encoder有效LR 2e-4，weight decay0.01，warmup＋cosine，AMP，batch2×累积4，每轮覆盖全部821张。
- 选模：验证集前景IoU最高的best，patience15，最多80轮。训练完成后固定best，再分别评测完整validation/test。
- 对照：既有E0 gamma checkpoint `checkpoints/exp-20260828-v1-date-s42-gamma-r1/best.pt`，在相同数据、ROI、指标口径下重新评测两套划分；整体及逐日期指标都由累积像素混淆矩阵计算。
- 这些V1测试数据已有历史使用，后续比较沿用这一历史边界。

## 实现与验证

实际开发在R740（SSH `hhu-lab-3090-tsk`）的`/home/tsk/projects/cyanobacteria_mae`。任务工作树`/home/tsk/projects/worktrees/cyanobacteria_mae/mbaunet-v1-20261113`，分支`user/tangshaokun/mbaunet-v1`。提交`47316ead869e62d25e2ba77a560bdc076f63df82`已快进集成该机本地`main`，正式启动时工作树干净。

实验结束时核对源码工作树无未提交内容、无进程占用，结果均位于数据盘；当时普通账号无Docker读取权限，暂保留工作树。2026-11-14的[SAM3试验](/semantic/entities/projects/cyanobacteria/experiments/sam3-v1-pilot.md)收尾通过R740 root只读检查116个容器和主机进程，确认该工作树无挂载或占用，已正常回收。主题分支、提交和数据盘实验产物保留。

新增模型／配置、可选边界损失及距离图，并让原评测脚本按Lightning checkpoint记录的网络配置实例化。69项CPU回归通过，4项原有GPU测试按默认规则排除；真实V1以896、batch2、AMP、确定性模式完成4个训练batch＋2个验证batch短跑。预检发现torch2.5.1 CUDA mean CE归约与确定性模式不兼容，已改为数学等价的逐像素归约后通过。模型约469万参数。

复用已验证环境，显式`PYTHONPATH`指向工作树，未重装共享依赖；版本为torch2.5.1+cu121、torchvision0.20.1、Lightning2.5.6、Hydra1.3.2、timm1.0.28。

## 运行与结果入口

22:52先在GPU1启动；第一轮验证前景IoU为45.60%、mIoU为60.40%，属于训练早期观察。因GPU1另有person-reid训练，本实验于22:58停止自己的训练进程，从相同初始化在算力空闲的GPU0重新启动；既有服务和其他训练保持运行。

完整运行根为 `/data1/tsk/cyanobacteria_mae/mbaunet-v1-20261113-gpu0`。GPU0训练于北京时间11月13日22:59启动、11月14日00:08结束，耗时约69分43秒；第32轮触发patience15早停，选中第17轮。训练及四项正式评测均成功，`experiment.json`状态为`success`、阶段`complete`。旧GPU1运行与首轮权重保留在 `/data1/tsk/cyanobacteria_mae/mbaunet-v1-20261113`，该目录亦保存预训练资产，由GPU0运行通过软链接复用，不能单独删除。

完整流程入口为源码的 `scripts/run_mbaunet_v1.py --output-root <运行根> --gpu 0`，按训练、MBAUNet验证／测试、E0验证／测试的顺序执行。

| 入口 | 内容 |
| --- | --- |
| `experiment.json`、`driver.log` | 控制器状态、源码版本、命令、阶段、退出码与错误 |
| `train/run_manifest.json`、`train/.hydra/config.yaml` | 训练状态、组成配置、环境、冻结划分与最终选模 |
| `train/csv/version_0/metrics.csv` | 完整训练／验证曲线 |
| `train/checkpoints/{best,last}.ckpt` | 最佳权重和完整恢复状态 |
| `evaluation/{mbaunet,e0}/{validation,test}/` | 总体、逐图、逐日期评测 |
| `comparison.json` | 完整训练结束后生成的两模型对照与差值 |

## 完整结果

以下指标来自相同正式评测脚本、896中心ROI及完整划分，都是累积像素混淆矩阵计算。mIoU包含背景类；Dice为蓝藻前景Dice。MBAUNet选模只使用验证集。

| 划分／模型 | 前景IoU | mIoU | 前景Dice | 前景精确率 | 前景召回率 |
| --- | ---: | ---: | ---: | ---: | ---: |
| 验证／MBAUNet RGB | 71.49% | 77.10% | 83.37% | 84.45% | 82.33% |
| 验证／E0 MiT-B3 | 78.47% | 82.61% | 87.93% | 87.25% | 88.63% |
| 测试／MBAUNet RGB | 72.69% | 77.14% | 84.19% | 79.94% | 88.91% |
| 测试／E0 MiT-B3 | 76.33% | 80.29% | 86.58% | 82.53% | 91.04% |

本次RGB迁移版的测试前景IoU低3.64个百分点、验证低6.98个百分点。第17轮以后训练IoU继续上升，到第32轮约81%，验证则在60%—71%间波动，最佳没有继续提升。后期有过拟合迹象；当前实验同时包含模型、边界损失及优化差异，具体原因需要受控消融。

同一RTX3090、batch1、RGB896、FP16 autocast，预热5次、测30次，前向中位耗时为MBAUNet **12.71ms**、E0 **38.02ms**，约快2.99倍。参数分别为 **4,690,842** 和 **45,225,170**，MBAUNet约为E0的10.4%。测速只含模型CUDA前向，不含读图、预处理和数据传输；当时GPU仍有其他驻留服务。

## 低分样本诊断

11月14日训练期间，汤少坤追加要求分析低分样本。先固定第17轮best快照评测186张验证图并与E0逐图比较，随后在训练正式结束、权重冻结后查看193张测试图；没有据测试结果修改模型或选权重。验证诊断batch1与正式batch2的AMP评测有少量浮点差异，下表日期结果使用正式评测。

### 标注口径质疑与解释修正（2026-11-14）

本人查看新增图后指出：有些很淡、几乎看不清的区域被标注，有些明显更绿的区域却未标，点名A01和B02。这是本人对标注一致性的质疑，尚未形成对两张图的新标注裁决。

Jarvis重新查看保留原色的边界图：A01将左侧大片较淡水域纳入前景，右侧边界接近反光强弱的过渡；B02主要圈定岸边较浓绿带，大片偏绿水面保留为背景。暂定判断是两图对稀薄藻的纳入标准存在不一致嫌疑，优先成对复核。不同日期的光照与水体背景有差异，后续标注标准应明确可辨藻体、均匀绿水、反光区域与不确定区各如何处理，不直接用跨图绿度阈值替代语义裁决。

核对原始文件：两图均为4032×3024，`labels/*.json`的格式为ISAT，类别均为`cyanobacteria`，各有两个多边形，图名与尺寸匹配，note为空。将原始多边形以整数坐标栅格化并集后，与`masks/*.png`逐像素完全一致，IoU均为1.0；当前掩膜忠实保留了原始标注范围，未找到解释薄藻取舍的备注。

此前把A01直接称为“大片漏检”、把B02称为“大片误检”的措辞过于确定；本页诊断图的FP／FN均指**相对现有标注**的差异。E0的高IoU表示它与当前标注更一致。两张图的真实识别质量待标注口径与范围复核后判断，正式数值保持原口径。建议先用这对图校准纳入／排除规则与边界案例，再扩大人工复核；可参考[CVAT标注规范建议](https://www.cvat.ai/resources/blog/how-to-create-data-annotation-guidelines)。本轮未改原标注、模型权重或启动重训。

保留原色的对照图和核对记录位于 `diagnostics/more-cases-20261114/a01-b02-label-boundaries.jpg`、`a01-b02-label-review.json`，脚本为同目录的`render_label_boundaries.py`。

### 测试集的主要问题

| 日期 | 张数 | ROI内标注蓝藻占比 | MBAUNet前景IoU | E0前景IoU | 主要表现 |
| --- | ---: | ---: | ---: | ---: | --- |
| 4月16日 | 5 | 33.81% | 1.09% | 6.80% | 大片弱对比度、反光水面的标注区域几乎全部漏掉；MBA召回1.09% |
| 4月25日 | 10 | 11.34% | 26.26% | 42.26% | 稀薄藻带漏检，MBA召回28.94% |
| 6月19日 | 29 | 4.91% | 2.54% | 8.77% | 浑浊偏绿水面被大面积判藻，MBA精确率2.82% |
| 8月27日 | 46 | 77.89% | 89.04% | 92.74% | 大面积明显藻总体较好，仍有局部漏检 |
| 9月4日 | 50 | 62.56% | 83.70% | 86.75% | 总体较好，部分低覆盖图严重误检 |
| 9月27日 | 53 | 0.108% | 0.69% | 5.20% | 43张空标注、10张正样本；零星小块藻几乎漏光，MBA召回0.73% |

从错误像素的贡献看，**6月19日贡献全部误检的63.70%**，9月4日贡献32.13%；漏检中8月27日占43.43%、4月16日占21.12%。9月27日日期IoU极低，但因正类面积很少，只贡献0.72%的漏检像素。日期低分与对总体指标的影响需要分别查看。

149张正样本中72张单图IoU低于50%。蓝藻面积占比0—5%的38张正样本中36张低于50%，该组累积IoU2.27%；超过50%的73张中仅3张低于50%，累积IoU92.37%。44张空标注不纳入低分正样本计数；空标注且预测为空时本项目的前景IoU定义为0，应另看误检像素。

典型测试图：

- `DJI_20250619093755_0126_V.jpeg`：标注仅1.50%，模型把近整片偏绿水面判成藻，IoU1.10%、精确率1.10%；E0为11.49%，两者均困难。
- `DJI_20250416135938_0078_V.jpeg`：标注45.38%，有明显反光、弱颜色差异，MBA和E0都几乎未检出；优先复核该组标注的稀薄藻边界。
- `DJI_20250927110221_0019_V.jpeg`：标注3.24%，画面右上小块藻被MBA完全漏掉，E0 IoU79.00%，属于明确的模型能力差距。
- `DJI_20250904093837_0105_V.jpeg`：标注2.32%，MBA近整片误检，IoU2.33%，E0为51.81%。

### 验证集的对应现象

5月7日25张前景IoU24.47%、召回27.49%，以漏检为主；4月20日9张IoU32.02%、精确率35.04%，5月14日16张IoU34.75%、精确率41.57%，以误检更突出。0—5%面积的31张正样本中28张IoU低于50%；超过50%的60张中仅5张低于50%。

典型验证图：`DJI_20250507141046_0101_V.jpeg`的浅色藻带召回仅6.00%、IoU6.00%，E0为49.54%；`DJI_20250828093443_0042_V.jpeg`在反光区域大片漏检，MBA49.60%、E0 90.33%。`DJI_20250828093605_0085_V.jpeg`标注覆盖96.20%，两模型均约30%，适合人工复核反光与稀薄藻边界。图像观察支持低对比度、强反光、小面积藻与错误相关；尚未将这些观察认定为独立因果结论或确定标注错误。

建议下一步优先复核4月16日与6月19日的标注边界和影像条件，再用同一验证口径做纯CE与当前动态边界损失的消融，检查后期波动；测试集继续保持冻结。本轮未启动额外调参实验。

### 诊断与展示产物

以下路径均相对完整运行根，留在R740的数据盘：

- `efficiency.json`：参数与前向时延；`learning-curve.png`：训练／验证曲线。
- `qualitative-comparison.jpg`、`qualitative-samples.json`：固定seed42、从完整测试列表随机选3图的对照；不按预测挑选。
- `test-analysis-summary.json`、`test-per-image-comparison.json`：测试日期、面积分组及全量逐图对照。
- `test-error-cases-1.jpg`、`test-selected-cases.json`：按具体错误选择的测试图，目的为诊断。
- `diagnostics/epoch17-validation/`：最佳权重快照、两模型验证结果、`analysis-summary.json`、`selected-cases.json`及`validation-cases-{1,2}.jpg`。
- `render_results.py`、`render_test_cases.py`及诊断目录内脚本：可视化与分析的复现入口。

2026-11-14，按本人“再找多一些示例”的要求，另选24张此前未展示的低分图，覆盖验证与测试的全部12个日期。使用同一第17轮best及E0，原896预处理、batch1 AMP生成图，按大片／条带漏检、大片误检、小面积漏检、两模型共同困难分为A—D四组，各6张。每张展示原图、标注、MBA预测、误差图及E0预测，显示该次可视化推理的IoU、精确率和召回率；不是随机抽样的性能估计。

新增A01 `DJI_20250827110600_0061_V.jpeg`标注蓝藻占50.97%，MBA IoU为0、E0为84.50%；A02 `DJI_20250904093235_0018_V.jpeg`为13.74%对86.81%。这组呈现了大片、较弱对比度标注区域上的模型差异；本人随后点名质疑A01及B02，当前解释以上文“标注口径质疑与解释修正”为准。D组保留两模型均困难的图供影像与标注复核，不据模型一致性直接认定标签错误。

新增产物位于运行根的 `diagnostics/more-cases-20261114/`：`A01.jpg`至`D06.jpg`共24张单图、`{A,B,C,D}-overview.jpg`四张总览、`cases.csv`／`cases.json`／`README.md`及`render_more_cases.py`。本地可浏览副本位于本对话的Codex可视化目录 `more-cases-20261114/`，另打包为 `mbaunet-v1-24-more-cases.zip`。
