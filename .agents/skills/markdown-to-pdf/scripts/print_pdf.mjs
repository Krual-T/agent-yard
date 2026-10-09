const [runtime, chrome, source, output] = process.argv.slice(2);
const { chromium } = await import(runtime);
const browser = await chromium.launch({ executablePath: chrome, headless: true,
  args: ['--no-sandbox', '--disable-dev-shm-usage', '--allow-file-access-from-files'] });
try {
  const page = await browser.newPage();
  await page.goto(source, { waitUntil: 'load' });
  await page.emulateMedia({ media: 'print' });
  await page.evaluate(async () => {
    await document.fonts.ready;
    for (const face of document.fonts) {
      if (face.status === 'error') throw new Error(`Font failed to load: ${face.family}`);
    }
    await Promise.all([...document.images].map(img => img.decode()));
    // Tables taller than the available page height must be allowed to split.
    for (const table of document.querySelectorAll('table')) {
      if (table.getBoundingClientRect().height > (297 - 16 - 18) * 96 / 25.4) {
        table.classList.add('long-table');
      }
    }
  });
  await page.pdf({ path: output, format: 'A4', printBackground: true, preferCSSPageSize: true,
    margin: { top: '16mm', right: '15mm', bottom: '18mm', left: '15mm' },
    displayHeaderFooter: true, headerTemplate: '<span></span>',
    footerTemplate: '<div style="font-family:Times New Roman;font-size:10px;color:#555;width:100%;text-align:center"><span class="pageNumber"></span> / <span class="totalPages"></span></div>' });
} finally {
  await browser.close();
}
