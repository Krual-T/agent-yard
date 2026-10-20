import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import { pathToFileURL } from 'node:url';
import vm from 'node:vm';

// This patch targets the already installed native-titlebar patch, not other releases.
export const supportedVersion = '26.1013.40934';
const mainPath = '.vite/build/main-CLu1A25j.js';
const preloadPath = '.vite/build/preload.js';

export function createWindow(electron, appearance, options, platform) {
  const enabled = platform === 'linux' && ['primary', 'detached'].includes(appearance);
  if (enabled) {
    options.webPreferences.additionalArguments = [
      ...(options.webPreferences.additionalArguments ?? []),
      '--lifekernel-unified-titlebar',
    ];
  }
  const win = new electron.BrowserWindow(options);
  if (enabled) {
    win.webContents.on('ipc-message', (event, channel, action) => {
      if (channel !== 'lifekernel-window-control' ||
          event.senderFrame !== win.webContents.mainFrame) return;
      if (action === 'close') win.close();
      if (action === 'minimize') win.minimize();
      if (action === 'maximize') {
        if (win.isFullScreen()) win.setFullScreen(false);
        else if (win.isMaximized()) win.unmaximize();
        else win.maximize();
      }
    });
  }
  return win;
}

export function installPreload(electron, platform, argv, document) {
  if (platform !== 'linux' || !argv.includes('--lifekernel-unified-titlebar')) return;
  const install = () => {
    if (document.getElementById('lifekernel-window-controls')) return;
    const style = document.createElement('style');
    style.textContent = `
      #lifekernel-window-controls {
        position:fixed; inset-block-start:0; inset-inline-start:8px;
        height:var(--height-toolbar-sm,36px); z-index:2147483647;
        display:flex; align-items:center; gap:2px; -webkit-app-region:no-drag;
      }
      #lifekernel-window-controls button {
        all:unset; display:grid; place-items:center; width:20px; height:100%;
        cursor:default; -webkit-app-region:no-drag;
      }
      #lifekernel-window-controls button:focus-visible {
        outline:2px solid #1683ff; outline-offset:1px; border-radius:4px;
      }
      #lifekernel-window-controls span {
        display:grid; place-items:center; box-sizing:border-box;
        width:14px; height:14px; border:1px solid #0002; border-radius:50%;
        font:600 12px/1 sans-serif; color:transparent;
      }
      #lifekernel-window-controls:hover span,
      #lifekernel-window-controls button:focus-visible span { color:#0009; }
      #lifekernel-window-controls button:active span { filter:brightness(.85); }
      #lifekernel-window-controls button[data-window-action="maximize"] span::after {
        content:""; width:8px; height:8px; background:currentColor;
        mask:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 10 10'%3E%3Cpath d='M1 1H6L1 6ZM9 9H4L9 4Z'/%3E%3C/svg%3E") center/contain no-repeat;
      }
      [class*="_ApplicationMenuTopBar_"], [class*="_TitleBar_"] {
        padding-inline-start:84px !important;
      }
      #lifekernel-window-drag {
        position:fixed; inset:0 0 auto; height:var(--height-toolbar-sm,36px);
        z-index:2147483646; -webkit-app-region:drag;
      }
      body:has([class*="_ApplicationMenuTopBar_"],[class*="_TitleBar_"])
        #lifekernel-window-drag { display:none; }
    `;
    const controls = document.createElement('div');
    controls.id = 'lifekernel-window-controls';
    controls.setAttribute('role', 'group');
    controls.setAttribute('aria-label', '窗口控制');
    for (const [action, label, color, symbol] of [
      ['close', '关闭窗口', '#ff5f57', '×'],
      ['minimize', '最小化窗口', '#febc2e', '−'],
      ['maximize', '最大化或还原窗口', '#28c840', ''],
    ]) {
      const button = document.createElement('button');
      button.type = 'button';
      button.title = label;
      button.setAttribute('aria-label', label);
      button.setAttribute('data-window-action', action);
      const dot = document.createElement('span');
      dot.setAttribute('aria-hidden', 'true');
      dot.style.backgroundColor = color;
      dot.textContent = symbol;
      button.append(dot);
      button.addEventListener('click', () =>
        electron.ipcRenderer.send('lifekernel-window-control', action));
      controls.append(button);
    }
    const drag = document.createElement('div');
    drag.id = 'lifekernel-window-drag';
    drag.setAttribute('aria-hidden', 'true');
    document.head.append(style);
    document.body.append(drag, controls);
  };
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', install, { once: true });
  } else install();
}

function replaceOnce(text, from, to) {
  assert.equal(text.split(from).length, 2, `Expected one patch location: ${from}`);
  return text.replace(from, to);
}

