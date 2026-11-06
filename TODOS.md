# LifeKernel 待办

## 蓝藻分类 MAE（2026-10-20）

按本人要求登记六步计划，当前开始第 1 步。项目事实与实验记录见[蓝藻项目页](wiki/projects/cyanobacteria-water-bloom-vision.md)；[本次讨论](conversation://codex/01a1582c-94c7-7aa1-95a0-0d492832bbe3)。

- [ ] **1. 恢复分类基础（进行中）**：已从本人提供的 notebook 恢复模型代码，42 项配置与旧权重一致，388 项参数严格加载通过；单图推理及 4161 张全量复测已完成，成绩与错例已保存，全量复测不作为独立测试。已建立逐图清单，其中 3547 张可恢复拍摄日期。尚待明确 614 张图片的来源／分组口径，旧成绩对应的数据版本与逐图名单未恢复。详见[源码恢复与数据盘点](wiki/projects/cyanobacteria/classification-recovery.md)。
- [ ] **2. 固定划分并跑通单模型**：按采集日期／批次隔离训练、验证和测试，恢复五分类与蓝藻存在性输出，形成可复现的训练、推理和基线成绩；正式编码前建立远端源码版本管理和任务工作树。
- [ ] **3. 构建完整三场景数据**：以低照度、弱对比、反光为候选，确认增强和裁剪保留形态标签；衍生图跟随源图所属集合，形成三个场景数据集及其混合集合。
- [ ] **4. 训练三个专家与混合基线**：统一结构、初始化和训练规则，按完整 epoch 训练四个模型，并进行跨场景逐图评测。
- [ ] **5. 适配分类 MAE**：根据专家分类表现建立路由监督，处理并列与错选代价；路由候选只含三个专家，混合模型只作对照。
- [ ] **6. 统一测试与导出**：分别评估原图和场景增强图，比较混合模型、固定单专家、实际 MAE 与专家池上限，交付逐类指标、错误样例、模型和推理接口。

## LifeKernel 整理余项

- [ ] **Wiki Hook 的真实 App 工具事件验收**

  同步入口、Hook 和规则迁移已实现，40 项测试通过，项目配置已确认启用且受信任。最后一次真实会话核查仍未加载新 Hook；待重新加载后验证 `apply_patch`、Bash 非零退出、长命令完成及 code mode 反馈。在验收完成前显式执行 `wiki-index ensure`。实现与部署状态统一见 [Wiki 运行层](wiki/projects/lifekernel/wiki-retrieval-runtime.md#当前状态)。

- [ ] **人物知识与研究原件的迁移收尾**

  `feishu/` 的联系人、群组知识和 `research/` 剩余原件、实验结果仍需按用途归并；账号注册配置、活跃代码继续由所属模块维护。未完成采集与复盘材料保留在 `tmp/periodic-review/`。迁移和清理按具体消费者、归档回执与恢复保障判断，现状统一见[证据存储](wiki/projects/lifekernel/evidence-storage.md#本地副本与后续使用)。

- [ ] **RustFS 的独立设备备份**

  本机仍为单机单盘，服务健康与历史版本不替代独立设备备份。确定设备、范围和恢复办法后再实施；现行边界见 [RustFS 维护说明](scripts/rustfs/README.md#运维与恢复边界)。

## 已完成的基础工作

- Wiki 的导航、OKF 校验和检索已统一到 `wiki-index ensure`；Hook 的真实事件验收单列在上方。[设计与实施](wiki/research/codex-hooks/wiki-index-sync-design.md)
- 研究正文、正式报告与已收尾的本人复盘已归 Wiki；已发布日证据、旧周报和收藏迁入 RustFS，撤销旧 `data/` 常驻副本。上传核验成功后清理工作原件，失败保留。迁移批次、测试与恢复记录见[证据存储](wiki/projects/lifekernel/evidence-storage.md)，策略见[数据放置](wiki/decisions/lifekernel-data-placement.md)。
- 2026-11-06 完成本轮文档修正、工作树回收、主题归并和缓存筛选，结果与恢复入口见[整理回执](wiki/research/lifekernel-maintenance/2026-11-06-maintenance-closeout.md)。
