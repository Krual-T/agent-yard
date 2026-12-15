---
type: Research Report
title: DARPA 无 GIL Python 兼容性评估
description: DARPA 后端 `develop@48bf2aa3` 的依赖组合无法直接迁到持续关闭 GIL 的 Python。隔离测试中两个文档扩展重新开启了 GIL，另有五项依赖未通过 3.14t 二进制安装预检。
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/concepts/engineering/python-free-threading.md
  title: DARPA 无 GIL Python 兼容性评估（重写前全文）
- resource: "conversation://codex/01a1597d-a48c-7533-9dbf-8552774c1b78"
  title: "2026-10-20 用户要求评估 DARPA 能否关闭 GIL、全部库是否支持"
- resource: "git://darpa_backend/48bf2aa3"
  title: "Fayu 开发机 develop 源码、pyproject.toml 与 uv.lock"
- resource: "https://docs.python.org/3.14/howto/free-threading-python.html"
  title: "DARPA 无 GIL Python 兼容性评估"
- resource: "https://pypi.org/project/orjson/3.12.0/"
  title: "DARPA 无 GIL Python 兼容性评估"
- resource: "https://pymupdf.readthedocs.io/en/latest/faq/index.html"
  title: "DARPA 无 GIL Python 兼容性评估"
- resource: "https://greenlet.readthedocs.io/en/latest/caveats.html"
  title: "DARPA 无 GIL Python 兼容性评估"
- resource: "https://github.com/MagicStack/asyncpg/releases/tag/v0.31.0"
  title: "DARPA 无 GIL Python 兼容性评估"
- resource: "https://docs.sqlalchemy.org/en/20/changelog/changelog_20.html"
  title: "DARPA 无 GIL Python 兼容性评估"
- resource: "https://greenlet.readthedocs.io/en/latest/caveats.html#free-threading-is-experimental"
  title: "greenlet 已知限制"
- resource: "https://docs.sqlalchemy.org/en/20/changelog/changelog_20.html#change-2.0.54"
  title: "DARPA 无 GIL Python 兼容性评估 · SQLAlchemy 2.0.54"
---

# DARPA 无 GIL Python 兼容性评估

DARPA 当时运行 CPython 3.12.12，项目要求 `>=3.12,<3.14`。无 GIL 需要从 3.13 起提供的独立 free-threaded 构建。选择 3.14t 还要放宽项目版本上限、重新解析依赖。默认环境的 201 个发行包中有 52 个含 `.so`，按相同版本检查 Linux manylinux x86_64 发布物，9 个提供 cp313t wheel，42 个提供 cp314t wheel。`uv.lock` 的 230 条记录还包含可选依赖和条件版本。

我用隔离的 CPython 3.14.0t，在十个独立进程中分别导入模块，未强制关闭 GIL。`lxml.etree` 6.1.3 和 PyMuPDF 1.28.2 的 `pymupdf._extra` 都让 `sys._is_gil_enabled()` 从 `False` 变为 `True`。两者都有对应 wheel，PyMuPDF 官方还明确不支持多线程。强设 `PYTHON_GIL=0` 会绕过扩展的保护行为，线程安全问题仍在。

另有 orjson 3.12.0、psycopg-binary 3.3.5、pymupdf-layout 1.28.2、grpcio 1.78.0、google-re2 1.1.20251105 无法按 3.14t 纯二进制方式安装，源码构建未试。LangGraph SDK 直接导入 orjson，应用接口改用标准 JSON 仍保留这项依赖。数据库路径上的 greenlet 3.5.6 和 asyncpg 0.31.0 导入后 GIL 保持关闭，官方支持仍属实验性。

我建议保留原业务解释器。`RunCoordinator._spawn` 用 `asyncio.create_task`，同一事件循环的协程不会自动分配到多个核心。API 已默认运行 4 个 Gunicorn worker，模型和数据库等待也不会自动缩短。数据分析沙箱另用 `python:3.11-slim` 构建。重新评估时要装齐完整依赖，检查应用加载后的 GIL 状态，实测数据库并发与取消、PDF/Office 解析、checkpoint 和线程调用，再比较端到端收益。那次实验只测了安装与导入，未启动业务或改变正式环境。

[对话《2026-10-20 用户要求评估 DARPA 能否关闭 GIL、全部库是否支持》](conversation://codex/01a1597d-a48c-7533-9dbf-8552774c1b78) · [仓库记录《Fayu 开发机 develop 源码、pyproject.toml 与 uv.lock》](git://darpa_backend/48bf2aa3)

延伸阅读　[DARPA Agent SSE 压测与 Python 性能优化可行性](/episodic/2026/10/20/investigations/darpa/2026-10-20-agent-sse-performance/%E8%B0%83%E7%A0%94%E6%8A%A5%E5%91%8A.md)

[《DARPA 无 GIL Python 兼容性评估》的完整记录和引用](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/concepts/engineering/python-free-threading.md)
