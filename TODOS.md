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

  同步入口、Hook 和规则迁移已实现，测试通过，项目配置已确认启用且受信任。待在真实 Codex App 会话中验收 `apply_patch`、Bash 非零退出、长命令完成及 code mode 反馈；非 Codex 宿主或跨工作树修改提交前，显式执行 `wiki-index ensure`。实现与部署状态统一见 [Wiki 运行层](wiki/projects/lifekernel/wiki-retrieval-runtime.md#当前状态)。

- [ ] **RustFS 的独立设备备份**

  本机仍为单机单盘，服务健康与历史版本不替代独立设备备份。增量版本备份与 SHA-256 核验/恢复工具 [backup.py](scripts/rustfs/backup.py) 已就绪并完成验证；待确认独立物理目标设备或远端自控主机（如 `xiaoxin-wsl` / 外接硬盘）后执行首轮异机同步。现行边界见 [RustFS 维护说明](scripts/rustfs/README.md#运维与恢复边界)。

## 已完成的基础工作

- **Prompt 与规则治理标准沉淀（2026-12-09）**：在 [prompt-writing.md](.agents/skills/writing-pack/ai-writing-rules/references/prompt-writing.md) 沉淀 Prompt 编写原则并接入 `AGENTS.md`、`ai-writing-rules`、模板与 `.codex/model-instructions/README.md`；同步精简重构 `using-wiki`、`write-technical-design`、`Assistant.ini.md`、`AGENTS.ini.md`、`review-guide.md`，清理部分可恢复历史 `tmp/` 临时产物。
- **飞书联系人与群组知识迁移（2026-12-09）**：将原 `feishu/联系人/*/PROFILE.md` 及群组协作上下文并入 [wiki/people/](wiki/people/index.md)；`feishu/` 仅保留账号、群组和联系人 `meta.yaml` 采集识别配置。

- Wiki 的导航、OKF 校验和检索已统一到 `wiki-index ensure`；Hook 的真实事件验收单列在上方。[设计与实施](wiki/projects/lifekernel/wiki-index-sync-design.md)
- 研究正文、正式报告与已收尾的本人复盘已归 Wiki；已发布日证据、旧周报和收藏迁入 RustFS，撤销旧 `data/` 常驻副本。上传核验成功后清理工作原件，失败保留。迁移批次、测试与恢复记录见[证据存储](wiki/projects/lifekernel/evidence-storage.md)，策略见[数据放置](wiki/decisions/lifekernel-data-placement.md)。
- 2026-11-06 完成本轮文档修正、工作树回收、主题归并和缓存筛选，结果与恢复入口见[整理回执](wiki/journal/maintenance/2026/11/06/2026-11-06-maintenance-closeout.md)。
