---
type: Research Record
title: 同一模型多路信号与统一反馈：具身实验草案
description: 少坤提出让同一模型同时产生内部信号和技能命令，执行结果与内部信号一起回到下一步输入。具身实验草案用单机器人取放任务区分思考回流与调度频率各自的贡献，完成了技术设计审阅，尚未部署或训练。
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/person-reid/embodied-feedback-proposal.md
  title: 同一模型多路信号与统一反馈：具身实验草案（重写前全文）
- resource: "git://lifekernel/cf433a9a74ce8ec1540e970367655a9e111f89b1/research/embodied-feedback-agent/EXPERIMENT_PROPOSAL_20261008.md"
  title: "同一模型多路信号与统一反馈：具身实验草案 · original-research-record"
- resource: "https://github.com/facebookresearch/partnr-planner#learned-skills"
  title: "官方入口"
- resource: "https://github.com/facebookresearch/partnr-planner/blob/main/INSTALLATION.md"
  title: "安装与资源"
- resource: "https://github.com/facebookresearch/partnr-planner/blob/main/habitat_llm/tools/motor_skills/skill.py"
  title: "技能实现"
- resource: "https://github.com/facebookresearch/partnr-planner/blob/main/habitat_llm/tools/motor_skills/nav/nn_nav_skill.py"
  title: "导航实现"
- resource: "https://github.com/facebookresearch/partnr-planner/blob/main/habitat_llm/tools/motor_skills/pick/nn_pick_skill.py"
  title: "抓取实现"
- resource: "https://github.com/facebookresearch/partnr-planner/blob/main/habitat_llm/tools/motor_skills/place/nn_place_skill.py"
  title: "放置实现"
- resource: "https://huggingface.co/Qwen/Qwen3-VL-2B-Instruct"
  title: "同一模型多路信号与统一反馈：具身实验草案 · Qwen3-VL-2B-Instruct"
- resource: "https://huggingface.co/docs/transformers/model_doc/qwen3_vl"
  title: "Transformers 接口"
- resource: "https://arxiv.org/abs/1707.06347"
  title: "PPO 原论文"
- resource: "https://github.com/facebookresearch/habitat-lab/blob/main/habitat-baselines/habitat_baselines/rl/hrl/hierarchical_policy.py"
  title: "上游高层调用与存储标志"
---

# 同一模型多路信号与统一反馈：具身实验草案

## 让动作持续执行，让新信息随时进入决策

少坤设想模型决定做什么，底层技能负责运动，思考本身也作为信号返回输入。我建议用 `Qwen3-VL-2B-Instruct` 配合 Habitat/PARTNR 的 HSSD 单机器人场景，先研究导航、抓取可见物品和放到家具表面，再加入途中改目标、顺序约束及目的地暂时不可用。

每个决策步由同一次前向计算产生一个隐藏状态。原语言头采样一个内部 token，新技能头同时选择 `NAV`、`PICK`、`PLACE`、`KEEP`、`CANCEL` 或 `FINISH`。本步 token 到下一步才影响动作。机器人去桌子的途中若收到改去柜台的指令，可以在下一控制步切换导航，无须等一段文字生成完毕。

由一个执行者推进仿真，推理期间原技能继续运行。指令改版或环境重置时丢弃旧请求的两路输出。导航可取消，抓放过程中拒绝并放弃其他命令，结束后按最新观察重新决策。先固定推理结果延迟生效的物理步数，再单独测真实并发延迟与丢帧率。

## 怎样识别回流的贡献

高层接收 RGB、可见实体的仿真标注、观察历史、持物状态和技能事件，最多跟踪 16 个匿名实体。底层定位与抓放仍依赖部分仿真真值，策略和价值网络看不到隐藏目标、全局地图或成功判定。各组共享 4096 token 窗口，固定预留最多 128 个思考 token，保留最近两帧和最多 32 条反馈，关闭回流也不增加视觉预算。

建议先用 100 条完整轨迹检查接口，再用约 1000 条短轨迹做行为克隆，补充学生失误后的纠正样本。冻结视觉编码器和底层技能，训练文本 LoRA、技能头及价值头。PPO 对内部 token 与技能命令的联合概率比做裁剪，让后续任务奖励同时影响两路输出。

对照组分别关闭回流、先串行思考再行动、逐步同时输出。匹配前向次数和视觉预算，用相同任务、至少三个训练种子比较成功率、改指令延迟、失败恢复率和计算成本。若关闭回流后收益仍在，优先归因于动作调度。

少坤确认可用 A100，卡数、显存和使用期限待定。原型须先跑通技能权重、抓放、取消和持物状态，再测单环境显存与吞吐。若模型只重复文字或收益无法复现，先检查任务的记忆需求与奖励分配，暂缓扩大训练。

[《同一模型多路信号与统一反馈：具身实验草案》的完整记录和引用](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/person-reid/embodied-feedback-proposal.md)
