"""Export this report using the reusable Markdown-to-PDF skill.

Run with python3. Original fonts are loaded from the skill's assets/fonts.
"""

from pathlib import Path
import subprocess
import sys


HERE = Path(__file__).resolve().parent
EXPORTER = HERE.parents[2] / ".agents/skills/writing-pack/markdown-to-pdf/scripts/export_pdf.py"
REPORT = HERE.parents[2] / "wiki/research/cyanobacteria/segmentation/v1-scene-routing/advisor-report-20261009/report.md"


if __name__ == "__main__":
    subprocess.run([sys.executable, str(EXPORTER), str(REPORT),
                    "--output", str(HERE / "export/蓝藻项目进度汇报-20261009.pdf"),
                    *sys.argv[1:]], check=True)
