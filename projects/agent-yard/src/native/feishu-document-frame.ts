import type { IncomingMessage, ServerResponse } from 'node:http';

export const feishuDocumentPath = '/preview';
export const feishuDocumentLocalHost = (port: number) => 'feishu-preview.localhost:' + port;

const sdkOrigin = 'https://sf1-scmcdn-cn.feishucdn.com';
const sdkUrl = sdkOrigin + '/obj/feishu-static/docComponentSdk/lib/1.0.13.js';
const sdkIntegrity = 'sha384-ByI+3Jm35DTJyYP7o91f9XfO5Fbo93VtYoHHT5FJBP1E7HiysgWxaZnXsD4A1N++';

export function serveFeishuDocumentFrame(request: IncomingMessage, response: ServerResponse, parents: string[], ancestors: string[]) {
  if (request.method !== 'GET' || request.url !== feishuDocumentPath) {
    response.writeHead(404).end(); return;
  }
  // Feishu must retain its real origin for the SDK's nested iframe handshake.
  // This host serves only this page; it has no Yard assets, API or WebSocket.
  response.setHeader('Content-Security-Policy', [
    "default-src 'none'", "sandbox allow-scripts allow-same-origin", "base-uri 'none'", "form-action 'none'",
    "script-src 'unsafe-inline' " + sdkOrigin, "style-src 'unsafe-inline'",
    'connect-src https://open.feishu.cn https://internal-api-space.feishu.cn',
    'frame-src https://feishu.cn https://*.feishu.cn', 'frame-ancestors ' + [...parents, ...ancestors].join(' '),
  ].join('; '));
  response.setHeader('Referrer-Policy', 'strict-origin');
  response.setHeader('Content-Type', 'text/html; charset=utf-8');
  response.end(`<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Feishu document preview</title><style>html,body,#document{height:100%;margin:0}body{overflow:hidden}</style>
<div id="document"></div><script>
(() => {
  const hosts = ${JSON.stringify(parents)};
  let component;
  const loadSdk = () => new Promise((resolve, reject) => {
    if (window.DocComponentSdk) { resolve(); return; }
    const script = document.createElement('script');
    script.src = ${JSON.stringify(sdkUrl)};
    script.integrity = ${JSON.stringify(sdkIntegrity)};
    script.crossOrigin = 'anonymous';
    script.onload = resolve;
    script.onerror = reject;
    document.head.append(script);
  });
  async function mount(event) {
    if (parent === window || event.source !== parent || !hosts.includes(event.origin) ||
      event.data?.type !== 'yard-feishu-document' || event.data.preview?.auth?.url !== location.origin + location.pathname) return;
    removeEventListener('message', mount);
    const send = state => parent.postMessage({ type: 'yard-feishu-document-state', state }, event.origin);
    try {
      await loadSdk();
      const { auth, src } = event.data.preview;
      component = new window.DocComponentSdk({
        auth, src, mount: document.getElementById('document'),
        theme: event.data.dark === true ? 'dark' : 'light',
        size: { width: '100%', height: '100%' },
        config: { extensions: {
          content: { readonly: true }, suiteNavBar: { disable: true },
          comment: { partial: { disable: true }, global: { disable: true } }, like: { disable: true },
        } },
        onMountSuccess: () => send('ready'), onMountTimeout: () => send('error'),
        onAuthError: () => send('auth-error'), onError: () => send('error'),
      });
      await component.start();
    } catch { send('error'); }
  }
  addEventListener('message', mount);
  addEventListener('pagehide', () => component?.destroy(), { once: true });
})();
</script></html>`);
}
