import { existsSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { resolveYardMcpSocket } from '../../packages/host-server/src/tools/yard-mcp-stdio.ts';

const repoRoot = fileURLToPath(new URL('../..', import.meta.url));
const builtEntry = join(repoRoot, '.local', 'yard-mcp.mjs');
const sourceEntry = join(repoRoot, 'packages/host-server/src/tools/yard-mcp-stdio.ts');
const commandPath = existsSync(builtEntry) ? builtEntry : sourceEntry;
const socketPath = resolveYardMcpSocket();

const output = {
  socketPath,
  socketExists: existsSync(socketPath),
  antigravityMcpConfig: {
    mcpServers: {
      yard: {
        command: process.execPath,
        args: [resolve(commandPath)],
        env: { YARD_MCP_SOCKET: socketPath },
      },
    },
  },
  codexConfigToml: [
    '[mcp_servers.yard]',
    `command = ${JSON.stringify(process.execPath)}`,
    `args = [${JSON.stringify(resolve(commandPath))}]`,
    'enabled = true',
    '',
    '[mcp_servers.yard.env]',
    `YARD_MCP_SOCKET = ${JSON.stringify(socketPath)}`,
  ].join('\n'),
};

console.log(JSON.stringify(output, null, 2));
