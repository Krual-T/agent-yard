import { extractSelectionDraft } from './pdf-interactions.ts';
import { parseAsync, renderDocument } from 'docx-preview';

const options = { renderAltChunks: false, useBase64URL: true };

// Only the structure used for splitting is needed here. Formatting, relationships,
// image resolution and page geometry stay with docx-preview.
interface Block {
  type: string;
  pageBreakBefore?: boolean;
  sectionProps?: unknown;
  styleName?: string;
  children?: Block[];
  break?: string;
}
interface WordFile {
  documentPart: { body: { children: Block[]; props?: { titlePage?: boolean } } };
  stylesPart?: { styles: { id: string; paragraphProps?: { pageBreakBefore?: boolean } }[] };
  settingsPart?: { settings?: { evenAndOddHeaders?: boolean } };
  endnotesPart?: { notes: { id: string }[] };
}

function splitPages(file: WordFile) {
  const pages: Block[][] = [[]];
  const forced = new Set(file.stylesPart?.styles.filter(style => style.paragraphProps?.pageBreakBefore).map(style => style.id));
  for (const block of file.documentPart.body.children) {
    // Keep cross-section headers and mid-paragraph breaks under the original renderer.
    if (block.sectionProps || (block.styleName && forced.has(block.styleName))) return;
    if (block.pageBreakBefore) pages.push([]);
    const runs = block.type === 'paragraph' ? block.children : undefined;
    const i = runs?.findIndex(run => run.children?.some(child => child.type === 'break' && child.break === 'page')) ?? -1;
    if (runs && i >= 0) {
      const children = runs[i]!.children!;
      if (i !== runs.length - 1 || children.at(-1)?.break !== 'page') return;
      pages.at(-1)!.push({ ...block, pageBreakBefore: false, children: [
        ...runs.slice(0, i), { ...runs[i]!, children: children.slice(0, -1) },
      ] });
      pages.push([]);
    } else pages.at(-1)!.push(block.pageBreakBefore ? { ...block, pageBreakBefore: false } : block);
  }
  return pages;
}

export async function wordPages(bytes: Uint8Array, view: HTMLElement, page: number) {
  const file: WordFile = await parseAsync(bytes, options);
  const body = file.documentPart.body;
  const pages = body.children.length > 120 ? undefined : splitPages(file);
  // Long documents without manual page breaks are continuous in docx-preview.
  // Window the blocks within one article without inserting extra paper margins.
  const continuous = body.children.length > 120;
  const groups = continuous ? Array.from({ length: Math.ceil(body.children.length / 40) },
    (_, i) => body.children.slice(i * 40, i * 40 + 40)) : pages;
  const paged = groups && (continuous || groups.length > 3 && !body.props?.titlePage &&
    !file.settingsPart?.settings?.evenAndOddHeaders && !file.endnotesPart?.notes.some(note => Number(note.id) > 0));
  // Render an empty sheet to obtain the library's own sizing, margins and styles.
  const render = (children: Block[]) => {
    const part = Object.create(file.documentPart);
    part.body = { ...body, children };
    const slice = Object.create(file);
    slice.documentPart = part;
    return renderDocument(slice, options);
  };
  view.replaceChildren(...await (paged ? render([]) : renderDocument(file, options)));
  const wrapper = view.querySelector<HTMLElement>('.docx-wrapper')!;
  const template = wrapper.querySelector<HTMLElement>('section.docx')!;
  const index = Math.max(0, Math.min((groups?.length ?? 1) - 1, page - 1));
  if (paged) {
    const article = template.querySelector('article')!;
    if (!continuous) template.replaceChildren();
    const slots = groups.map((group, i) => {
      if (continuous) {
        const slot = document.createElement('div');
        slot.style.height = group.length * 24 + 'px';
        slot.dataset.page = String(i + 1);
        article.append(slot);
        return slot;
      }
      const slot = i ? template.cloneNode(false) as HTMLElement : template;
      slot.dataset.page = String(i + 1);
      if (i) wrapper.append(slot);
      return slot;
    });
    const pending = new Set<HTMLElement>();
    const wanted = new Set<HTMLElement>();
    const mount = async (slot: HTMLElement) => {
      if (pending.has(slot) || slot.childElementCount) return;
      pending.add(slot);
      try {
        const nodes = await render(groups[Number(slot.dataset.page) - 1]!);
        if (!wanted.has(slot)) return;
        const container = nodes.find(node => node instanceof HTMLElement && node.classList.contains('docx-wrapper')) as HTMLElement;
        // A slice may itself contain several sections. Keep every article.
        const parts = continuous ? Array.from(container.querySelectorAll('section.docx > article')) : [container.firstElementChild!];
        slot.replaceChildren(...parts.flatMap(part => Array.from(part.childNodes)));
        slot.style.height = '';
      } finally { pending.delete(slot); }
    };
    const target = slots[index]!;
    wanted.add(target);
    await mount(target);
    const observer = new IntersectionObserver(entries => {
      for (const entry of entries) {
        const slot = entry.target as HTMLElement;
        if (entry.isIntersecting) {
          wanted.add(slot);
          void mount(slot).catch(() => parent.postMessage('preview-error', '*'));
        } else {
          wanted.delete(slot);
          if (slot.childElementCount && slot.offsetHeight > 0) {
            slot.style.height = slot.offsetHeight + 'px';
            slot.replaceChildren();
          }
        }
      }
    }, { root: view, rootMargin: '100% 0px' });
    for (const slot of slots) observer.observe(slot);
  }

  const sections = Array.from(wrapper.querySelectorAll<HTMLElement>('section.docx'));
  const boxes = sections.map((section, i) => {
    if (!continuous) section.dataset.page = String(i + 1);
    const box = document.createElement('div');
    box.style.overflow = 'clip';
    box.style.boxShadow = '0 4px 16px #0000000d';
    section.replaceWith(box);
    box.append(section);
    return box;
  });
  let zoom = 'fit';
  const fit = () => {
    const style = getComputedStyle(wrapper);
    const available = view.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight);
    if (available <= 0) return;
    const sizes = sections.map(section => [section.offsetWidth, section.offsetHeight] as const);
    sections.forEach((section, i) => {
      const [width, height] = sizes[i]!;
      const scale = zoom === 'fit' ? Math.min(1, available / Math.max(1, width)) : Number(zoom);
      section.style.transform = scale === 1 ? 'none' : `scale(${scale})`;
      boxes[i]!.style.width = `${width * scale}px`;
      boxes[i]!.style.height = `${height * scale}px`;
    });
  };
  const reportSelection = () => {
    const selection = window.getSelection();
    if (!selection || !selection.rangeCount || selection.isCollapsed) return;
    const node = selection.getRangeAt(0).startContainer;
    const slot = (node instanceof Element ? node : node.parentElement)?.closest<HTMLElement>('[data-page]');
    if (!slot || !view.contains(slot)) return;
    const draft = extractSelectionDraft(selection.toString(), Number(slot.dataset.page));
    if (draft) parent.postMessage({ type: 'word-selection', ...draft }, '*');
  };
  document.addEventListener('mouseup', reportSelection);
  document.addEventListener('keyup', reportSelection);
  window.addEventListener('message', event => {
    if (event.source !== parent || !event.data?.zoom) return;
    zoom = event.data.zoom;
    fit();
  });
  fit();
  if (page > 1) wrapper.querySelector(`[data-page="${paged ? index + 1 : page}"]`)?.scrollIntoView();
  const resize = new ResizeObserver(fit);
  resize.observe(view);
  sections.forEach(section => resize.observe(section));
}
