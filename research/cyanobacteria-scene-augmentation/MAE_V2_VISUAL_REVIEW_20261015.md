# MAE 在 V2 上的原图复核：标注分歧与实际分割效果

2026-10-15。沿用此前 4 张样本，新增 6 张，共 10 张、10 个与 V1 不重叠的文件名日期组。保留完整原图，并对同一评测区域展示 V2 标注、MAE、旧 V2 模型及分歧位置。

## 汤少坤的判断

看到前面的五联图后，汤少坤提出：

> 最后一张人眼也看不出来；第一张实际上泛化性很好，标注本身好像就有问题。

这段话记录的是本人的视觉观察和研究判断。其中“标注好像有问题”保留为待核实的判断，没有改写成已经确认的标注错误。

## 我的判断

**我赞同“不能把这些低分直接解释成泛化差”，也赞同第一张显示了不错的迁移效果。现有证据还不足以断言 MAE 在整个 V2 上泛化很好，或者所有差异都来自标注错误。**

具体来说：

- **第一张：主体识别是好的，分歧主要在渐变边界。** MAE 抓住了大范围绿色区域，也排除了部分设备和水面；V2 边界有明显折线，局部穿过视觉上连续的过渡带。边界精度和范围定义值得复核，但预测边界更细碎本身也不等于更正确。
- **原来的最后一张，即本文样本 4：确实难以凭 RGB 判断整片水面是否应标为前景。** V2 把评测区域的 74.58% 标为前景，MAE 全部预测背景。画面以较均匀的黄绿色水面为主，没有足够清楚的边界来支持逐像素裁决。“人眼难判断”成立；“因此确定没有蓝藻”并不能随之成立。
- **新增样本 5、6 重现了这类大面积语义分歧。** V2 分别标了 93.92%、93.15% 的前景，MAE 为零或近零，原图主要显示泛绿水面、波纹和反光。这加强了对标注目标是否一致的疑问。
- **新增样本 7 是必须保留的反例。** MAE 预测范围扩展到大片灰色强反光、波纹区，前景面积 50.65%，V2 只有 8.02%。从可见颜色和空间位置看，这更像模型误检，不能替它全部归因为漏标。

更准确的研究表述是：**MAE 在部分未见日期的可见绿色区域上保持了较好的定位能力；V2 得分同时受标注范围差异、边界不确定性和模型错误影响，整体泛化水平尚需统一语义后的独立评测。**

## 已经量化的证据

此前对 178 张 V1/V2 共享源图固定 RGB、固定专家选择、固定同一次预测，只替换标注，前景 IoU 从 **88.27% 变为 59.11%**，下降 29.16 个百分点。这直接证明标注版本会显著影响这一子集的得分，但这 178 张包含 V1 训练、验证图，不能把 88.27% 当作泛化成绩，也不能套用到本次 10 张未见日期样本上。

排除全部 V1 日期后的 324 张，现有 V2 标注下 MAE 前景 IoU／背景 IoU／mIoU 为 **53.48%／79.56%／66.52%**；pooled 为 **54.76%／80.24%／67.50%**。因此，这次视觉复核也没有证明动态路由优于混合单模型。完整数值和来源见 [V2 评测报告](/home/Shaokun.Tang/Projects/LifeKernel/research/cyanobacteria-scene-augmentation/MAE_V2_ORIGINAL_TEST_20261015.md)。

## 怎么看下面的图

每个样本先展示**未裁剪的整幅原图预览**，只等比例缩小、不增强颜色；“原始文件”链接可打开原分辨率 JPG。随后是五联图：上排为实际评测中心区域、V2 标注轮廓、MAE 轮廓；下排为旧 V2 模型轮廓和 MAE 与标注的分歧。轮廓图不填色，便于比较原有水色和纹理。

差异图的青色表示双方都判前景，橙色表示 V2 标注有而 MAE 无，紫红表示 MAE 有而 V2 标注无。这里的颜色只表示**与标注一致与否**，不直接裁定生态语义对错。旧模型在 V2 上训练过，只用于效果参照。

