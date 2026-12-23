---
id: test-cycles
title: Test Cycles & Manual Execution
sidebar_position: 3
---

# Test Cycles & Manual Execution

**Hybrid Test Cycles** unify manual and automated tests into a single workflow — with live result sync for automated items and an interactive step-by-step player for manual execution.

---

## Navigating Cycle Types

The Test Cycles page separates cycles into two tabs:

| Tab | What it shows |
|-----|--------------|
| **Manual Cycles** *(default)* | Cycles created via the "Create Cycle" drawer by your QA team |
| **CI / Automated** | Cycles created by CI runs that opted in (`createCycle` / `cycleId` on `POST /api/ci/trigger` or the Playwright reporter) — any cycle carrying a `ciContext` or flagged `external-ci` |

> A cycle lands on the **CI / Automated** tab when it was triggered by an external CI system (i.e., the cycle carries a `ciContext` object or is explicitly flagged as `external-ci`). All other cycles appear under **Manual Cycles**.

The **+ Create Cycle** button is only visible on the **Manual Cycles** tab. CI cycles are generated automatically and cannot be created manually.

---

## Searching and Filtering

A filter bar appears between the tab navigation and the cycle table:

| Control | What it does |
|---------|-------------|
| **Search input** | Case-insensitive live search on cycle names (350 ms debounce) |
| **Status dropdown** | Filter to `All Statuses`, `Pending`, `Running`, or `Completed` |
| **Clear filters** | Resets both controls in one click |

Filter state is reflected in the URL (`?search=login&status=COMPLETED`) so filtered views can be bookmarked and shared. Filters apply within the currently active tab (Manual or CI). Each tab is paged on the server (50 cycles per page) and its badge shows the tab's total; search text is matched literally (special characters such as `(` or `[` are safe).

---

## Creating a Hybrid Cycle

1. Navigate to **Test Cycles** from the sidebar.
2. Select your **Project**.
3. Click **Create Cycle** to open the Cycle Builder drawer.
4. Enter a **Cycle Name**.
5. *(Optional)* Choose an **[Environment](./environments)**: automated results are then taken from runs of that environment only, and the automated run tests its base URL.
6. Select **Manual Tests** from the suite-grouped checklist.
7. *(Optional)* Enable **Include Automated Test Run** — requires Docker image and base URL to be configured in Settings → Run Settings.
8. Click **Launch Cycle**.

> When launched, **AUTOMATED items** are immediately queued for execution. **MANUAL items** remain `PENDING` until a QA engineer executes them.

---

## Viewing Cycle Details

Click any cycle row in the table to expand and see all its items:

| Item Type | What You See |
|-----------|-------------|
| **AUTOMATED** | Status badge + execution ID (links to Investigation Hub) |
| **MANUAL** | Status badge + **Execute** button |

---

## Manual Execution Player

1. Click **Execute** on a MANUAL item.
2. The Manual Execution drawer opens, displaying each step as an interactive checklist.
3. Click **Pass**, **Fail**, or **Skip** on each step.
4. Steps auto-advance to the next pending item.
5. Click **Complete Test** to submit results.

> The cycle status automatically transitions to **COMPLETED** when all items — both manual and automated — reach a terminal state.

**Re-marking steps:** While a cycle is `RUNNING`, QA engineers can re-open a completed manual item and change step results. Once a cycle reaches `COMPLETED`, it becomes read-only.

---

## Deleting a Cycle

Test Managers (Admin, Developer and Manual Tester roles) can delete a cycle in **any status**, including `RUNNING`:

- **One cycle:** click the delete icon on its row and confirm the dialog.
- **Several cycles:** select them with the row checkboxes and click **Delete Selected** in the bar at the bottom (at most 200 per request).

Deletion is permanent. The cycle disappears from the list at once, and its item results and comments are removed with it.

### Deleting a running cycle

The dialog warns before a running cycle is deleted: *its queued runs are cancelled, and runs already in progress finish outside the cycle.* In detail:

| Run linked to the cycle | What happens |
|---|---|
| **Queued** (`PENDING`, not yet picked up by a worker) | Cancelled: it ends as `ERROR` with *Cancelled: its test cycle was deleted.*, and no worker starts it. |
| **In progress** (`RUNNING`) | Not stopped. It is unlinked from the cycle, finishes on its own and stays under **Executions** with its results and artifacts. |
| **Finished** | Kept under **Executions**. |

A run that finishes after the cycle was deleted never brings the cycle back: late updates from a worker, a reporter teardown or the stuck-run cleanup find no cycle and change nothing.

The cycle is deleted first and its runs are handled after, so no new run can join a cycle that is being deleted.

---

## Importing Test Runs from Qase

Bring your Qase run history into Agnox so reports and the [Automation Planner](../ai-capabilities/automation-planner.md) can use it. Import the Qase **test cases** first ([Migrate & Export Test Cases →](./migrate-test-cases.md)): results are matched to them by their original Qase ID.

1. On the **Manual Cycles** tab, click **Import from Qase** (Admin, Developer and Manual Tester roles).
2. Enter the Qase **project code** (e.g. `SHOP`) and a Qase **API token**, then click **Fetch runs**. The token is used for this import only and is never saved or logged.
3. Select the runs to import (at most 50 per import). Each run shows its dates, environment and result counts. Runs imported before are marked **Already imported** and cannot be selected.
4. Click **Import selected**. The summary lists the imported runs, matched results, skipped duplicates and the Qase case IDs that had no matching test case.

Each run becomes one **completed** (frozen) cycle with the run's title, start and end times, environment and summary, marked with a **Qase #id** badge:

| Qase result | Cycle item |
|---|---|
| `passed` | `PASSED` |
| `failed` | `FAILED` |
| `blocked` | `BLOCKED` |
| `skipped`, `invalid` | `SKIPPED` |
| `untested` (or any other) | `PENDING` |

- A failed or blocked result's comment becomes the item's **actual result**; defect links on the result become its bug links.
- A case run several times in one Qase run keeps its latest result.
- Results whose Qase case was not imported are counted, not imported. To add them later, import those test cases, delete the run's cycle and import the run again.
- A run is imported once per project: importing it again is skipped and never creates a duplicate cycle.

API: `POST /api/test-cycles/import/qase/preview` and `POST /api/test-cycles/import/qase` with `{ projectId, projectCode, apiToken }` (and `runIds` for the import).

---

## CI/CD Trigger Integration

CI runs create Test Cycles only when you opt in, so automated pipelines don't flood this page:

- **`POST /api/ci/trigger`** — pass `"createCycle": true` to create a cycle named after the repository and PR number (e.g., `CI Run: myorg/my-repo #42`), or `"cycleId": "<id>"` to add the run as an item of an existing cycle in the same project.
- **`@agnox/playwright-reporter`** (2.2.0+) — set `createCycle: true` or `cycleId` in the reporter options.

Without either option the run still appears under **Executions**. See [Running & Managing Executions →](./executions#cicd-trigger) for the full request format.

Cycles created this way appear on the **CI / Automated** tab.

---

## Related

- [Test Cases →](./test-cases)
- [Executions →](./executions)
