# Third-party components

## Codex App resources

The interface is Yard-owned TypeScript and React code. The separate `runtimes/app-tools/` Node adapter remains an explicitly tracked runtime dependency.

The toolbar, sidebar and activity glyphs in `packages/web-ui/src/assets/activity-icons.tsx` adapt vector contours from [Codex App 26.1013.40934](https://persistent.oaistatic.com/codex-app-prod/linux/arch/26.1013.40934/x86_64/chatgpt-bin-26.1013.40934-1-x86_64.pkg.tar.zst), with the context-compaction, computer and browser activity glyphs added from the 26.1212.32238 reference. The artwork and runtime adapter retain upstream copyrights and terms. The project license covers Yard-authored code. See the runtime notices and applicable OpenAI terms.

Yard renders the glyphs with React. Neither the build nor the client reads a renderer snapshot or an installed desktop application.

`packages/web-ui/src/ui/activity-sprites.ts` references the activity spritesheets
in `public/activity/` copied from the Codex App **26.1212.32238** `webview.asar`:
`code-searching.fade018155.webp`, `code-thinking.7b4edd406a.webp`,
`computer.a9bac71475.webp`, `deep-research.9983e01080.webp`,
`history.5597dcd753.webp`, `image-generation.cd27d84510.webp`,
`image-scanning.a22d32ccff.webp`, `internal-knowledge.c7b7053610.webp`,
`memory.e803e1f77a.webp`, `navigate.7cdafb310a.webp` and
`web-search.4a0a14a1ff.webp`. The copied images retain upstream copyrights and
terms and are excluded from this project's MIT grant. The `search` lens frames
and the CSS timings adapt the same reference. The files are checked in with the
source; the build and client still do not read an installed App or
`webview.asar`.

The project-authored New tab surface in `src/native/new-tab-view.tsx` follows the
layout and action composition inspected in App **26.1111.21308** (Windows package
**26.1111.2228.0**, `webview/assets/async/350901.9887d1d57a.js`). It uses the
checked-in renderer's action registry, search, menus, tab lifecycle and React
runtime through `new-tab-renderer.ts`. The newer package is a development
reference; its code and installed resources are not loaded at runtime, and the
fixed upstream snapshot remains unchanged.

## Native conversation tool adapter and derived kernel

`runtimes/app-tools/26.1013.40934/server.mjs` is the unmodified official
`codex-app-tools/server.mjs` from the same package. The tool host uses this copy
so that its runtime does not depend on the old renderer snapshot directory.

`runtimes/app-tools/26.1013.40934/portable-tools.mjs` contains a bounded subset
of the same App snapshot: its twelve conversation-tool descriptors, strict argument
schemas, history projection, passive wait kernel, Markdown formatting, model
validation, ancestry helper and delegation-input constructor, including their
dependencies and retained bundled notices. `scripts/extract-native-tools.ts`
selects upstream lexical bindings and bundles this subset with esbuild; the
original snapshot is unchanged. The browser HTML entity decoder is the sole
platform port inside the copied kernel and uses `entities.decodeHTMLStrict`.

This derived code retains the upstream copyrights and terms and is excluded from
the project's MIT grant. See its [notice](runtimes/app-tools/LICENSE).
The declaration file, extraction script and daemon/Yard I/O adapter are
project-authored. The extraction script also copies the official adapter without
changes. Neither runtime artifact starts or imports a desktop renderer.

## Package dependencies

The npm dependencies are declared in `package.json` and locked in `package-lock.json`. They retain the licenses and notices distributed in their packages. `npm ci` installs them locally; `node_modules/` stays outside Git.

`prosemirror-schema-list` 1.5.1 (MIT) supplies list editing commands for the workspace composer.

CodeMirror 6 and Lezer (MIT) supply the editable source and Markdown file views, including syntax parsing, selection, undo and virtual rendering. Yard's Markdown decorations and React preview widgets are project-authored. `@codemirror/view` is pinned to 6.38.8: browser round trips with 6.43.15 and 6.44.2 removed blank lines after block replacement widgets. Run `scripts/verify-direct-file-edit.ts` before updating this pin.

Highlight.js 11.11.1, Mermaid 11.17.2 and KaTeX 0.16.45 supply code tokens, diagrams and math in the React workspace. The Mermaid ELK layout plugin (@mermaid-js/layout-elk 0.2.3) places flowchart nodes and edges; Yard applies the visual theme in TypeScript. The build serves these libraries as lazy local assets; KaTeX fonts use a Yard-specific family name to avoid the legacy CSS's identically named faces. No CDN is needed for these assets.

`d3-force` 3.0.0 and its `d3-dispatch`, `d3-quadtree` and `d3-timer` dependencies (ISC, Copyright 2010-2021 Mike Bostock) provide the document graph's force simulation. They are bundled into a separate Web Worker, with the shared copyright and permission notice retained in `document-network-worker.ts` and its generated bundle. Layout and rendering integration are project-authored.

`web-push` 4.0.0 (MPL-2.0) supplies Web Push encryption and VAPID signing. Its source and dependencies are installed as npm packages, retain their shipped notices, and are used by the server without modification. They are not included in the browser bundles or the Chrome companion.

The Chrome companion bundles this project's transport and declares dependencies on `chrome-devtools-mcp` and `ws`. It is generated into `.local/` during the host build. It does not contain Chrome, browser profiles, cookies, or paired-device credentials.

Codex and OpenAI names identify the products with which this independent project interoperates. No affiliation or endorsement is claimed.

## Feishu calendar and web components

FullCalendar `@fullcalendar/core`, `@fullcalendar/daygrid` and `@fullcalendar/timegrid` 6.1.22
(MIT, Adam Shaw) and Preact 10.12.1 (MIT, Jason Miller) provide the read-only week grid.
They are built into a standalone chunk loaded only when that grid is rendered. Their
license notices are retained in `feishu-week-runtime.ts` and the generated bundle.

The optional Feishu integration loads the [Docs Component SDK](https://open.feishu.cn/document/uYjL24iN/uYDO3YjL2gzN24iN3cjN/introduction)
1.0.13 and the [web component SDK](https://open.feishu.cn/document/common-capabilities/web-components/selector)
1.2.21 for Selector and UserProfile. Both load from Feishu's CDNs with integrity
hashes, run on the separate preview origin, and are not bundled or redistributed
by Yard. Feishu's terms apply.

## Original Node REPL and Sky runtime

`runtimes/computer-use/0.0.30-20261014203459-0849368674e2/linux-x64` retains the original Linux x64 `node_repl` executable and upstream manifest from the Codex App CUA runtime (archive version `0.0.30/20261014203459-0849368674e2`). It also contains original `@oai/sky` 0.7.8, the Linux helper, and shipped `@statsig/js-client` / `@statsig/client-core` 3.33.3. The upstream Node notice is retained as `UPSTREAM-NODE-LICENSE`; package notices remain alongside their files. That Node notice does not relicense other components. No executable is translated or patched; standalone Node launches it through Yard's project-authored configuration. `lib/sky-service.ts` adds turn-owned input cleanup around the original RPC service.

`runtimes/computer-use/app-26.1117.3838.0/win32-x64` contains the original Windows `node_repl.exe`, Sky **0.7.24** with its original native/Swift helpers and DLLs, Statsig dependencies and upstream manifest from App **26.1117.3838.0**. Its original `bin/node_modules` tree is stored under `lib/node_modules` to match the independent runtime layout; file contents are unchanged. Windows Node and Codex CLI remain separately installed prerequisites. The WSL input/pipe transports are project-authored TypeScript and do not modify upstream resources.

## Original plugin resources and file runtime

The packages `plugins/documents`, `pdf`, `spreadsheets`, `presentations` and `template-creator` originate from the locally available OpenAI primary-runtime plugin snapshot **26.909.61513**. `plugins/browser` and `chrome` retain the bundled original snapshot **26.1103.60933**, including the original browser service/client and Linux x64 extension host. The Windows x64 extension host was copied unchanged from App **26.1117.3838.0**. `plugins/computer-use` retains Sky's Linux Skill and platform references, with a Yard-authored package manifest/lifecycle hooks. Source names, versions, scripts and shipped notices are preserved. The five file Skills add a short standalone-runtime setup paragraph; `runtime.ts` is project-authored. Original Browser/Chrome Skill files remain unchanged.

The copied upstream files retain their individual copyrights and terms and are excluded from this project's MIT grant. A package manifest's license label does not override a more specific retained file notice. The public Yard snapshot retains these notices and does not relicense copied resources.

`artifacts:prepare` explicitly copies an already available original primary-runtime dependency tree to a private directory outside the App/cache. The validated bundle is **26.909.61513**, including `@oai/artifact-tool` **2.8.59** and its original dependency/notices tree. That runtime, user files, accounts and validation outputs are not committed. Preparation and verification scripts are project-authored. Local copying preserves the upstream declarations; any separate distribution must follow each resource's applicable terms.

### Font library

Latin WOFF2 assets at weights 400 and 700 come from @fontsource/inter 5.3.2
and @fontsource/jetbrains-mono 5.3.1. Both use SIL OFL 1.1. Copyright and
license texts are in public/fonts/inter/LICENSE and public/fonts/jetbrains-mono/LICENSE.
The host reads font metadata with fontkit (MIT).

## smol-toml (BSD-3-Clause)

Copyright (c) Squirrel Chat et al., All rights reserved.

Redistribution and use in source and binary forms, with or without
modification, are permitted provided that the following conditions are met:

1. Redistributions of source code must retain the above copyright notice, this
   list of conditions and the following disclaimer.
2. Redistributions in binary form must reproduce the above copyright notice,
   this list of conditions and the following disclaimer in the
   documentation and/or other materials provided with the distribution.
3. Neither the name of the copyright holder nor the names of its contributors
   may be used to endorse or promote products derived from this software without
   specific prior written permission.

THIS SOFTWARE IS PROVIDED BY THE COPYRIGHT HOLDERS AND CONTRIBUTORS "AS IS" AND
ANY EXPRESS OR IMPLIED WARRANTIES, INCLUDING, BUT NOT LIMITED TO, THE IMPLIED
WARRANTIES OF MERCHANTABILITY AND FITNESS FOR A PARTICULAR PURPOSE ARE
DISCLAIMED. IN NO EVENT SHALL THE COPYRIGHT HOLDER OR CONTRIBUTORS BE LIABLE
FOR ANY DIRECT, INDIRECT, INCIDENTAL, SPECIAL, EXEMPLARY, OR CONSEQUENTIAL
DAMAGES (INCLUDING, BUT NOT LIMITED TO, PROCUREMENT OF SUBSTITUTE GOODS OR
SERVICES; LOSS OF USE, DATA, OR PROFITS; OR BUSINESS INTERRUPTION) HOWEVER
CAUSED AND ON ANY THEORY OF LIABILITY, WHETHER IN CONTRACT, STRICT LIABILITY,
OR TORT (INCLUDING NEGLIGENCE OR OTHERWISE) ARISING IN ANY WAY OUT OF THE USE
OF THIS SOFTWARE, EVEN IF ADVISED OF THE POSSIBILITY OF SUCH DAMAGE.
