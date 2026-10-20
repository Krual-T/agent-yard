import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const [appRoot, output] = process.argv.slice(2);
assert(appRoot && output, 'Usage: node vscode-traffic-lights.mjs APP_RESOURCES OUTPUT_DIRECTORY');
const pkg = JSON.parse(fs.readFileSync(path.join(appRoot, 'package.json')));
assert.equal(pkg.version, '1.133.0', 'Recheck titlebar selectors for another VS Code version');
const productText = fs.readFileSync(path.join(appRoot, 'product.json'), 'utf8');
const product = JSON.parse(productText);
const cssPath = 'vs/workbench/workbench.desktop.main.css';
const original = fs.readFileSync(path.join(appRoot, 'out', cssPath));
// Maintain VS Code's existing integrity manifest for the modified stylesheet.
const digest = bytes => createHash('sha256').update(bytes).digest('base64').replace(/=+$/, '');
assert.equal(digest(original), product.checksums[cssPath], 'Installed CSS differs from its manifest');
assert(!original.includes('LifeKernel: VS Code'), 'Traffic-light CSS is already installed');
const addition = fs.readFileSync(path.join(path.dirname(fileURLToPath(import.meta.url)),
  'vscode-traffic-lights.css'));
const patched = Buffer.concat([original, Buffer.from('\n'), addition]);
const oldValue = JSON.stringify(product.checksums[cssPath]);
assert.equal(productText.split(oldValue).length, 2, 'Expected one stylesheet checksum');
const nextProduct = productText.replace(oldValue, JSON.stringify(digest(patched)));
fs.writeFileSync(path.join(output, 'workbench.css'), patched, { flag: 'wx', mode: 0o644 });
fs.writeFileSync(path.join(output, 'product.json'), nextProduct, { flag: 'wx', mode: 0o644 });
console.log(JSON.stringify({ version: pkg.version, changed: [cssPath, 'product.json'], output }));
