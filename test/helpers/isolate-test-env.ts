// Prevent tests spawned from an Agent Yard session or git hook from inheriting
// live host runtime environment variables. Tests that exercise specific features
// pass explicit options or construct isolated env objects inside the test body.
export function isolateTestEnv(env: NodeJS.ProcessEnv = process.env): NodeJS.ProcessEnv {
  env.AGENTS_ACP_EMBEDDED ??= '1';
  for (const key of [
    'PORT', 'AGENTS_DATA_DIR', 'CODEX_HOME',
    'AGENTS_WORKSPACE', 'AGENTS_CODEX_SOCKET', 'AGENTS_CODEX_BIN',
    'AGENTS_ACP_BIN', 'AGENTS_ACP_SOCKET', 'AGENTS_ACP_AUTO_SYNC',
    'AGENTS_PUBLIC_ORIGIN', 'AGENTS_EMBEDDING_ORIGINS', 'AGENTS_FEISHU_APP_ID',
    'AGENTS_FEISHU_APP_SECRET', 'AGENTS_FEISHU_ORGANIZATION', 'AGENTS_FEISHU_DOCUMENT_ORIGIN',
    'AGENTS_ENABLE_CODEX_APP_MCP', 'GEMINI_DIR', 'YARD_MCP_LOCAL_URL',
    'YARD_FEED', 'YARD_DIST', 'YARD_RELEASING',
    'YARD_CLIENT', 'YARD_CLIENT_LOCK', 'YARD_BUNDLE',
    'YARD_DEPLOY_LOCKED', 'YARD_SUPERVISOR_ROOT', 'YARD_WORKER',
    'YARD_STANDBY', 'YARD_WEB_PUSH_SUBJECT', 'YARD_CHROME_WINDOWS',
    'YARD_WORD_PDF', 'YARD_LIBREOFFICE_BIN', 'YARD_COMPUTER_DISPLAY',
    'YARD_COMPUTER_XDOTOOL', 'YARD_COMPUTER_XCLIP', 'YARD_COMPUTER_IMPORT',
    'YARD_COMPUTER_XAUTHORITY', 'YARD_COMPUTER_TARGET', 'YARD_BROWSER_EXECUTABLE',
    'YARD_BROWSER_HEADLESS', 'YARD_BROWSER_BACKEND_PATHS',
  ]) delete env[key];
  return env;
}

isolateTestEnv(process.env);
