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
   Enable **Code Management / Code Comparison** (read-only) to read commits
   and line-by-line changes.
3. In Yard, open **Settings / Integrations / Codeup**. Enter the organization
   ID and token, then select **Connect Codeup**. No Yard application registration
   or CLI login is needed.

The **Codeup** sidebar entry appears after connection, next to **Feishu**
when both accounts are connected. **All** shows merge requests the connected
token can see across the organization, including open, merged and closed
requests. Pick a status to narrow the list. **Needs my review** shows open
requests assigned to you, excluding drafts and requests you have already
reviewed. **Opened by me** shows open requests you authored, including drafts.
Select a request title to open its review page. **Conversation** shows the
rendered description, published comments, and reviewers. **Commits** and
**Checks** show the commits and CI results for the request. **Files changed**
has a searchable file tree and supports unified and split diffs. Comparisons
use the request's recorded target and source commits, even after the source
branch is deleted. **Back to merge requests** restores the filters, page, and
scroll position.

Yard lists up to 200 files. It keeps the file list and counts when Codeup does
not return a comparison, and skips inline diffs for binary or large changes.
Use **Open in Codeup** to see the rest, post comments, approve, or merge.

Yard reuses a successful list page and its filters for up to 20 seconds.
Use **Refresh merge requests** to fetch the current list immediately.

Yard checks the token with the [user API](https://help.aliyun.com/zh/yunxiao/developer-reference/getuserbytoken)
and reads the [organization's merge requests](https://help.aliyun.com/zh/yunxiao/developer-reference/listchangerequests-query-the-list-of-merge-requests).
[Request details](https://help.aliyun.com/zh/yunxiao/developer-reference/getchangerequest-query-merge-request)
and [changed files](https://help.aliyun.com/zh/yunxiao/developer-reference/getchangerequesttree-queries-the-change-file-tree-for-merge-requests)
reuse the same read-only Merge Requests permission.
It stores the token in `AGENTS_DATA_DIR/codeup-connection.json` (mode `0600`).
The browser submits the token when you connect or replace it; status and list
responses never include it. **Disconnect** removes the stored token. Revoke
the token in Yunxiao if you also want to disable it at the source.

To try both pages with sample data and no real accounts, run `npm run build`
and then `node scripts/verify-integrations.ts --preview`. The preview uses a
separate loopback port and temporary Yard profile. For a browser regression
check against an isolated installed Codex CLI, run
`flock /tmp/agents-workbench-heavy.lock node scripts/verify-integrations.ts --cli`
after building. It uses a loopback model fixture and writes screenshots and
results to `.local/integrations/`. Set `AGENTS_TEST_CHROMIUM` to select a
standalone Chromium binary if the default browser cannot run the check.
Add `--measure` to record 30 warm browser revisits per integration list
with 250 ms of simulated upstream delay.
