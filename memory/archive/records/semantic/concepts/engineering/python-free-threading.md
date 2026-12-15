---
type: Research Report
title: DARPA 无 GIL Python 兼容性评估
description: 实测 lxml 与 PyMuPDF 导入会重新开启 GIL，五项依赖缺少 3.14t 兼容 wheel；当前不具备整体迁移条件
status: draft
generated:
  by: agent:jarvis
sources:
  - resource: conversation://codex/01a1597d-a48c-7533-9dbf-8552774c1b78
    title: 2026-10-20 用户要求评估 DARPA 能否关闭 GIL、全部库是否支持
  - resource: git://darpa_backend/48bf2aa3
    title: Fayu 开发机 develop 源码、pyproject.toml 与 uv.lock
  - resource: command://ssh/fayu-dev-tsk/2026-10-20-free-threading-audit
    title: 已安装发行包与 PyPI 对应版本安装包核对
  - resource: command://ssh/fayu-dev-tsk/2026-10-20-free-threading-import-probe
    title: Python 3.14.0t 十个模块独立进程导入与五项二进制安装预检
  - resource: https://docs.python.org/3.14/howto/free-threading-python.html
  - resource: https://pypi.org/project/orjson/3.12.0/
  - resource: https://pymupdf.readthedocs.io/en/latest/faq/index.html
  - resource: https://greenlet.readthedocs.io/en/latest/caveats.html
  - resource: https://github.com/MagicStack/asyncpg/releases/tag/v0.31.0
  - resource: https://docs.sqlalchemy.org/en/20/changelog/changelog_20.html
---

# DARPA 无 GIL Python 兼容性评估

2026-10-20 核查结果：**当前 DARPA 无法按现有依赖整体切换为持续关闭 GIL 的运行方式，全部库尚未满足这一条件。** 隔离实测发现 lxml 6.1.3 与 PyMuPDF 1.28.2 会在导入时重新开启 GIL；另外五项当前依赖无法通过 Python 3.14t 的二进制安装预检。当前证据不支持把整个后端解释器直接替换后投入业务运行。

评估对象为 `fayu-dev-tsk:/home/tsk/projects/darpa_fullstack/darpa_backend` 的 `develop@48bf2aa3`。核查期间主仓库工作区干净。当前虚拟环境使用 CPython 3.12.12，`pyproject.toml` 要求 `>=3.12,<3.14`。默认环境有 201 个已安装发行包，其中 52 个包含至少一个 `.so` 文件；这包括 C/C++/Rust 扩展与随包附带的原生共享库，也包括开发工具。锁文件共有 230 条包记录，包含可选依赖和条件版本，不能把这两个数量解释为相同范围。

## 为什么无法直接启用

CPython 从 3.13 提供独立的 free-threaded 构建。当前 3.12 解释器不能通过设置环境变量变成无 GIL 解释器。选择 3.14t 还需要修改当前项目的 Python 上限并重新解析依赖；3.13t 虽然处于项目版本区间内，仍必须解决对应 ABI 和各扩展的支持条件。

决定迁移前需要分别核对：

1. 解释器与依赖能够安装，原生扩展符合目标 Python ABI。
2. 实际加载业务所需模块后，`sys._is_gil_enabled()` 仍返回 `False`。
3. 应用在真实多线程使用方式下保持结果正确，并有值得承担迁移成本的性能收益。