所有预测仍是 `SmallestMaxSize(896) + CenterCrop(896)` 的结果，**没有对整幅原图做全景分割**。例如 [样本 1 评测范围定位图](/home/Shaokun.Tang/Projects/LifeKernel/projects/lab/蓝藻水华图像自适应智能识别模型库及水华面积算法研发/评测/20261015-v2-visual-audit/01-roi-location.jpg) 用橙框标出评测区域。

新增选图规则在查看新图之前固定：排除全部 V1 日期以及原 4 张的日期；标注前景占比限定为 5%—95%；依次取 2 张标注口径下漏检像素最多、2 张误检像素最多、2 张前景 IoU 最高的样本，每次排除已选日期。六张全部保留，没有依据是否支持上述观点换图。这是定向诊断，且不是盲评或随机抽样，不能用这 10 张估计全测试集的标注错误率。

| 样本 | 文件名日期 | V2 前景占比 | MAE 前景占比 | MAE 前景 IoU | 背景 IoU | mIoU |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| 1 | 20250531 | 81.07% | 75.36% | 89.23% | 66.08% | 77.66% |
| 2 | 20250723 | 11.71% | 10.52% | 65.34% | 94.89% | 80.11% |
| 3 | 20251016 | 32.59% | 12.35% | 34.74% | 75.38% | 55.06% |
| 4 | 20250409 | 74.58% | 0.00% | 0.00% | 25.42% | 12.71% |
| 5 | 20251110 | 93.92% | 0.00% | 0.00% | 6.08% | 3.04% |
| 6 | 20250616 | 93.15% | 0.0044% | 0.0047% | 6.85% | 3.43% |
| 7 | 20250605 | 8.02% | 50.65% | 15.76% | 53.61% | 34.68% |
| 8 | 20251009 | 40.57% | 43.06% | 68.83% | 76.57% | 72.70% |
| 9 | 20250503 | 44.36% | 38.87% | 85.73% | 89.62% | 87.68% |
| 10 | 20250401 | 7.64% | 5.36% | 69.61% | 97.54% | 83.57% |

面积占比的分母都是 896×896 评测区域；分数使用此次画图的实际预测，正式全量成绩仍以原评测矩阵为准。样本 6 只有 35 个预测前景像素，所以图内保留两位小数时前景 IoU 显示 0.00%。

## 样本 1｜第一张：主体定位好，渐变边界有争议

文件：`DJI_20250531110324.jpg`。[原始文件](/home/Shaokun.Tang/Projects/LifeKernel/projects/lab/蓝藻水华图像自适应智能识别模型库及水华面积算法研发/评测/20261015-v2-visual-audit/originals/DJI_20250531110324.jpg) · [评测范围](/home/Shaokun.Tang/Projects/LifeKernel/projects/lab/蓝藻水华图像自适应智能识别模型库及水华面积算法研发/评测/20261015-v2-visual-audit/01-roi-location.jpg)

![样本 1 完整原图预览](/home/Shaokun.Tang/Projects/LifeKernel/projects/lab/蓝藻水华图像自适应智能识别模型库及水华面积算法研发/评测/20261015-v2-visual-audit/01-full.jpg)

**看到了什么：** 原图从左侧灰黄水面逐渐过渡到右侧更浓的绿色区域，靠右还有细长设施。MAE 与 V2 在大部分主体区域一致，主要分歧是左下过渡带，以及设施周围的少量范围。V2 的左下排除边界和部分内部空洞呈多边形折线，原始 ISAT 标注也确实用多边形表示这些区域。

**我的判断：** 我同意这张不能被当作“泛化失败”。89.23% 的前景 IoU 已说明主体覆盖良好；视觉上更值得查的是边界画法和“多淡的绿色算前景”。但这里没有独立重标真值，暂不能断言 MAE 边界整体优于标注。

![样本 1 标注与预测五联图](/home/Shaokun.Tang/Projects/LifeKernel/projects/lab/蓝藻水华图像自适应智能识别模型库及水华面积算法研发/评测/20261015-v2-visual-audit/01-comparison.png)

## 样本 2｜第二张：找到了右侧绿色区域，反光下边界仍不稳定

