// Recompose the saved scientific panels for the qualitative advisor report.
// Source pixels, masks, metrics, and the full diagnostic selection stay unchanged.
import { readFile } from 'node:fs/promises';
import { resolve, join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { homedir } from 'node:os';

const assets = resolve(process.argv[2]);
const runtime = join(homedir(), '.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright/index.mjs');
const { chromium } = await import(pathToFileURL(runtime));
const manifest = JSON.parse(await readFile(join(assets, 'manifest.json'), 'utf8'));
const samples = manifest.samples.filter(sample => sample.sample !== 7);
const font = await readFile(join(homedir(), '.codex/skills/markdown-to-pdf/assets/fonts/SimHei.ttf'));
const escape = text => text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
const titles = ['① 原图：评测中心区域', '② V2 标注轮廓', '③ MAE 预测轮廓', '④ 旧 V2 模型预测轮廓', '⑤ MAE 与标注的差异'];
const positions = [[75, 105], [770, 105], [1465, 105], [423, 780], [1118, 780]];
const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', headless: true,
  args: ['--no-sandbox', '--disable-dev-shm-usage'] });
try {
  const page = await browser.newPage({ viewport: { width: 2100, height: 1484 }, deviceScaleFactor: 1 });
  for (const [index, sample] of samples.entries()) {
    const id = String(sample.sample).padStart(2, '0');
    const panels = await Promise.all(positions.map(async ([x, y], panel) => {
      const bytes = await readFile(join(assets, `${id}-panel-${panel + 1}.png`));
      return `<text x="${x + 280}" y="${y - 16}" text-anchor="middle" font-size="26">${titles[panel]}</text>
        <image x="${x}" y="${y}" width="560" height="560" href="data:image/png;base64,${bytes.toString('base64')}"/>`;
    }));
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="2100" height="1484" viewBox="0 0 2100 1484">
      <style>@font-face { font-family: ReportHei; src: url(data:font/ttf;base64,${font.toString('base64')}); } text { font-family: ReportHei, sans-serif; fill: #111; }</style>
      <rect width="2100" height="1484" fill="white"/>
      <text x="1050" y="42" text-anchor="middle" font-size="34">样本 ${index + 1} · ${escape(sample.image)}</text>
      ${panels.join('\n')}
      <rect x="350" y="1380" width="42" height="20" fill="#00beff"/>
      <text x="410" y="1399" font-size="25">青：共同前景及轮廓</text>
      <rect x="835" y="1380" width="42" height="20" fill="#ff9100"/>
      <text x="895" y="1399" font-size="25">橙：标注有、MAE 无</text>
      <rect x="1335" y="1380" width="42" height="20" fill="#ef269e"/>
      <text x="1395" y="1399" font-size="25">紫红：MAE 有、标注无</text>
      <text x="1050" y="1449" text-anchor="middle" font-size="22" style="fill:#555">颜色仅表示标注与预测的对应关系；旧模型曾在 V2 上训练。</text>
    </svg>`;
    await page.setContent(`<body style="margin:0"><img width="2100" height="1484" src="data:image/svg+xml;base64,${Buffer.from(svg).toString('base64')}"></body>`);
    await page.locator('img').evaluate(img => img.decode());
    await page.screenshot({ path: join(assets, `${id}-teacher-comparison.png`) });
    console.log(`样本 ${index + 1}: ${sample.image}`);
  }
} finally {
  await browser.close();
}
