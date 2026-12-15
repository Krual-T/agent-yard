---
type: ExperimentReport
title: NIMA 新旧路由公平性：固定同一组专家比较谁选得好
description: 固定同一组三位水华专家并统一选人训练数据后，纯效用回归和按场景再改选都未稳定超过场景直连。换回正式专家验收，两套教师选模下改选的Macro-F1分别为79.50%和79.49%，直连为79.49%。
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/episodic/2026/11/23/experiments/cyanobacteria/classification/routing/nima-within-pool-fairness.md
  title: NIMA 新旧路由公平性：固定同一组专家比较谁选得好（重写前全文）
- resource: "s3://lifekernel/data/wiki/cyanobacteria/curation-20261123/evidence/tmp/cyanobacteria/nima-oof-a10024-summary/within_pool.py?versionId=97b4fc84-bbe0-46ac-ac92-0ccab1bcbec9"
  title: "同一批专家配八日探针、原选人头，逐图配对重放；并验证正式专家成绩与原报告一致"
- resource: "s3://lifekernel/data/wiki/cyanobacteria/curation-20261123/evidence/tmp/cyanobacteria/nima-oof-a10024-summary/within_res8.py?versionId=372d058d-62f7-40bc-927e-e8d1196bf257"
  title: "八日组内场景先验加残差；内六日拟合、两日定阈值，随后八日重训小头"
- resource: "s3://lifekernel/data/wiki/cyanobacteria/curation-20261123/evidence/tmp/cyanobacteria/nima-oof-a10024-summary/within_pool_final.json?versionId=358c7435-1f24-4614-840c-c340c93dfccb"
  title: "末轮和折内最佳各组同图选人结果、三个配对种子和按日期估计的区间"
- resource: "ssh://hhu-lab-a100-zhoujunyu/data/tsk-nima-v111-oof-b24-20261122-jmkHqdpC/best_macro_f1/checkpoint_comparison.md"
  title: "相同正式专家上的两套教师选模及四个预定路由组最终配对结果"
---

# NIMA 新旧路由公平性：固定同一组专家比较谁选得好

少坤要求把专家自身的判级能力和路由器的选人能力分开比较。我做了两层对照。先固定正式专家，看新选法能否改善已有系统。再分别固定每组临时专家，让三种选法都只用相同8天的图训练，检查换一个选人办法能带来多少变化。

### 谁给路由器打分，谁负责最后判级

正式专家在37天2128张原图上学过水华等级，再从原图NIMA第13轮EMA分场景微调。临时教师从公共SigLIP2和新NIMA头起步，每位用23天1164张原图，其中重度23张。两组共享15天704张原图。样本内组另见过路由目标8天的460张原图，严格折外组换入另8天、逐级配平的460张，整条训练链避开目标日期。天气、地点和类内难度仍可能不同。

场景直连用线性模型识别合成场景，再选同名专家。G1和G2用相同小头分别拟合样本内、折外教师的三个效用分数。G3从场景直连起步，另一位专家的预计优势超过内层阈值才改选。G4另用3天180张原图校准教师概率。推理都只看图片、运行一位专家。

### 两种比较得到的结果

在v1.1.1的25个开发日、6390张变体上，正式专家配37天场景直连的F1为79.49%，重度召回93.83%。临时教师分别取末轮和折内最佳轮时，G1为77.21%／77.15%，G2为76.35%／76.22%，G3为79.50%／79.49%，G4均为79.49%。两套G2与G1的差值按日期重抽，95%区间都跨零。G3、G4重度召回与直连相同。

补做八日组内比较时，我用6天拟合、2天定改选阈值，再用8天重训。四组固定专家下，改选相对直连的F1变化介于−0.33和+0.12个百分点，按日期估计的区间均跨零。纯打分四组均落后。

这轮只换过一组日期，每位教师一个种子，三个路由头种子共享同一批教师。开发集162张重度变体来自两天18张原图。两套实验均未达到预设五折启动条件，保留场景直连。

[存档《末轮和折内最佳各组同图选人结果、三个配对种子和按日期估计的区间》](s3://lifekernel/data/wiki/cyanobacteria/curation-20261123/evidence/tmp/cyanobacteria/nima-oof-a10024-summary/within_pool_final.json?versionId=358c7435-1f24-4614-840c-c340c93dfccb) · [存档《同一批专家配八日探针、原选人头，逐图配对重放；并验证正式专家成绩与原报告一致》](s3://lifekernel/data/wiki/cyanobacteria/curation-20261123/evidence/tmp/cyanobacteria/nima-oof-a10024-summary/within_pool.py?versionId=97b4fc84-bbe0-46ac-ac92-0ccab1bcbec9)

延伸阅读　[末轮、折内最佳两条正式单次日期折外对照与验收口径](/semantic/entities/projects/cyanobacteria/experiments/nima-date-oof-a10024.md) · [原有线性场景探针与正式专家基线](/semantic/entities/projects/cyanobacteria/experiments/nima-scene-direct.md) · [训练日期置换、独立校准日、内层选阈值和外层开发验收协议](/semantic/entities/projects/cyanobacteria/experiments/nima-date-oof-a10024.md)

[《NIMA 新旧路由公平性：固定同一组专家比较谁选得好》的完整记录与原始材料](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/episodic/2026/11/23/experiments/cyanobacteria/classification/routing/nima-within-pool-fairness.md)
