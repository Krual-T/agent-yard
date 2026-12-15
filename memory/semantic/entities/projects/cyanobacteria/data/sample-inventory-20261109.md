---
type: Research Record
title: 2026-11-09 蓝藻原图样本导入与盘点
description: R740新增2946张待标注原图，保留源清单、采集间隔、Windows压缩包导入和完整解码检查记录
tags: [cyanobacteria, dataset, inventory]
status: stable
generated:
  by: agent:jarvis
  at: 2026-11-09T23:40:01+08:00
sources:
  - id: sample-request
    resource: conversation://lifekernel/2026-11-09-cyanobacteria-sample-download
    author: human:tang-shaokun
  - id: sample-share-inventory
    resource: command://ssh/hhu-lab-3090-tsk/2026-11-09-cyanobacteria-sample-share-inventory
    author: agent:jarvis
  - id: windows-zip-import
    resource: command://ssh/hhu-lab-3090-tsk/2026-11-09-cyanobacteria-windows-zip-import
    author: agent:jarvis
  - id: original-project-record
    resource: git://lifekernel/0f725f7ebe934a8f1df76f10530dad93c56fcd60/wiki/projects/cyanobacteria-water-bloom-vision.md
    author: agent:jarvis
---

# 2026-11-09 蓝藻原图样本导入与盘点

本页从[蓝藻项目](/semantic/entities/projects/cyanobacteria/history/project-context-202608-202611.md#当前数据口径)拆出独立的数据记录，保留11月9日的原核验结果。本轮复盘整理未重新读取远端数据；后续状态按具体检查更新。

本人提供“蓝藻样本”百度网盘分享，要求下载到 **R740／3090 的 `/data1/tsk`**，并检查数据、标注或标准及统计情况。本轮目标目录为 `/data1/tsk/蓝藻样本/`，统计与检查结果放在其 `_audit/` 下。[本人要求](conversation://lifekernel/2026-11-09-cyanobacteria-sample-download)

完整读取分享目录得到 **2,946 张 JPEG，共 14,023,610,368 字节（14.02 GB／13.06 GiB）**，单层目录，没有随附标注、类别说明、轻重分级规范或训练／验证／测试划分文件。按文件名日期，覆盖 **2026-06-01—2026-07-20 的 30 个日期**，6 月 2,495 张、7 月 451 张；文件名前缀包含 9 个不同编号字段，后缀 V／W 为 2,734／212 张。设备编号和相机后缀的具体语义应结合 EXIF、采集说明确认。单张大小中位数为 4.67 MB，范围为 2.48—11.10 MB。[目录实查](command://ssh/hhu-lab-3090-tsk/2026-11-09-cyanobacteria-sample-share-inventory)

已检查 `/data1/tsk/cyanobacteria_mae` 与 `/data1/tsk/water_hyacinth_mae` 下 157,614 个图像路径，取文件名 `DJI_` 起的部分匹配，未找到同名文件；尚未进行图像内容去重。当前按待标注原图管理，与旧分类、分割数据分开保存。[目录实查](command://ssh/hhu-lab-3090-tsk/2026-11-09-cyanobacteria-sample-share-inventory)

全量 **2,946 张原图通过完整解码，异常 0 张**。其中 DJI M30T／4000×3000 为 212 张，DJI M3TD／4032×3024 为 2,734 张；全部为 RGB，均含 GPS 元数据。逐项核对源清单，缺失 0 张、大小不符 0 张。[全量检查](command://ssh/hhu-lab-3090-tsk/2026-11-09-cyanobacteria-windows-zip-import)

已查看 30 个日期各 1 张压缩预览，可见反光、零散藻带、连续聚积和岸边植被，多日出现相似岸线与拦网视角。相同编号及日期内共有 2,916 对时间相邻图片，间隔中位数 7 秒，2,824 对（96.84%）不超过 15 秒。后续划分宜先隔离采集批次，再按评估目标确定地点隔离范围。上述是样本观察和文件名统计，未据此分配轻重标签；详细结果见 `_audit/目录与样例检查.md`。[样例与时间戳检查](command://ssh/hhu-lab-3090-tsk/2026-11-09-cyanobacteria-sample-share-inventory)

**传输与落盘：** 本人随后要求删除旧网盘下载，改传 Windows 的 `D:\Downloads\蓝藻样本.zip`。已从 Windows 经校园网 SCP 直传至 `/data1/tsk/蓝藻样本.zip`（14,354,698,843 字节），并于 2026-11-09 20:27（Asia/Shanghai）完成解压与全量检查。原包共 3,067 张 JPEG，含 121 张带副本后缀的图片；与对应原图逐字节比较全部相同。解压目录保留源清单对应的 2,946 张原图，原 ZIP 保留全部副本。3,067 个 ZIP 文件项均通过内置 CRC 检查；旧下载的 1,866 张已替换，断点文件和临时登录凭据已清理。[本人要求](conversation://lifekernel/2026-11-09-cyanobacteria-sample-download) [导入结果](command://ssh/hhu-lab-3090-tsk/2026-11-09-cyanobacteria-windows-zip-import)

**检查入口：** `_audit/download_status.json` 为 `complete`；`archive_import.json` 保存导入结果与副本明细，`share_manifest.json` 保存完整源清单，`directory_statistics.json` 和 CSV 保存目录统计，`image_statistics.json`、`image_metadata.csv` 及 `数据情况说明.md` 保存全量检查结果。
