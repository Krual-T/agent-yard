# Feishu calendar

Feishu is optional and available in the React workspace (`AGENTS_SOURCE_WORKSPACE=1`).
One Feishu account is connected per Yard instance. Anyone who can use that
instance can see the connected calendar, so keep Yard private or behind an
authenticated HTTPS proxy. The connection does not change the Codex account,
local projects, or SSH hosts.

1. In [Feishu Developer Console](https://open.feishu.cn/app), create or select
   an app available to the accounts that will use this instance. A dedicated
   read-only app keeps the integration independent from other automations.
2. Enable the user scopes `calendar:calendar:read`,
   `calendar:calendar.event:read`, and `offline_access`. Publish the required
   app configuration. Enable refresh of user access tokens in the app if it is
   disabled.
3. In Yard, open Settings → Integrations → Feishu → Feishu app setup. Register
   the displayed OAuth redirect URL in the app's Security Settings, for example
   `https://yard.example.com/feishu/callback`. Feishu returns the browser there
   after authorization. Open Yard using that same origin in a full browser tab.
   For HTTPS deployments, configure `AGENTS_PUBLIC_ORIGIN` and preserve the
   external Host at the proxy.
4. Set `AGENTS_FEISHU_APP_ID` and `AGENTS_FEISHU_APP_SECRET` in the Yard service
   environment (the private `.env` at the project root when using `npm start`).
   Optionally set `AGENTS_FEISHU_ORGANIZATION` to display an organization label.
   Restart Yard, then select **Sign in with Feishu** in Feishu settings to grant
   access. The button is disabled until the app credentials are loaded.

The sidebar shows **Feishu** after you connect. It reads your primary calendar
with the connected user's access, expands recurring events, and groups today
and this week in the visiting browser's time zone. The calendar is read-only;
an available event link opens in Feishu. Scheduled still controls Yard tasks.

Yard requests only calendar read access and token renewal, and narrows grants
on both exchange and refresh. Tokens stay in
`AGENTS_DATA_DIR/feishu-connection.json` (mode `0600`) and are not passed to
Codex or other hosts. Disconnect removes the local credentials; revoke the
app's grant in Feishu to remove its authorization there as well. No CLI login,
MCP server, or desktop app is needed for the Feishu integration.
