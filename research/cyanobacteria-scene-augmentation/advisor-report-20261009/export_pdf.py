"""Export this report using the reusable Markdown-to-PDF skill.

Run with python3. Original fonts are loaded from the skill's assets/fonts.
"""

from pathlib import Path
import subprocess
import sys


HERE = Path(__file__).resolve().parent
EXPORTER = HERE.parents[2] / ".agents/skills/markdown-to-pdf/scripts/export_pdf.py"


if __name__ == "__main__":
    subprocess.run([sys.executable, str(EXPORTER), str(HERE / "report.md"),
                    "--output", str(HERE / "export/蓝藻项目进度汇报-20261009.pdf"),
                    *sys.argv[1:]], check=True)
