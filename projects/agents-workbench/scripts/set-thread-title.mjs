import { parseArgs } from 'node:util';
import { CodexConnection } from '../lib/codex.mjs';
import { setThreadTitle } from '../lib/host-tools.mjs';

// A command entry for existing threads whose dynamic tool set cannot be changed.
let connection;
try {
  const { values } = parseArgs({ options: {
    socket: { type: 'string' }, 'thread-id': { type: 'string' }, title: { type: 'string' },
  } });
  if (!values.socket || !values['thread-id'] || values.title === undefined) throw new Error('需要 --socket、--thread-id 和 --title。');
  connection = new CodexConnection(values.socket);
  await connection.connect();
  const result = await setThreadTitle(connection, values['thread-id'], { title: values.title });
  console.log(JSON.stringify({ success: true, ...result }));
} catch (cause) {
  console.error(JSON.stringify({ success: false, message: cause.message, uncertain: cause.uncertain === true }));
  process.exitCode = 1;
} finally {
  connection?.close();
}
