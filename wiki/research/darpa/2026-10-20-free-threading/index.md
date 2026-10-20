# 2026-10-20-free-threading

## 文档

* [DARPA 无 GIL Python 兼容性评估](调研报告.md) - 实测 lxml 与 PyMuPDF 导入会重新开启 GIL，五项依赖缺少 3.14t 兼容 wheel；当前不具备整体迁移条件