文件：`DJI_20250723093254.jpg`。[原始文件](/home/Shaokun.Tang/Projects/LifeKernel/projects/lab/蓝藻水华图像自适应智能识别模型库及水华面积算法研发/评测/20261015-v2-visual-audit/originals/DJI_20250723093254.jpg) · [评测范围](/home/Shaokun.Tang/Projects/LifeKernel/projects/lab/蓝藻水华图像自适应智能识别模型库及水华面积算法研发/评测/20261015-v2-visual-audit/02-roi-location.jpg)

![样本 2 完整原图预览](/home/Shaokun.Tang/Projects/LifeKernel/projects/lab/蓝藻水华图像自适应智能识别模型库及水华面积算法研发/评测/20261015-v2-visual-audit/02-full.jpg)

**看到了什么：** 原图大面积是灰色水面和强波纹，右侧有绿色条带。MAE 把主要预测放在右侧，没有把左边大片反光水面一起选入，主体位置合理；右下若干片区与标注仍不重合。

**我的判断：** 这张支持 MAE 能迁移到带反光的画面，但 65.34% 的前景 IoU 混合了局部漏检和边界差异，不能全部解释成标注问题。

![样本 2 标注与预测五联图](/home/Shaokun.Tang/Projects/LifeKernel/projects/lab/蓝藻水华图像自适应智能识别模型库及水华面积算法研发/评测/20261015-v2-visual-audit/02-comparison.png)

## 样本 3｜第三张：岸边明显区域被识别，远水面的大块标注较难确认

文件：`DJI_20251016113147.jpg`。[原始文件](/home/Shaokun.Tang/Projects/LifeKernel/projects/lab/蓝藻水华图像自适应智能识别模型库及水华面积算法研发/评测/20261015-v2-visual-audit/originals/DJI_20251016113147.jpg) · [评测范围](/home/Shaokun.Tang/Projects/LifeKernel/projects/lab/蓝藻水华图像自适应智能识别模型库及水华面积算法研发/评测/20261015-v2-visual-audit/03-roi-location.jpg)

![样本 3 完整原图预览](/home/Shaokun.Tang/Projects/LifeKernel/projects/lab/蓝藻水华图像自适应智能识别模型库及水华面积算法研发/评测/20261015-v2-visual-audit/03-full.jpg)

**看到了什么：** 原图右侧岸边、植被间可见较鲜明的绿色聚集区域；左侧水面较平滑。MAE 保留了靠岸细带和部分绿色斑块，V2 在左侧另标了大块折线区域，其中一些边缘在 RGB 上难以对应到明确变化。

**我的判断：** 这是支持你疑问的另一例：34.74% 的分数低，不意味着模型连主要可见区域都没找到。但左侧淡色区域究竟是应检目标还是标注过宽，仍需领域判断。旧 V2 模型在这张只有 24.02%，它也不能作为标注正确性的裁判。

![样本 3 标注与预测五联图](/home/Shaokun.Tang/Projects/LifeKernel/projects/lab/蓝藻水华图像自适应智能识别模型库及水华面积算法研发/评测/20261015-v2-visual-audit/03-comparison.png)

## 样本 4｜原来的最后一张：看不清整片水面的类别

文件：`DJI_20250409145731.jpg`。[原始文件](/home/Shaokun.Tang/Projects/LifeKernel/projects/lab/蓝藻水华图像自适应智能识别模型库及水华面积算法研发/评测/20261015-v2-visual-audit/originals/DJI_20250409145731.jpg) · [评测范围](/home/Shaokun.Tang/Projects/LifeKernel/projects/lab/蓝藻水华图像自适应智能识别模型库及水华面积算法研发/评测/20261015-v2-visual-audit/04-roi-location.jpg)

![样本 4 完整原图预览](/home/Shaokun.Tang/Projects/LifeKernel/projects/lab/蓝藻水华图像自适应智能识别模型库及水华面积算法研发/评测/20261015-v2-visual-audit/04-full.jpg)

**看到了什么：** 完整原图仍以黄绿色水面为主，能清楚看到岸线、波纹和少量露出物，难看到像样本 1 右侧那样具有更鲜明差异的聚集区域。V2 标注覆盖几乎整个可见水面，MAE 则无前景。原 ISAT 文件确实以 cyanobacteria 类别圈定大块水面，图像级 note 为空；这项元数据没有解释为何把整片水面归为前景。

