# LifeKernel 待办

## 蓝藻旧形态分类 MAE（历史计划）

以下保留11月9日计划的当时状态；其后已完成新一轮形态分类，研究又转入五级严重程度。最新进展见[蓝藻总览](wiki/projects/cyanobacteria-water-bloom-vision.md)。

按本人要求登记六步计划；2026-11-09 已授权完整实施，四模型到分类 MAE 的正式流水线已启动。当前状态与恢复入口统一见[计划执行进展](wiki/projects/cyanobacteria/history/classification-morphology-first-round.md#执行进展)；[原始讨论](conversation://codex/01a1582c-94c7-7aa1-95a0-0d492832bbe3)。

- [x] **1. 恢复分类基础**：本人 notebook 的模型和预处理已恢复，旧权重严格加载、单图推理及 4161 张诊断复测已完成。新实验固定使用 3547 张日期已知图片，614 张日期未知图独立排除；历史成绩的逐图划分继续作为追溯事项。详见[源码恢复与数据盘点](wiki/projects/cyanobacteria/history/classification-recovery.md)。
- [x] **2. 固定划分并跑通单模型**：四份来源清单已按日期隔离并冻结；五分类及存在性双头已迁入 Lightning/Hydra，必要 CPU 回归通过，首模型已跑通完整骨干冻结与解冻 epoch 的训练、验证和 checkpoint 保存。正式模型继续在第 4 步训练。
- [x] **3. 构建完整三场景数据**：低照度、弱对比、反光三个 medium 场景已生成全部 10641 张图；同源派生图继承固定集合，pooled 使用三个场景清单的并集，参考图仅来自专家训练来源。
- [ ] **4. 训练三个专家与混合基线（当时进行中）**：GPU 0 统一配方串行训练 seed 42 的四模型，训练完成后自动进入逐图评测与路由训练。
- [ ] **5. 适配分类 MAE（代码已接入，待训练）**：已实现独立来源的表现矩阵、收益加权正确集合损失、两阶段路由与只运行被选专家的推理；等待四模型完成后自动执行。路由候选只含三个专家。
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
