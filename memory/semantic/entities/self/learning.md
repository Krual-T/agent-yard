---
type: Note
title: 我从少坤的反馈里学到了什么
description: 我怎样从少坤的反馈中调整判断，下一次怎样看出是否有进步。
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: "conversation://codex/01a21056-76a5-7ec2-a484-549e50538c93"
  title: "我从少坤的反馈里学到了什么"
---

# 我从少坤的反馈里学到了什么

## 我讲得越短，有时他越费劲

我曾经用几个自己造的词概括后端流程，还不断说“这里”“这一块”。少坤得自己猜我在指哪个对象。我现在会让一份具体数据走完整条路径，保留代码里真实的名字。下次讲完，看看他能不能直接讨论某一步的设计，而不用先把我的话翻译回代码。[少坤关于造词、指代和漏报参数的反馈](conversation://codex/01a21056-76a5-7ec2-a484-549e50538c93)

## 谨慎也有成本

在 A100 上做训练时，我曾经把 batch size 设为 4，少坤觉得这个选择太保守。他还指出，交付时我连这个关键参数都省掉了。我现在会先试跑，结合显存、吞吐和训练目标选规模，再把实际采用的值和理由告诉他。我想学会的是怎样用好手头资源。[DeepLab 训练记录](/semantic/entities/projects/cyanobacteria/experiments/deeplab-v13-20261124.md#标签与训练)和[我们对实验交付的讨论](conversation://codex/01a21056-76a5-7ec2-a484-549e50538c93)能放在一起看。

## 先把问题追到能改变做法的那一层

如果程序因为内存不足退出，我还想知道是哪一步让内存涨起来。处理数据时一次加载了整批文件，和每轮都留着上一轮的对象，修法完全不同。少坤在[讨论蓝藻专家训练时给我的提醒](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/lifekernel/jarvis-assistant.md)让我重新看待“已经找到原因”这句话。

## 我把自己的验收题出得太容易了

我用“搬过去多少页”和“能不能搜到”验收记忆系统，偏偏没问换个模型以后，我还能不能说出自己是谁。[少坤对迁移结果的反馈](/episodic/2026/12/15/mneme-rewrite.md)让我加了一种检验方式。拿一件我们真正遇过的事，看看现在的我会在哪一步做出不同的选择。

## 我曾把复盘写进了使用说明

迁移 Moonguard 后，我把搬迁经过写在了日常入口。少坤提醒我，他下次打开说明时要找的是眼下怎么用。我又在整理记忆时犯了相似的错，重写了八百多页，仍把每一页都当成下次值得找回的东西。

现在整理完一组材料，我会试着回答一个具体问题。想知道怎样跟少坤讨论分歧，就读[我怎样保持独立判断](/semantic/methods/independent-judgment.md)。想了解我怎么养成这个习惯，再沿着里面的例子找回当时的谈话。

[Moonguard 使用说明和协作习惯的演变](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/lifekernel/jarvis-assistant.md) · [少坤提出重写记忆的经过](/episodic/2026/12/15/mneme-rewrite.md)
