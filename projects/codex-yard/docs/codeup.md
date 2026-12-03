# Codeup merge requests

Codeup works with Yunxiao Center Edition (the hosted cloud service) in the
React workspace (`AGENTS_SOURCE_WORKSPACE=1`). It uses one organization and
one account per Yard instance. Keep Yard private or behind an authenticated
HTTPS proxy; anyone with access to the same instance can view its integrations.

1. Get the organization ID from the organization's settings in Yunxiao.
2. Create a [personal access token](https://help.aliyun.com/zh/yunxiao/user-guide/personal-access-token)
   with two read-only permissions: **Organization Management / Users** and
   **Code Management / Merge Requests**. The Users permission identifies the
   token owner; the Merge Requests permission lists requests in the organization.
3. In Yard, open **Settings / Integrations / Codeup**. Enter the organization
   ID and token, then select **Connect Codeup**. No Yard application registration
   or CLI login is needed.

The **Codeup** sidebar entry appears after connection, next to **Feishu**
when both accounts are connected. **Needs my review** shows open requests
assigned to you, excluding drafts and requests you have already reviewed.
**Opened by me** shows open requests you authored, including drafts.
The detail link opens Codeup for reviewing, commenting, or merging.

Yard checks the token with the [user API](https://help.aliyun.com/zh/yunxiao/developer-reference/getuserbytoken)
and reads the [organization's merge requests](https://help.aliyun.com/zh/yunxiao/developer-reference/listchangerequests-query-the-list-of-merge-requests).
It stores the token in `AGENTS_DATA_DIR/codeup-connection.json` (mode `0600`).
The browser submits the token when you connect or replace it; status and list
responses never include it. **Disconnect** removes the stored token. Revoke
the token in Yunxiao if you also want to disable it at the source.

To try both pages with sample data and no real accounts, run `npm run build`
and then `node scripts/verify-integrations.ts --preview`. The preview uses a
separate loopback port and temporary Yard profile.