**我的判断：** 我赞同你说的“人眼也看不出来”。应把它列为语义待判样本，不能只凭 MAE 的 0% 判断图像泛化崩溃，也不能凭肉眼不确定就把标注删掉。旧模型的 99.01% 仅证明它更贴合当前 V2 标注。

![样本 4 标注与预测五联图](/home/Shaokun.Tang/Projects/LifeKernel/projects/lab/蓝藻水华图像自适应智能识别模型库及水华面积算法研发/评测/20261015-v2-visual-audit/04-comparison.png)

## 样本 5｜新增：泛绿水面被大面积标为前景

文件：`DJI_20251110070624.jpg`。[原始文件](/home/Shaokun.Tang/Projects/LifeKernel/projects/lab/蓝藻水华图像自适应智能识别模型库及水华面积算法研发/评测/20261015-v2-visual-audit/originals/DJI_20251110070624.jpg) · [评测范围](/home/Shaokun.Tang/Projects/LifeKernel/projects/lab/蓝藻水华图像自适应智能识别模型库及水华面积算法研发/评测/20261015-v2-visual-audit/05-roi-location.jpg)

![样本 5 完整原图预览](/home/Shaokun.Tang/Projects/LifeKernel/projects/lab/蓝藻水华图像自适应智能识别模型库及水华面积算法研发/评测/20261015-v2-visual-audit/05-full.jpg)

**看到了什么：** 这张由剩余日期中最大的标注漏检面积选出。画面包含泛绿水面、波纹、设施和植被，V2 将中心区域 93.92% 标为前景；MAE 全部预测背景。

**我的判断：** 它与样本 4 属于同一类争议，说明这种现象并非只有一张。图上缺少足够清晰的聚集边界，我无法独立确认“整片为前景”或“整片为背景”；这张增强的是标注目标需要澄清的证据。

![样本 5 标注与预测五联图](/home/Shaokun.Tang/Projects/LifeKernel/projects/lab/蓝藻水华图像自适应智能识别模型库及水华面积算法研发/评测/20261015-v2-visual-audit/05-comparison.png)

## 样本 6｜新增：强反光下几乎整片标为前景

文件：`DJI_20250616110520.jpg`。[原始文件](/home/Shaokun.Tang/Projects/LifeKernel/projects/lab/蓝藻水华图像自适应智能识别模型库及水华面积算法研发/评测/20261015-v2-visual-audit/originals/DJI_20250616110520.jpg) · [评测范围](/home/Shaokun.Tang/Projects/LifeKernel/projects/lab/蓝藻水华图像自适应智能识别模型库及水华面积算法研发/评测/20261015-v2-visual-audit/06-roi-location.jpg)

![样本 6 完整原图预览](/home/Shaokun.Tang/Projects/LifeKernel/projects/lab/蓝藻水华图像自适应智能识别模型库及水华面积算法研发/评测/20261015-v2-visual-audit/06-full.jpg)

**看到了什么：** 这张是排除样本 5 日期后漏检像素最多的一张。中心有强反光，周围是黄绿色水面，右侧有植被。V2 把除植被等物体外的大部分水面标为前景，覆盖 93.15%；MAE 只有 35 个前景像素。

**我的判断：** 反光影响了可见细节，而当前标注仍要求整片识别。它同时容纳两种解释：MAE 未覆盖这类目标，或者训练与评测对弥散水色的定义不同。仅凭 RGB 无法把责任全部归到任何一方。

![样本 6 标注与预测五联图](/home/Shaokun.Tang/Projects/LifeKernel/projects/lab/蓝藻水华图像自适应智能识别模型库及水华面积算法研发/评测/20261015-v2-visual-audit/06-comparison.png)

## 样本 7｜新增反例：MAE 在反光、波纹区扩大了预测范围

