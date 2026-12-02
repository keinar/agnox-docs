---
id: monday
title: Monday.com
sidebar_position: 9
---

# Monday.com Integration

Connect Agnox to Monday.com to create board items from failed runs (hosted, Playwright reporter or JUnit/Allure upload). You can create them from the Investigation Hub or from the AI Auto Bug modal, so your board tracks your test failure triage.

---

## Capabilities

| Feature | Description |
|---------|-------------|
| **On-demand item creation** | Create a board item from any failed run via the Investigation Hub drawer, the Executions list or the Auto Bug modal |
| **Readable defaults** | Item name `Failed run: <run name>` (falls back to the run group, then the run ID); the description (run metadata, error, log snippet) is posted as an update on the item |
| **Clean text** | ANSI colour codes stripped and secrets redacted in the modal and again on the server |
| **Bidirectional linkage** | The item ID and URL are written back to `execution.mondayItems[]` |
| **Test Connection** | Checks the token can see the board (and the group, if set) |

---

## Prerequisites

- A Monday.com account with **Member** or **Admin** access to the target board.
- A Monday.com **API token**.
- The numeric **Board ID** of the board that will receive items.

---

## Step 1 — Generate a Monday API Token

1. In Monday.com, click your **avatar** → **Developers** → **My access tokens** (or **Administration → Connections → API** for admins).
2. Copy the token. Store it securely.

:::info Token scope
Monday personal tokens have access to every board the user can see. Use a dedicated service account for team-wide integrations.
:::

---

## Step 2 — Find Your Board ID

1. Open the target board in Monday.com.
2. Look at the URL: `https://your-org.monday.com/boards/<BOARD_ID>`.
3. Copy the numeric `BOARD_ID`.

---

## Step 3 — Configure in Agnox

1. In the Agnox dashboard, go to **Settings → Connectors**.
2. In the **Monday.com** card, fill in:

| Field | Value |
|-------|-------|
| **API Token** | The token from Step 1. Leave blank on later edits to keep the stored token |
| **Board ID** | Numeric board ID from Step 2 (non-numeric values are rejected) |
| **Group ID** | *(Optional)* Put new items in a specific group (e.g. `topics`); letters, numbers, `_` and `-` only |

3. Click **Save Configuration**. The card shows a **Connected** badge.
4. Click **Test Connection** to check that the token can see the board and group.

You can change the board or group later without re-entering the token.

---

## Creating Items

Open a `FAILED`, `ERROR` or `UNSTABLE` run and click the **Monday.com** button in the execution drawer (or **Submit to Monday** from the AI Auto Bug modal). The shared issue-tracker modal opens; if the run already has linked items it lists them first. Edit the item name and description and click **Create Item**.

## What Gets Created

Agnox calls the Monday.com GraphQL API (`https://api.monday.com/v2`) with:

1. `create_item`, with the board, the optional group and the item name passed as **GraphQL variables** (`$boardId: ID!`, `$groupId: String`, `$itemName: String!`). Nothing is pasted into the query text.
2. `create_update` on the new item with the description (`$itemId: ID!`, `$body: String!`), converted to simple HTML (line breaks and bold kept, HTML escaped). If only this step fails, the item is still created and linked.

Requests send the required `API-Version` header. The default is the current stable version (`2026-10`). Self-hosted deployments can pin another version with the `MONDAY_API_VERSION` environment variable (format `YYYY-MM`). Every request times out after 10 seconds.

The item ID and URL are stored on the run (`mondayItems[]`) so you can go from the dashboard straight to the board item.

---

## Troubleshooting

| Message | Likely Cause |
|---------|-------------|
| `Monday.com API error 401: authentication failed — check the API token` | Token is invalid or revoked |
| `Board <id> was not found or is not visible to this token` | Board ID is wrong, or the token's user doesn't have access |
| `Group "<id>" does not exist on board …` | The Group ID doesn't exist on that board — leave it blank to use the default group |
| `Monday.com Board ID must be numeric` | Paste only the number from the board URL |
| `Monday.com did not respond within 10 seconds` | Monday.com was slow or unreachable — try again |

---

## Related

- [Jira →](./jira)
- [Linear →](./linear)
- [Slack →](./slack)
- [Webhooks →](./webhooks)