不声明 free-threading 支持的扩展可能在导入时重新启用 GIL。强制设置 `PYTHON_GIL=0` 会压过这一保护行为，但不会修复库里的并发问题。纯 Python 包没有这类原生 ABI 障碍，同样需要核查其共享状态与使用方式。[Python 官方说明](https://docs.python.org/3.14/howto/free-threading-python.html)

## 对 DARPA 有直接影响的依赖

| 依赖及当前版本 | 证据与判断 | 在 DARPA 中的影响 |
| --- | --- | --- |
| orjson 3.12.0 | 官方仍表述为未来可能支持 PEP 703；当前版本没有 Linux x86_64 的 cp313t/cp314t wheel | 锁文件中由 langgraph-checkpoint-postgres 3.1.2、langgraph-sdk 0.4.4、langsmith 0.12.5 引入。LangGraph SDK 有直接 import；应用接口继续使用标准 JSON 不会移除该依赖 |
| lxml 6.1.3 | 有 cp314t wheel；实测导入 lxml.etree 后 GIL 从 False 变为 True | Office 文档处理依赖使用 lxml；有安装包仍不能保持无 GIL |
| PyMuPDF 1.28.2 | 有 cp314t wheel；实测导入 pymupdf._extra 时重新开启 GIL。官方明确不支持多线程，包括 free-threaded Python | 资料解析、PDF 附件与部分业务模块使用；不能依据 wheel 标签判定可用多线程并行处理 |
| pymupdf-layout 1.28.2 | 当前发布物使用 cp310-abi3，没有 cp313t/cp314t wheel | 这是正式依赖，整个环境迁移还需要解决它的安装和运行条件 |
| greenlet 3.5.6 | 有 cp314t wheel；官方把 free-threading 标为实验性，并列出 fork、回收及退出阶段问题 | SQLAlchemy AsyncSession 通过 greenlet_spawn 执行异步桥接，属于常规数据库调用路径 |
| asyncpg 0.31.0 | 有 cp314t wheel；发行说明将 free-threading 支持标为实验性 | 主数据库连接使用 postgresql+asyncpg，需独立验证真实查询、并发、取消与连接回收 |
| SQLAlchemy 2.0.54 | 有 cp314t wheel；该版本修复 Cython 扩展未声明 free-threading、导入时重新启用 GIL 的问题 | SQLAlchemy 本身已有支持工作，但整个数据库路径仍同时受 greenlet、asyncpg 的条件约束 |
| psycopg-binary 3.3.5 | 当前版本发布物为普通 CPython ABI，没有 cp313t/cp314t wheel | 项目明确依赖 psycopg[binary]；普通 psycopg 的纯 Python 实现与当前 binary 安装要求是不同安装方式 |
| grpcio 1.78.0、google-re2 1.1.20251105、zstandard 0.25.0 | 当前版本缺少 cp313t/cp314t wheel | 需要分别处理源码构建、升级和运行时声明；本轮不把“没有 wheel”等同于“源码一定无法支持” |
| PyCryptodome/PyCryptodomex 3.23.0 | 有 cp313t wheel，没有 cp314t wheel | 对 3.14t 存在当前发布物缺口；不能据此把整个库归为完全不支持无 GIL |
| protobuf 6.33.6 | 没有 cp314t 原生 wheel，但提供纯 Python wheel | 有不同实现可供安装；不能将它和完全没有可选安装包的依赖混为一类 |

官方依据：[orjson 3.12.0](https://pypi.org/project/orjson/3.12.0/)、[PyMuPDF FAQ](https://pymupdf.readthedocs.io/en/latest/faq/index.html)、[greenlet 已知限制](https://greenlet.readthedocs.io/en/latest/caveats.html#free-threading-is-experimental)、[asyncpg 0.31.0](https://github.com/MagicStack/asyncpg/releases/tag/v0.31.0)、[SQLAlchemy 2.0.54](https://docs.sqlalchemy.org/en/20/changelog/changelog_20.html#change-2.0.54)。安装包证据直接查询 PyPI 对应版本的 JSON，地址形式为 `https://pypi.org/pypi/<包名>/<版本>/json`。

LangSmith 的 `_internal/_orjson.py` 有面向 ImportError 的 JSON 替代实现；这不能消除锁文件中的 orjson 安装要求，也不能代表 LangGraph SDK 的直接导入路径可用。当前没有修改这些依赖。

## 隔离实测

在开发机后端忽略目录 `.test-impact/free-threading-fMLcTe/` 中安装 CPython 3.14.0 free-threading build，并创建独立虚拟环境。选择这一解释器用于验证扩展导入行为，不表示建议将业务环境固定到该补丁版本。解释器报告 `Py_GIL_DISABLED=1`，初始 `sys._is_gil_enabled()` 为 `False`。

每个模块都在独立新进程中导入，清除进程环境里的 `PYTHON_GIL` 和 `PYTHONPATH`，不使用 `-X gil=0`。安装时固定下表中的目标包版本，其他最小辅助依赖由本次解析取得；这不是完整 DARPA 锁文件的复现。十个进程均正常退出，结果如下：

| 导入对象 | 目标包版本 | 导入前 GIL | 导入后 GIL | 结果 |
| --- | --- | --- | --- | --- |
| fastapi | 0.135.4 | False | False | 保持关闭 |
| pydantic_core._pydantic_core | 2.46.5 | False | False | 保持关闭；Pydantic 为 2.13.5 |
| httptools.parser.parser | 0.9.0 | False | False | 保持关闭 |
| sqlalchemy.cyextension.collections | 2.0.54 | False | False | 保持关闭 |
| greenlet | 3.5.6 | False | False | 保持关闭；官方实验性限制仍适用 |
| asyncpg | 0.31.0 | False | False | 保持关闭；未连接数据库 |
| lxml.etree | 6.1.3 | False | True | RuntimeWarning：扩展未声明可安全关闭 GIL |
| pymupdf | 1.28.2 | False | True | pymupdf._extra 触发相同 RuntimeWarning |
| ormsgpack | 1.12.2 | False | False | 保持关闭 |
| yaml._yaml | 6.0.3 | False | False | 保持关闭 |

检查方式可在上述隔离环境复现：

```python
import importlib
import sys

print(sys._is_gil_enabled())
importlib.import_module("lxml.etree")
print(sys._is_gil_enabled())
```

另用相同解释器、PyPI 官方索引与 `uv pip install --dry-run --no-deps --only-binary :all:`，分别检查 orjson 3.12.0、psycopg-binary 3.3.5、pymupdf-layout 1.28.2、grpcio 1.78.0、google-re2 1.1.20251105。五项均因没有可用 wheel 或 free-threading ABI 不匹配而无法解析。psycopg-binary 只列出普通 cp310–cp314；pymupdf-layout 为 abi3。该结果证明当前二进制安装方式不可用，未尝试或否定全部源码构建方式。

本轮未加载业务应用、连接数据库或调用模型，也未修改项目代码、依赖声明、正式虚拟环境和运行服务。导入保持关闭只证明这一条行为，不证明库的所有 API 或业务共享对象都具备线程安全。

## 关闭 GIL 对当前执行方式的影响

Agent 的 `RunCoordinator._spawn` 使用 `asyncio.create_task`。同一个事件循环中的协程继续在其线程内执行，关闭 GIL 不会自动把每个 Agent 分配到不同 CPU 核心。LLM、Redis 与数据库的等待时间也不会因为关闭 GIL 自动减少。

后端启动入口使用 Gunicorn 和 `uvicorn.workers.UvicornWorker`，配置默认 4 个 API worker，已有多进程使用多个 CPU 核心的能力。`asyncio.to_thread` 已用于部分文件、沙箱与工具操作；这些路径是否存在足够多的 Python CPU 工作，需要单独测量。

数据分析工具运行的沙箱是另一个运行环境。仓库 Dockerfile 默认基镜像为 `python:3.11-slim`，并固定 NumPy 1.26.4、pandas 2.1.4 等版本。这里记录的是构建定义，未逐容器确认实际镜像。更换后端解释器不会改变沙箱里的 Python，后端 52 个原生包的核查也不覆盖沙箱全部依赖。

此前的 [SSE 性能实验](/episodic/2026/10/20/investigations/darpa/2026-10-20-agent-sse-performance/%E8%B0%83%E7%A0%94%E6%8A%A5%E5%91%8A.md) 已证明复用 TypeAdapter 能减少现有事件处理的重复工作；没有进行 GIL 开关对照。不能将其吞吐提升归因于无 GIL，也没有当前整个 Agent 链路的无 GIL 收益数据。

## 已安装原生包的发布物核查

下表逐一查询 52 个已安装包的相同版本。筛选范围为 Linux manylinux、x86_64、ABI 分别为 cp313t/cp314t 的 wheel；“纯 Python”列检查是否存在 none-any wheel。**有 wheel 仅证明存在相应发布物，不证明线程安全、完整依赖可解或 DARPA 回归通过。**

共 9 个版本发布了所筛选的 cp313t wheel，42 个发布了 cp314t wheel。其他发布物、源码构建和纯 Python 实现需要另行解释。当前 `uv.lock` 按项目 Python 版本约束筛选过文件，不能仅搜索锁文件是否含 cp314t 来判断上游是否提供支持。

| 包 | 当前版本 | cp313t | cp314t | 纯 Python |
| --- | --- | --- | --- | --- |
| MarkupSafe | 3.0.3 | 有 | 有 | 无 |
| PyYAML | 6.0.3 | 无 | 有 | 无 |
| SQLAlchemy | 2.0.54 | 无 | 有 | 有 |
| aiohttp | 3.14.3 | 无 | 有 | 无 |
| asyncpg | 0.31.0 | 无 | 有 | 无 |
| bcrypt | 5.0.0 | 有 | 有 | 无 |
| cffi | 2.1.1 | 无 | 有 | 无 |
| charset-normalizer | 3.5.1 | 无 | 有 | 有 |
| contourpy | 1.4.0 | 无 | 有 | 无 |
| coverage | 7.16.1 | 无 | 有 | 有 |
| crcmod-plus | 2.3.1 | 有 | 有 | 无 |
| cryptography | 50.0.1 | 无 | 有 | 无 |
| fonttools | 4.65.0 | 无 | 有 | 有 |
| frozenlist | 1.8.0 | 有 | 有 | 有 |
| google-re2 | 1.1.20251105 | 无 | 无 | 无 |
| greenlet | 3.5.6 | 无 | 有 | 无 |
| grpcio | 1.78.0 | 无 | 无 | 无 |
| httptools | 0.9.0 | 无 | 有 | 无 |
| jiter | 0.17.0 | 无 | 有 | 无 |
| kiwisolver | 1.5.1 | 无 | 有 | 无 |
| lxml | 6.1.3 | 无 | 有 | 无 |
| matplotlib | 3.11.2 | 无 | 有 | 无 |
| multidict | 6.8.0 | 无 | 有 | 有 |
| numexpr | 2.14.2 | 无 | 有 | 无 |
| numpy | 2.5.3 | 无 | 有 | 无 |
| onnxruntime | 1.30.0 | 有 | 有 | 无 |
| orjson | 3.12.0 | 无 | 无 | 无 |
| ormsgpack | 1.12.2 | 无 | 有 | 无 |
| pandas | 3.0.5 | 无 | 有 | 无 |
| pikepdf | 10.13.0.post1 | 无 | 有 | 无 |
| pillow | 12.3.0 | 无 | 有 | 无 |
| propcache | 0.5.2 | 有 | 有 | 有 |
| protobuf | 6.33.6 | 无 | 无 | 有 |
| psutil | 7.2.2 | 有 | 有 | 无 |
| psycopg-binary | 3.3.5 | 无 | 无 | 无 |
| pycryptodome | 3.23.0 | 有 | 无 | 无 |
| pycryptodomex | 3.23.0 | 有 | 无 | 无 |
| pydantic_core | 2.46.5 | 无 | 有 | 无 |
| pymupdf | 1.28.2 | 无 | 有 | 无 |
| pymupdf-layout | 1.28.2 | 无 | 无 | 无 |
| regex | 2026.9.10 | 无 | 有 | 无 |
| scikit-learn | 1.9.1 | 无 | 有 | 无 |
| scipy | 1.18.1 | 无 | 有 | 无 |
| statsmodels | 0.15.0 | 无 | 有 | 无 |
| tiktoken | 0.14.0 | 无 | 有 | 无 |
| tornado | 6.5.10 | 无 | 无 | 无 |
| uuid_utils | 0.17.1 | 无 | 有 | 无 |
| websockets | 16.1.1 | 无 | 有 | 有 |
| wrapt | 2.4.1 | 无 | 有 | 有 |
| xxhash | 4.0.1 | 无 | 有 | 无 |
| yarl | 1.24.5 | 无 | 有 | 有 |
| zstandard | 0.25.0 | 无 | 无 | 无 |

## 决策边界

本轮判断是保持当前业务解释器，不能声称全部依赖已经支持无 GIL。若后续重新评估，足以改变判断的证据包括：项目完整依赖在目标解释器下可安装，业务模块加载后持续关闭 GIL，数据库、PDF/Office 解析、checkpoint 与线程调用路径通过真实回归，并在代表性负载中获得端到端收益。

本报告记录安装包、官方支持信息和十个模块的导入结果。逐包并发正确性、全部可选依赖、完整应用启动与业务性能需要分别验证。没有把安装成功或单次导入成功当成整体迁移验收。
