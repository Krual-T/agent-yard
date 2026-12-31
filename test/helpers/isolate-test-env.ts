// Prevent tests spawned from an Agent Yard session or git hook from inheriting
// live host runtime environment variables. Tests that exercise specific features
// pass explicit options or construct isolated env objects inside the test body.
if (process.env.AGENTS_ACP_EMBEDDED === undefined) {
  process.env.AGENTS_ACP_EMBEDDED = '1';
}
for (const key of [
  'AGENTS_ACP_SOCKET',
  'YARD_MCP_LOCAL_URL',
  'YARD_COMPUTER_DISPLAY',
  'YARD_COMPUTER_XDOTOOL',
  'YARD_COMPUTER_XCLIP',
  'YARD_COMPUTER_IMPORT',
  'YARD_COMPUTER_XAUTHORITY',
  'YARD_COMPUTER_TARGET',
  'YARD_BROWSER_EXECUTABLE',
  'YARD_BROWSER_HEADLESS',
  'YARD_BROWSER_BACKEND_PATHS',
]) {
  delete process.env[key];
}
