# SigLIP 2与领域MiT-B3部分解冻路由

2026-10-06，用户“go”授权执行两路方案。三专家、V1纯增强数据和性能真值矩阵保持固定。路由仅从暗光、弱分离、反光三个专家中选一个；混合模型仅作比较及MiT初始化来源。

## 实现

[train_adapted_router.py](train_adapted_router.py)复用既有矩阵、收益权重、裁剪、oracle与混淆计数汇总函数。两条路线共享训练代码，差异只有编码器、对应预处理和解冻范围。

| 项目 | SigLIP 2 | 领域MiT-B3 |
| --- | --- | --- |
| 初始化 | SigLIP2 Base/16-384视觉塔 | 已训练pooled分割模型的net.encoder权重 |
| 实现 | timm vit_base_patch16_siglip_384，v2_webli权重 | segmentation_models_pytorch mit_b3 |
| 输出 | 原生attention pooling，768维 | 最后stage特征全局平均，512维 |
| 头 | 768→128→3，ReLU、Dropout0.2 | 512→128→3，同样激活和dropout |
| 解冻 | 最后两个block、输出归一化及attention pooling | 第四stage的patch_embed4、block4、norm4 |
| 固定部分 | patch embedding、位置编码、前10个block等 | 前三个stage |

输入沿用专家实际可见的896²中心ROI，PIL bicubic缩放到384²，不重新裁剪、不叠加颜色增强。SigLIP归一化mean/std均0.5，MiT使用ImageNet归一化。与旧ResNet224不同，前后差异不能只归因于骨干。

第一阶段冻结全部编码器，以每个winner类别正top2 gap前50%简单样本训练小头，最多15轮、头lr1e-3。第二阶段继承第一阶段所选头，用全量训练样本微调指定末端层，最多35轮，编码器lr1e-5、头lr1e-4。两阶段均为收益加权winner CE：1+4×clip(gap/训练集合P95,0,1)，除以当阶段平均权重；AdamW wd1e-4，cosine降至初始lr的0.1，patience8。

有效batch64，第二阶段microbatch8、按实际末组大小正确累积梯度，BF16 autocast、FP32参数和loss。每阶段seed42/43。每折独立恢复初始编码器和随机头；阶段二只继承当前fit的阶段一权重。内部验证按实际路由汇总fgIoU选模，同分用CE破平局；stage1最佳恢复后进入stage2。

## 固定前半段缓存

只缓存固定且eval-mode的prefix输出。SigLIP缓存第10个block之后的tokens；MiT缓存第三stage特征图。第二阶段每个batch仍执行末端层的前向、反向与参数更新，不是继续使用冻结全编码器特征。尾部在每折内独立训练，共享固定prefix不引入外日期拟合。

提取时对首个真实batch比较拆分前向与完整原编码器，要求输出逐值一致。MiT实测prefix形状N×320×24×24，输出N×512；梯度仅进入第四stage，编码器可训练参数10,995,712。训练完成后还会比较同一最终模型的完整RGB前向与缓存尾部前向，并测batch1路由GPU耗时；部署不依赖数据集特征缓存。

## 评估和产物

使用1,674视图／186源图／六日期。沿用六外日期、循环内日期：四日期内部训练选两个阶段轮次，五日期从初始权重重拟合，再产生外日期预测。最终两个阶段的轮次分别取六折中位数，全部开发数据拟合最终router.pt。

报告整体、三个场景和六日期的fg/bg/mIoU，按所选专家真实TN/FP/FN/TP重算；同时保存winner准确率与regret。旧ResNet课程模型、pooled、同场景选择和两种oracle作为对照。仍是开发CV，原专家选模及此前方法调整已用过这些日期，不冒充独立测试。本轮不打开机制增强test。

服务器`hhu-lab-3090-tsk`，根`/home/tsk/projects/cyanobacteria_mae`：

- 代码快照：`experiments/router-backbones-code-20261006/`。
- MiT输出：`experiments/router-mit-adapted-20261006/`，日志为同前缀`.log`，GPU1。
- SigLIP输出计划：`experiments/router-siglip2-adapted-20261006/`，日志为同前缀`.log`，GPU0。
- 每路保存固定prefix缓存、六个完整外折router、folds.json、逐图预测、summary、protocol、report与最终完整router.pt。
- 同脚本predict入口从RGB选专家，再只加载执行被选中的一个分割模型，输出896²ROI掩膜。

权重来源核对：[timm视觉塔说明](https://huggingface.co/timm/vit_base_patch16_siglip_384.v2_webli)明确为SigLIP2视觉塔，[Google官方发布页](https://google-research.github.io/big_vision/big_vision/configs/proj/image_text/README_siglip2.html)列出Base/16-384。

## 执行状态

MiT已完成六折、最终头和单图部署烟测，最终阶段轮次4+1。前景／背景／mIoU为74.83/84.79/79.81%，低于ResNet课程路由75.31/85.02/80.17%。暗光75.22/85.65/80.43%，弱分离73.87/83.56/78.71%，反光75.44/85.15/80.29%。单张预处理后tensor经过完整路由器的GPU中位耗时36.78ms，不含I/O与分割专家耗时。结果见[MiT报告](results-mit-adapted-20261006/report.md)、[完整历史](results-mit-adapted-20261006/summary.json)。

SigLIP已通过权重加载、完整／拆分前向一致性、梯度范围检查，并于21:47左右启动GPU0六折训练。视觉特征768维；固定prefix为N×576×768，末端可训练21,264,384参数。

Hugging Face及镜像权重下载连接异常，最终从Google官方`https://storage.googleapis.com/big_vision/siglip2/siglip2_b16_384.npz`取得原始checkpoint，使用timm自带load_pretrained仅读入params/img视觉权重。未改用初代SigLIP，未新装transformers或替换项目环境。服务器已装timm1.0.28、torch2.5.1+cu121。失败的重复下载进程已停止，残留部分下载不是可用权重。
