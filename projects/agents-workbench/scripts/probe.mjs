import { homedir } from 'node:os';
import { join } from 'node:path';
import { CodexConnection } from '../lib/codex.mjs';

// A fresh read-only client uses exactly the workbench initialization sequence.
const socketPath = process.env.AGENTS_CODEX_SOCKET || join(process.env.CODEX_HOME || join(homedir(), '.codex'), 'app-server-control', 'app-server-control.sock');
const connection = new CodexConnection(socketPath, { cwd: process.env.AGENTS_WORKSPACE || process.cwd() });
try {
  await connection.connect();
  console.log(JSON.stringify({ initialized: true, server: connection.server,
    models: connection.models, defaults: connection.defaults, account: connection.account,
    requirements: connection.requirements }));
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
} finally {
  connection.close();
}
