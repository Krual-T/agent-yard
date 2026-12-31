import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { isolateTestEnv } from '../helpers/isolate-test-env.ts';

const pollution = `PORT CODEX_HOME GEMINI_DIR AGENTS_DATA_DIR AGENTS_WORKSPACE AGENTS_CODEX_SOCKET
  AGENTS_CODEX_BIN AGENTS_ACP_BIN AGENTS_ACP_SOCKET AGENTS_ACP_AUTO_SYNC AGENTS_PUBLIC_ORIGIN
  AGENTS_EMBEDDING_ORIGINS AGENTS_FEISHU_APP_ID AGENTS_FEISHU_APP_SECRET AGENTS_FEISHU_ORGANIZATION
  AGENTS_FEISHU_DOCUMENT_ORIGIN AGENTS_ENABLE_CODEX_APP_MCP YARD_MCP_LOCAL_URL YARD_FEED YARD_DIST
  YARD_RELEASING YARD_CLIENT YARD_CLIENT_LOCK YARD_BUNDLE YARD_DEPLOY_LOCKED YARD_SUPERVISOR_ROOT
  YARD_WORKER YARD_STANDBY YARD_WEB_PUSH_SUBJECT YARD_CHROME_WINDOWS YARD_WORD_PDF YARD_LIBREOFFICE_BIN
  YARD_COMPUTER_DISPLAY YARD_COMPUTER_XDOTOOL YARD_COMPUTER_XCLIP YARD_COMPUTER_IMPORT
  YARD_COMPUTER_XAUTHORITY YARD_COMPUTER_TARGET YARD_BROWSER_EXECUTABLE YARD_BROWSER_HEADLESS
  YARD_BROWSER_BACKEND_PATHS`.split(/\s+/);
const keep = { AGENTS_APP_TOOLS_ADAPTER: 'adapter', YARD_TEST_CWD: '/tmp', YARD_TEST_EXTRA: '1', LANG: 'C' };
const polluted = { ...keep, ...Object.fromEntries(pollution.map(key => [key, 'host'])) };

test('isolation mutates only deployment keys and respects explicit embedded mode', () => {
  for (const value of ['', '0', '1']) {
    const env = { ...polluted, AGENTS_ACP_EMBEDDED: value };
    assert.equal(isolateTestEnv(env), env);
    assert.deepEqual(env, { ...keep, AGENTS_ACP_EMBEDDED: value });
  }
});

test('preload isolates the actual process before the test entrypoint runs', () => {
  const env = JSON.parse(execFileSync(process.execPath, ['--import', './test/helpers/isolate-test-env.ts',
    '-e', 'console.log(JSON.stringify(process.env))'], { env: polluted, encoding: 'utf8' }));
  assert.deepEqual(env, { ...keep, AGENTS_ACP_EMBEDDED: '1' });
});
