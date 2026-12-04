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
3. Set `AGENTS_FEISHU_APP_ID` and `AGENTS_FEISHU_APP_SECRET` in the Yard service
   environment (the private `.env` at the project root when using `npm start`).
   Optionally set `AGENTS_FEISHU_ORGANIZATION` to display an organization label.
4. Restart Yard, open Settings → Feishu and select **Sign in with Feishu**.
   Keep the Yard tab open while approving the request in the Feishu tab.
   Yard uses the same [OAuth device authorization flow as the official CLI](https://github.com/larksuite/cli/blob/main/internal/auth/device_flow.go).
   No OAuth redirect URL is needed. If the browser blocks the new tab, select
   **Open Feishu** in the waiting dialog. Yard completes sign-in on the
   server even if you close the settings page before confirming in Feishu.

The sidebar shows **Feishu** after you connect. It reads your primary calendar
with the connected user's access, expands recurring events, and groups today
and this week in the visiting browser's time zone. The calendar is read-only;
an available event link opens in Feishu. Scheduled still controls Yard tasks.

Yard requests only calendar read access and token renewal. If the app was
previously granted additional permissions, Yard narrows the token before use.
Tokens stay in
`AGENTS_DATA_DIR/feishu-connection.json` (mode `0600`) and are not passed to
Codex or other hosts. Disconnect removes the local credentials; revoke the
app's grant in Feishu to remove its authorization there as well. No CLI login,
MCP server, or desktop app is needed for the Feishu integration.