export function patchSources(sources) {
  let main = sources.get(mainPath);
  main = replaceOnce(main,
    ':{titleBarStyle:`default`};case`detached`:return n===`linux`?{titleBarStyle:`default`}',
    ':{titleBarStyle:`hidden`,titleBarOverlay:!1};case`detached`:return n===`linux`?{titleBarStyle:`hidden`,titleBarOverlay:!1}');
  main = replaceOnce(main, 'z=new D.BrowserWindow(R);',
    `z=(${createWindow.toString()})(D,d,R,process.platform);`);
  const preload = sources.get(preloadPath) +
    `\n;(${installPreload.toString()})(require("electron"),process.platform,process.argv,document);\n`;
  new vm.Script(main);
  new vm.Script(preload);
  return new Map([[mainPath, main], [preloadPath, preload]]);
}

export function openArchive(file) {
  const fd = fs.openSync(file, 'r');
  const prefix = Buffer.alloc(16);
  fs.readSync(fd, prefix, 0, prefix.length, 0);
  const json = Buffer.alloc(prefix.readUInt32LE(12));
  fs.readSync(fd, json, 0, json.length, 16);
  const header = JSON.parse(json.toString());
  const dataOffset = 8 + prefix.readUInt32LE(4);
  const entries = [];
  function visit(tree, base = '') {
    for (const [name, entry] of Object.entries(tree.files)) {
      const path = base + name;
      if (entry.files) visit(entry, path + '/');
      else if (entry.offset !== undefined) {
        entries.push({ path, entry, originalOffset: Number(entry.offset) });
      }
    }
  }
  visit(header);
  entries.sort((a, b) => a.originalOffset - b.originalOffset);
  return {
    fd, header, dataOffset, entries,
    read(path) {
      const item = entries.find(item => item.path === path);
      assert(item, `Missing packed entry: ${path}`);
      const result = Buffer.alloc(item.entry.size);
      assert.equal(fs.readSync(fd, result, 0, result.length,
        dataOffset + item.originalOffset), result.length);
      return result;
    },
  };
}

export function stageArchive(source, destination) {
  const archive = openArchive(source);
  let output;
  try {
    const pkg = JSON.parse(archive.read('package.json'));
    assert.equal(pkg.version, supportedVersion, 'Refusing to patch another version');
    const replacements = patchSources(new Map(
      [mainPath, preloadPath].map(path => [path, archive.read(path).toString()]),
    ));
    let offset = 0;
    for (const item of archive.entries) {
      const replacement = replacements.get(item.path);
      if (replacement !== undefined) {
        item.bytes = Buffer.from(replacement);
        item.entry.size = item.bytes.length;
        // Maintain the archive's existing integrity metadata.
        if (item.entry.integrity) {
          const size = item.entry.integrity.blockSize;
          const blocks = [];
          for (let start = 0; start < item.bytes.length; start += size) {
            blocks.push(createHash('sha256').update(item.bytes.subarray(start, start + size)).digest('hex'));
          }
          item.entry.integrity = {
            algorithm: 'SHA256',
            hash: createHash('sha256').update(item.bytes).digest('hex'),
            blockSize: size,
            blocks,
          };
        }
      }
      item.entry.offset = String(offset);
      offset += item.entry.size;
    }
    const json = Buffer.from(JSON.stringify(archive.header));
    const payloadSize = (json.length + 4 + 3) & ~3;
    const header = Buffer.alloc(8 + 4 + payloadSize);
    header.writeUInt32LE(4, 0);
    header.writeUInt32LE(4 + payloadSize, 4);
    header.writeUInt32LE(payloadSize, 8);
    header.writeUInt32LE(json.length, 12);
    json.copy(header, 16);
    output = fs.openSync(destination, 'wx', 0o644);
    fs.writeSync(output, header);
    const buffer = Buffer.alloc(1024 * 1024);
    for (const item of archive.entries) {
      if (item.bytes) fs.writeSync(output, item.bytes);
      else {
        for (let copied = 0; copied < item.entry.size;) {
          const length = Math.min(buffer.length, item.entry.size - copied);
          assert.equal(fs.readSync(archive.fd, buffer, 0, length,
            archive.dataOffset + item.originalOffset + copied), length);
          fs.writeSync(output, buffer, 0, length);
          copied += length;
        }
      }
    }
    fs.fsyncSync(output);
    return { version: pkg.version, changed: [...replacements.keys()], destination };
  } finally {
    if (output !== undefined) fs.closeSync(output);
    fs.closeSync(archive.fd);
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [source, destination] = process.argv.slice(2);
  assert(source && destination, 'Usage: node codex-unified-titlebar.mjs SOURCE.asar NEW.asar');
  console.log(JSON.stringify(stageArchive(source, destination)));
}
