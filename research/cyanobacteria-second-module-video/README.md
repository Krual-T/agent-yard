# 蓝藻第二模块：四个具体任务

为2026-11-03的选题讨论制作的中文旁白动画。本片先解释四项候选，每项使用同一个示意湖泊展示输入、过程和输出。

## 观看

本次成片目录：`/home/Shaokun.Tang/Projects/LifeKernel/tmp/cyanobacteria-explainer-20261103/`。

- `观看视频.html`：带播放控件和章节跳转的本地播放器。
- `蓝藻第二模块-四个具体任务.mp4`：1080p、24 fps，中文合成配音与烧录字幕，约3分07秒。
- `subtitles.srt`、`narration.txt`：可编辑字幕与旁白文本。
- `timing.json`、`chapters.json`、`build-info.json`：实际语音时长、章节位置及构建版本。
- `preview/`：用于检查布局的各场景静帧。

| 开始时间 | 任务 | 最终输出 |
| --- | --- | --- |
| 00:00 | 开场 | 四个具体任务概览 |
| 00:13 | 水下分布恢复 | 少量深度读数→完整垂向曲线和峰值深度 |
| 00:51 | 固定监测站布设 | 历史水华地图→预算内的固定监测位置 |
| 01:29 | 巡检路径规划 | 已测读数与航程→随新读数更新的下一航点 |
| 02:08 | 定量分析Agent | 地图与问题→数值答案及图像证据 |
| 02:46 | 回顾 | 按想交付的结果选择研究方向 |

## 来源与适用范围

详细研究依据见[20个任务的Benchmark、数据与已有解法](../../wiki/research/cyanobacteria/research-directions/任务与Benchmark.md)。本片使用前轮已核实的资料，没有新增实验结果。

- 垂向剖面：[Greifen公开数据](https://doi.org/10.25678/000C8P)，[数据论文](https://www.nature.com/articles/s41597-025-04988-9)。数据中藻蓝蛋白覆盖2020年7月至2023年6月；藻蓝蛋白是蓝藻代理量，不能直接当作毒素浓度。本片曲线为生成的示意曲线。
- 监测布点：[NASA CyAN数据入口](https://oceandata.sci.gsfc.nasa.gov/api/cyan_file_search)，[监测优先位置的淡水蓝藻研究](https://doi.org/10.1111/jpy.70215)。本片三个点位是动画设定，不是运行选址算法的结果。
- 巡检规划：[CAtNIPP论文](https://proceedings.mlr.press/v205/cao23b.html)，[代码与原领域环境](https://github.com/marmotlab/CAtNIPP)。本片路线是手工设定的演示，未运行CAtNIPP。蓝藻回放环境仍需确定船测尺度、成本及历史场景；原始约300米CyAN信息不足以直接代表任意细尺度船测真值。
- 定量问答：[SQuID修订版论文](https://arxiv.org/abs/2601.13401v2)，[公开数据](https://huggingface.co/datasets/PeterAM4/SQuID)，[代码](https://github.com/PeterAMassih/SQuID)。它是通用遥感定量问答基准；蓝藻专用题目需使用已有目标掩膜与空间信息生成。视频中的三幅图均为程序生成，按像元中心是否位于500米圆内计数，三天分别16、24、19个水华像元；示意像元为100米×100米，得到0.16、0.24、0.19平方千米。该分辨率仅属于演示设置。

图中的湖泊、地图、站点、航线和数值均为原创程序示意。没有训练模型，也没有报告任何方案的实测改进幅度。每帧右上角保留“场景与数值为示意”。

## 重建

源文件：`storyboard.json`保存逐段旁白；`make_video.py`保存绘图、语音、时间编排、字幕、编码和播放器生成逻辑。

在仓库根目录运行，输出目录可更改：

```bash
uv run --script research/cyanobacteria-second-module-video/make_video.py \
  --output /home/Shaokun.Tang/Projects/LifeKernel/tmp/cyanobacteria-explainer-20261103 all
```

也可单独运行`narrate`、`preview`、`render`。生成语音使用Edge TTS的`zh-CN-XiaoxiaoNeural`，向合成服务发送的仅为公开研究任务的旁白文本，没有凭据或私人材料。已有MP3会复用；改动某段旁白后，先将输出目录该段同名MP3移动到备份位置，或使用新的输出目录。渲染会覆盖所指定目录的同名成片。

依赖固定为Pillow 13.0.0、edge-tts 7.3.1、imageio-ffmpeg 0.8.0；FFmpeg由imageio-ffmpeg提供，无需系统安装。使用本机Noto Sans CJK字体，字体路径集中在脚本顶部；换机器时需调整。字体来源：[Noto CJK](https://github.com/notofonts/noto-cjk)，SIL Open Font License。

## 核查

静帧检查覆盖开场、四个任务的输入与输出、回顾页，检查文字布局、字幕位置、取水口示意面积计算及动画状态。音画时长以每段真实合成音频为准，保留段间停顿，最后一段追加2.7秒停留。

已对成片进行完整音画解码，并抽取15个编码后的画面覆盖六个场景和关键变化；媒体时长为186.58秒，视频为1920×1080、24 fps、H.264，音频为AAC。音频响度检查确认存在非静音内容。导出音频采用48 kHz双声道。

当前工具不能直接听取音频，配音尚未人工试听。源文件和旁白进入Git；MP4、音频、静帧等可重建产物保留在忽略的`tmp/`输出目录。