文件：`DJI_20250605110734.jpg`。[原始文件](/home/Shaokun.Tang/Projects/LifeKernel/projects/lab/蓝藻水华图像自适应智能识别模型库及水华面积算法研发/评测/20261015-v2-visual-audit/originals/DJI_20250605110734.jpg) · [评测范围](/home/Shaokun.Tang/Projects/LifeKernel/projects/lab/蓝藻水华图像自适应智能识别模型库及水华面积算法研发/评测/20261015-v2-visual-audit/07-roi-location.jpg)

![样本 7 完整原图预览](/home/Shaokun.Tang/Projects/LifeKernel/projects/lab/蓝藻水华图像自适应智能识别模型库及水华面积算法研发/评测/20261015-v2-visual-audit/07-full.jpg)

**看到了什么：** 这张由剩余日期中最大的标注误检面积选出。原图左侧较绿，右侧和中心有大片灰色波纹与亮反光。V2 只圈了左侧若干片区；MAE 还把右上、右下的大片区域预测为前景，前景占比从标注的 8.02% 扩到 50.65%。

**我的判断：** 从图像可见证据看，我倾向于认为这里有明显的反光／波纹误检。不能因为部分标注值得质疑，就默认所有模型额外预测都是漏标。这张直接限制了“低分只是标注问题”的解释。

![样本 7 标注与预测五联图](/home/Shaokun.Tang/Projects/LifeKernel/projects/lab/蓝藻水华图像自适应智能识别模型库及水华面积算法研发/评测/20261015-v2-visual-audit/07-comparison.png)

## 样本 8｜新增：主体找对，面积接近不代表位置完全对

文件：`DJI_20251009113106.jpg`。[原始文件](/home/Shaokun.Tang/Projects/LifeKernel/projects/lab/蓝藻水华图像自适应智能识别模型库及水华面积算法研发/评测/20261015-v2-visual-audit/originals/DJI_20251009113106.jpg) · [评测范围](/home/Shaokun.Tang/Projects/LifeKernel/projects/lab/蓝藻水华图像自适应智能识别模型库及水华面积算法研发/评测/20261015-v2-visual-audit/08-roi-location.jpg)

![样本 8 完整原图预览](/home/Shaokun.Tang/Projects/LifeKernel/projects/lab/蓝藻水华图像自适应智能识别模型库及水华面积算法研发/评测/20261015-v2-visual-audit/08-full.jpg)

**看到了什么：** MAE 找到了右侧绿色区域和左侧部分绿色水面，预测面积 43.06%，接近 V2 的 40.57%；但差异图仍能看到较宽的橙色、紫红色边界带，右下、左下都有位置分歧。

**我的判断：** 这张支持主体定位有迁移能力，也说明总面积接近不能替代像素重合。过渡带的标注可能偏粗，MAE 同时也存在局部扩张和收缩，尚无依据把整片差异判给标注。

![样本 8 标注与预测五联图](/home/Shaokun.Tang/Projects/LifeKernel/projects/lab/蓝藻水华图像自适应智能识别模型库及水华面积算法研发/评测/20261015-v2-visual-audit/08-comparison.png)

## 样本 9｜新增较好样本：绿色主体与标注高度重合

文件：`DJI_20250503071042.jpg`。[原始文件](/home/Shaokun.Tang/Projects/LifeKernel/projects/lab/蓝藻水华图像自适应智能识别模型库及水华面积算法研发/评测/20261015-v2-visual-audit/originals/DJI_20250503071042.jpg) · [评测范围](/home/Shaokun.Tang/Projects/LifeKernel/projects/lab/蓝藻水华图像自适应智能识别模型库及水华面积算法研发/评测/20261015-v2-visual-audit/09-roi-location.jpg)

![样本 9 完整原图预览](/home/Shaokun.Tang/Projects/LifeKernel/projects/lab/蓝藻水华图像自适应智能识别模型库及水华面积算法研发/评测/20261015-v2-visual-audit/09-full.jpg)

**看到了什么：** 这是排除此前样本日期后前景 IoU 最高的一张。原图左侧更绿、右侧偏灰黄，中间为渐变。MAE 覆盖了左侧主体，前景 IoU 85.73%；V2 在中部使用较平直的分界，MAE 的边缘更不规则。

**我的判断：** 它支持“未见日期上的主体识别仍然不错”。中下部边界位置依然有分歧，不能仅因模型边缘更自然就判它更准确。

