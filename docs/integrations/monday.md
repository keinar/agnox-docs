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
| **Mandatory columns** | Optional **Default Column Values (JSON)** sent with every new item, for boards with required columns or validation rules |
| **Load Board Columns** | Lists the board's column IDs (with status/dropdown labels) and group IDs, so you don't have to look them up in Monday.com |
| **Actionable errors** | When Monday.com rejects an item (`DATA_VALIDATIONS_ERROR`), the message names each failing column and rule |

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
| **Default Column Values (JSON)** | *(Optional)* Values for required columns, keyed by column ID — see [Mandatory columns](#mandatory-columns) |

3. Click **Save Configuration**. The card shows a **Connected** badge.
4. Click **Test Connection** to check that the token can see the board and group.

You can change the board, group or default column values later without re-entering the token.

---

## Load Board Columns

After the integration is saved, admins see a **Load Board Columns** button on the Monday.com card. It reads the board with the stored token and shows a collapsible reference list:

- **Columns**: title, **column ID** (with a copy button), column type, and the available labels of status and dropdown columns.
- **Groups**: title and **group ID** (with a copy button). Paste a group ID into **Group ID**.

If the **Board ID** field holds a different numeric ID than the saved one, that board is loaded instead, so you can check a board before switching to it. Nothing is saved by loading columns.

---

## Mandatory columns

Boards can have **required columns** or **validation rules** (Pro/Enterprise). Monday.com then rejects items created without valid values for them, with `DATA_VALIDATIONS_ERROR`. To satisfy them, give Agnox default values in **Default Column Values (JSON)**: a JSON object keyed by **column ID** (from **Load Board Columns**), in Monday.com's [`column_values` format](https://developer.monday.com/api-reference/reference/column-types-reference).

```json
{
  "status": { "label": "Bug" },
  "text_mm1pecmq": "Reported by Agnox",
  "numeric_mm1pddwd": "5",
  "date4": { "date": "2026-12-31" },
  "dropdown_mm1": { "labels": ["Checkout"] }
}
```

- Status columns take a label text (`{"label": "Bug"}`) or a label ID (`{"index": 1}`; the ID is shown on hover in the column list).
- The values are sent unchanged with every item Agnox creates on this board.
- Rules: a JSON object (not an array or a single value), 16 KB at most, top-level keys must be column IDs (letters, numbers, `_` and `-`). The card checks this before saving and the server checks it again; control characters are removed from text values.
- Leave the field empty and save to stop sending column values.

---

## Creating Items

Open a `FAILED`, `ERROR` or `UNSTABLE` run and click the **Monday.com** button in the execution drawer (or **Submit to Monday** from the AI Auto Bug modal). The shared issue-tracker modal opens; if the run already has linked items it lists them first. Edit the item name and description and click **Create Item**.

## What Gets Created

Agnox calls the Monday.com GraphQL API (`https://api.monday.com/v2`) with:

1. `create_item`, with the board, the optional group, the item name and, when configured, the default column values passed as **GraphQL variables** (`$boardId: ID!`, `$groupId: String!`, `$itemName: String!`, `$columnValues: JSON`). Without a group or column values, `group_id` and `column_values` are left out entirely. Nothing is pasted into the query text.
2. `create_update` on the new item with the description (`$itemId: ID!`, `$body: String!`), converted to simple HTML (line breaks and bold kept, HTML escaped). If only this step fails, the item is still created and linked, and the modal shows a warning that the description could not be added.

**Load Board Columns** runs `boards(ids: $boardId)` with `$boardId: [ID!]!` and reads each column's `settings` (or `settings_str` when `MONDAY_API_VERSION` is pinned before `2025-10`).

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
| `Data validation error [DATA_VALIDATIONS_ERROR]: 'Amount' must be at least [5] (column numeric_mm1pddwd)` | The board has required columns or validation rules. Add a valid value for each listed column in **Default Column Values (JSON)** |
| `Default column values must be valid JSON` / `… a JSON object keyed by column ID` | Fix the JSON in the card; use **Load Board Columns** for the IDs |
| `The item was created, but its description could not be added: …` | The item exists and is linked; only the description update failed. Add the details on the item in Monday.com |

---

## Related

- [Jira →](./jira)
- [Linear →](./linear)
- [Slack →](./slack)
- [Webhooks →](./webhooks)
