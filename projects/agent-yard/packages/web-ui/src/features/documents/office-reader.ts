// Runs only inside an opaque-origin sandbox. No access to the workspace DOM or storage.
import { renderAsync } from 'docx-preview';
import { read, utils } from '@e965/xlsx';
import { PptxViewer, RECOMMENDED_ZIP_LIMITS } from '@aiden0z/pptx-renderer';
import Papa from 'papaparse';

const view = document.querySelector('main')!;
const controls = document.querySelector('nav')!;
function button(label: string, action: () => void) {
  const element = document.createElement('button');
  element.textContent = label;
  element.onclick = action;
  controls.append(element);
}

function table(rows: unknown[][]) {
  const grid = document.createElement('table');
  let index = 0;
  view.replaceChildren(grid);
  function more() {
    const end = Math.min(rows.length, index + 200);
    for (; index < end; index++) {
      const row = grid.insertRow();
      for (const value of rows[index]!) row.insertCell().textContent = String(value ?? '');
    }
    if (index === rows.length) next.remove();
  }
  const next = document.createElement('button');
  next.textContent = 'Show more rows';
  next.onclick = more;
  view.append(next);
  more();
}

async function display(bytes: Uint8Array, extension: string, page: number, sheet?: string) {
  if (extension === 'docx') {
    await renderAsync(bytes, view, undefined, { renderAltChunks: false, useBase64URL: true });
    const wrapper = view.querySelector<HTMLElement>('.docx-wrapper')!;
    let zoom = 'fit';
    const fit = () => {
      const style = getComputedStyle(wrapper);
      const available = view.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight);
      if (available <= 0) return;
      for (const section of view.querySelectorAll<HTMLElement>('section.docx')) {
        section.style.zoom = String(zoom === 'fit' ? Math.min(1, Math.round(available / section.offsetWidth * 100) / 100) : Number(zoom));
      }
    };
    window.addEventListener('message', event => {
      if (event.source !== parent || !event.data?.zoom) return;
      zoom = event.data.zoom;
      fit();
    });
    fit();
    if (page > 1) view.querySelectorAll('section.docx')[page - 1]?.scrollIntoView();
    new ResizeObserver(fit).observe(view);
  } else if (extension === 'pptx') {
    const viewer = await PptxViewer.open(bytes.slice().buffer, view, { zipLimits: RECOMMENDED_ZIP_LIMITS });
    controls.textContent = viewer.slideCount + ' slides';
    for (let i = 0; i < viewer.slideCount; i++) button(String(i + 1), () => void viewer.goToSlide(i));
    if (page > 1 && page <= viewer.slideCount) await viewer.goToSlide(page - 1);
  } else if (extension === 'csv' || extension === 'tsv') {
    table(Papa.parse<string[]>(new TextDecoder().decode(bytes), { delimiter: extension === 'csv' ? ',' : '\t' }).data);
  } else {
    const workbook = read(bytes, { type: 'array', dense: true });
    const select = (name: string) => {
      const data = workbook.Sheets[name]!;
      if (data['!ref']) {
        const { s, e } = utils.decode_range(data['!ref']);
        if ((e.r - s.r + 1) * (e.c - s.c + 1) > 2000000) throw new Error('Sheet too large');
      }
      table(utils.sheet_to_json(data, { header: 1, raw: false, defval: '' }));
    };
    for (const name of workbook.SheetNames) button(name, () => select(name));
    select(sheet && workbook.SheetNames.includes(sheet) ? sheet : workbook.SheetNames[0]!);
  }
}

window.addEventListener('message', event => {
  if (event.source !== parent || !event.data?.bytes) return;
  const { bytes, extension, page, sheet, language } = event.data;
  if (extension === 'docx') document.documentElement.lang = language;
  void display(bytes, extension, page, sheet).catch(() => parent.postMessage('preview-error', '*'));
});
parent.postMessage('preview-ready', '*');