![样本 9 标注与预测五联图](/home/Shaokun.Tang/Projects/LifeKernel/projects/lab/蓝藻水华图像自适应智能识别模型库及水华面积算法研发/评测/20261015-v2-visual-audit/09-comparison.png)

## 样本 10｜新增较好样本：识别窄水带，也保留可见的不完整

文件：`DJI_20250401140753.jpg`。[原始文件](/home/Shaokun.Tang/Projects/LifeKernel/projects/lab/蓝藻水华图像自适应智能识别模型库及水华面积算法研发/评测/20261015-v2-visual-audit/originals/DJI_20250401140753.jpg) · [评测范围](/home/Shaokun.Tang/Projects/LifeKernel/projects/lab/蓝藻水华图像自适应智能识别模型库及水华面积算法研发/评测/20261015-v2-visual-audit/10-roi-location.jpg)

![样本 10 完整原图预览](/home/Shaokun.Tang/Projects/LifeKernel/projects/lab/蓝藻水华图像自适应智能识别模型库及水华面积算法研发/评测/20261015-v2-visual-audit/10-full.jpg)

**看到了什么：** 原图上方有一条偏深绿的窄水带，下方大水面偏灰黄。MAE 主要识别了上方水带，基本没有扩展到大片陆地、植被和下方水面；但水带右上段出现断开，并缩掉部分标注范围。

**我的判断：** 这张支持模型学到了一定区分能力，同时保留了局部分割不完整的证据。对右上连续水带是否全部应归前景仍需统一标准；即使修正了 V2 标注，模型也仍有值得检查的局部问题。

![样本 10 标注与预测五联图](/home/Shaokun.Tang/Projects/LifeKernel/projects/lab/蓝藻水华图像自适应智能识别模型库及水华面积算法研发/评测/20261015-v2-visual-audit/10-comparison.png)

## 对后续工作的建议

先拿样本 1、3、4、5、6 的原图给项目领域人员确认：前景究竟指“可见的水面聚集水华”，还是也包括“颜色泛绿但无清晰聚集边界的水面”；渐变、反光遮挡区域如何处理。样本 7 单独保留为模型误检候选，不随标注争议一起消失。

如果要形成“泛化性很好”的结论，应在目标定义明确后，对独立抽样、统一复核的图像重新评估；这次选出的 10 张用于定位问题，不能承担那个总体结论。当前先保留原标注、固定权重和原成绩，没有改标或训练。

## 数据与复现

- 实际推理主机：`hhu-lab-3090-tsk / R740`，`/home/tsk/projects/cyanobacteria_mae`；不是 Git 仓库，没有分支。沿用原 MAE 专家选择和权重，仅对新增 6 张及原 batch 配对重推理，前 4 张复用已保存掩膜。
- 原始图源：`/home/tsk/projects/cyanobacteria_mae/data/蓝藻-分割/v2/dataset/images/`；标注源为同层 `masks_v2/` 和 `labels_v2/`。其中样本 5 为 4000×3000，其余为 4032×3024。
- 所有图片和原始 JPG 副本保存在 [本地项目附件目录](/home/Shaokun.Tang/Projects/LifeKernel/projects/lab/蓝藻水华图像自适应智能识别模型库及水华面积算法研发/评测/20261015-v2-visual-audit/)，远端在 `experiments/mae-v2-original-test-20261015/visual_audit/`。图片不进入 LifeKernel Git，报告、脚本和轻量清单进入 Git。
- [生成脚本](/home/Shaokun.Tang/Projects/LifeKernel/research/cyanobacteria-scene-augmentation/results-v2-original-20261015/visual_audit.py) · [逐图结果及原始路径](/home/Shaokun.Tang/Projects/LifeKernel/research/cyanobacteria-scene-augmentation/results-v2-original-20261015/visual_audit_manifest.json)。
- 已逐图目视查看；预处理后的 RGB 与原图对应裁剪核对到最大 1 灰度级，GT 与旧掩膜一致，新增推理与正式逐图前景 IoU 的差均小于 0.1 个百分点。图片不包含生成式修补或内容替换。
