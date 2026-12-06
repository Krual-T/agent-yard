# Feishu calendar, tasks and documents

Feishu is optional and available in the React workspace (`AGENTS_SOURCE_WORKSPACE=1`).
One Feishu account is connected per Yard instance. Anyone who can use that
instance can see the connected calendar, enabled tasks and documents the
account can access, so keep Yard private or behind an
authenticated HTTPS proxy. The connection does not change the Codex account,
local projects, or SSH hosts.

1. In [Feishu Developer Console](https://open.feishu.cn/app), create or select
   an app available to the accounts that will use this instance. A dedicated
   app keeps the integration independent from other automations.
2. Enable the user scopes `calendar:calendar:read`,
   `calendar:calendar.event:read`, and `offline_access`. Publish the required
   app configuration. Enable refresh of user access tokens in the app if it is
   disabled.
3. Set `AGENTS_FEISHU_APP_ID` and `AGENTS_FEISHU_APP_SECRET` in the Yard service
   environment (the private `.env` at the project root when using `npm start`).
   Optionally set `AGENTS_FEISHU_ORGANIZATION` to display an organization label.
4. Restart Yard, open Settings → Feishu and select **Sign in with Feishu**.
   Yard uses the same [OAuth device authorization flow as the official CLI](https://github.com/larksuite/cli/blob/main/internal/auth/device_flow.go).
   No OAuth redirect URL is needed. If the browser blocks the new tab, select
   **Open Feishu** in the waiting dialog. Yard completes sign-in on the
   server even if you close the settings page before confirming in Feishu.

The sidebar shows **Feishu** after you connect. It reads your primary calendar
with the connected user's access, expands recurring events, and groups today
and this week in the visiting browser's time zone. The calendar is read-only;
an available event link opens in Feishu. Scheduled still controls Yard tasks.

## My tasks

1. In the same Feishu app, enable and publish the user permission
   `task:task:read` ([Feishu task API](https://open.feishu.cn/document/uAjLw4CM/ukTMukTMukTM/task-v2/task/list)).
2. In **Settings → Feishu**, choose **Enable task access** and approve it in
   Feishu. The existing calendar connection stays in place if you decline.
3. Open **Feishu → My tasks** for unfinished tasks assigned to you. The page
   shows due dates and overdue items, loads up to 50 tasks per page, and links
   back to Feishu for editing or completion.

## Documents

Under **Settings → Feishu**, choose **Enable document search**. The app
needs the user scope `search:docs:read`. In **Feishu → Documents**, search by
title or content with a keyword up to 30 characters. Yard uses the
[same Feishu search API as the official CLI](https://github.com/larksuite/cli/blob/main/shortcuts/drive/drive_search.go).
It searches visible documents and wiki entries as the connected user, shows
matches and excerpts, and loads up to 20 results per page. Each result can
open in Feishu; in-page preview is optional.

To enable in-page preview:

1. In the same Feishu enterprise custom app, enable the user scope
   `drive:drive` and publish it if the tenant requires approval.
   This is the scope required by the [official Docs Component](https://open.feishu.cn/document/uYjL24iN/uYDO3YjL2gzN24iN3cjN/introduction).
2. In **Settings → Feishu**, choose **Enable document preview** and authorize
   the updated grant. Existing calendar, task and search grants remain included.
3. Open a Docx or wiki document in the results, or choose **Open a document
   link** and paste its Feishu address. Yard embeds Feishu's component in read-only mode;
   **Open in Feishu** opens the original for editing or sharing. The signed-in
   Feishu user must have access to the document.

Local Yard pages on `127.0.0.1` or `localhost` use the browser's
`feishu-preview.localhost` address on the same port. The server exposes
only the preview frame on that host, with no Yard API or session transport.
For remote Yard, configure `AGENTS_FEISHU_DOCUMENT_ORIGIN` with a separate
HTTPS origin and forward it to the same Yard server, preserving the Host
header. The browser should be able to reach both origins. The preview
loads Feishu's pinned web SDK and sends a one-time signature bound to the
frame URL; the Feishu token and signing ticket stay on the server.

Default sign-in requests calendar read access and token renewal. Yard
narrows previously granted extra scopes before use. Tokens stay in
`AGENTS_DATA_DIR/feishu-connection.json` (mode `0600`) and are not passed to
Codex or other hosts. Disconnect removes the local credentials; revoke
the app's grant in Feishu to remove its authorization there as well.
The integration does not require a Feishu CLI login, MCP server, or desktop app.
