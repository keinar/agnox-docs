---
id: test-cases
title: Test Cases (Quality Hub)
sidebar_position: 2
---

# Test Cases (Quality Hub)

The **Quality Hub** is your living manual test repository — a structured library of test cases organized in a **folder hierarchy**, with human-readable IDs, rich metadata, live search and filtering, and built-in AI step generation.

---

## Searching and Filtering

A filter bar appears between the page header and the test case list:

| Control | What it does |
|---------|-------------|
| **Search input** | Case-insensitive live search on test case titles and IDs (350 ms debounce) |
| **Type dropdown** | Filter to `All Types`, `Manual`, or `Automated` |
| **Clear filters** | Resets both controls in one click |

Filter state is reflected in the URL (`?search=login&type=MANUAL`) so filtered views can be bookmarked and shared. Switching project from the global header preserves active filters.

> **Large suites:** the list loads a lightweight view of each test case (no steps or long text) and opens the full record when you select it. Up to 2,000 test cases load at once; beyond that a notice suggests selecting a folder to narrow the list.

---

## Test Case IDs

Every test case is assigned a **human-readable ID** when it is created:

- Format: `AG-TC-{number}` — e.g., `AG-TC-001`, `AG-TC-042`
- Numbers are **auto-incremented per organization** and never reused
- The ID appears on the test case row, the detail view header, and in the URL
- You can search by ID in the filter bar (e.g., type `AG-TC-42`)
- Use IDs when referencing test cases in Jira tickets, Linear issues, or PR reviews — teammates can paste the ID and deep link directly to the case

---

## Folder Management

Test cases are organized in a **nested folder tree** in the left sidebar.

### Creating folders

1. Click the **+** icon next to any folder (or at the root level) to create a subfolder.
2. Enter a folder name, then press Enter.
3. Folders can be nested to any depth — e.g., `Authentication / Login / Happy Path`.

### Moving test cases

- Drag a test case row onto any folder in the sidebar to move it.
- Drag a folder onto another folder to re-nest it.
- Test cases at the root level (no folder) are always visible.

### Renaming and deleting folders

- Right-click a folder in the sidebar to reveal **Rename** and **Delete** options.
- Deleting a folder prompts a confirmation; test cases inside are moved to the root.

---

## Creating a Test Case

1. Navigate to **Test Cases** from the sidebar.
2. Select your **Project** from the dropdown.
3. Click **New Test Case** (or use the **quick-add bar** at the top of the list) to create a case.
4. Fill in:
   - **Title** — e.g., "Login flow with invalid credentials"
   - **Folder** — place the case into a folder from the tree (optional; root if omitted)
   - **Severity** — `CRITICAL` / `HIGH` / `MEDIUM` / `LOW` (default: `MEDIUM`)
   - **Case Type** — `FUNCTIONAL` / `REGRESSION` / `SMOKE` / `PERFORMANCE` / `SECURITY` / `USABILITY` (default: `FUNCTIONAL`)
   - **Tags** — free-form labels, e.g., `login`, `payment`, `mobile`
   - **Steps** — individual test steps with **Action** and **Expected Result**

The **quick-add bar** at the top of the list lets you enter a title and press Enter to create a case instantly, without opening the full detail view.

---

## AI-Powered Step Generation

Skip the manual authoring step — describe your intent and let AI generate structured steps:

1. Open a test case (new or existing) to its **Steps** tab.
2. Click **Generate with AI**.
3. Enter a natural-language description, e.g.: *"Test the checkout flow with a coupon code."*
4. Gemini generates a structured array of test steps automatically.
5. Review and edit the generated steps before saving.

---

## Managing Test Cases

Click any test case row to open its **full-page detail view**. It opens on **Steps**. Tabs, in order:

| Tab | Contents |
|-----|----------|
| **Steps** | Editable action/expected-result step list; Generate with AI button |
| **Details** | Metadata: ID, severity, case type, tags, folder path, creation info |
| **Comments** | Threaded per-test discussion for QA notes and sign-off |
| **Bugs** | Bugs linked to the case, open and resolved |
| **History** | Audit trail of every field change with timestamp and author |

- **Viewer** role: all create, edit, and delete actions are hidden — read-only access.

### Deleting a Test Case

Open the detail view and click **Delete** in the header actions, or click the trash icon on the list row.

### Folder Deletion

Right-click a folder → **Delete**. An amber confirmation modal appears; cases inside are moved to root rather than deleted.

---

## Duplicates of Automated Tests

When a manual test case is automated, the first run of the automated test can create a second test case for it under **Automated /**, next to the manual one. The Test Cases page finds these pairs and shows a banner with their number. **Review duplicates** lists each pair and why it was found:

| Found by | Confidence |
|---|---|
| The automated test's title or tags name the manual case's ID: its key (`AG-TC-12`), or its ID in the tool it was imported from (`T-000736` matches `T-736`) | Likely |
| The same title, ignoring tags, IDs, punctuation and case | Likely |
| Nearly the same words in the title | Possible |

- **Link & Merge** (after a confirmation) keeps the manual case, with its ID, folder, cycle history, comments and bugs, marks it **Automated**, and gives it the automated test's link, steps and stability. The synced case is deleted; its bug links, comments and cycle items move to the manual case, and the old manual steps are kept in **History**. Later runs of the test update the manual case.
- **Not a duplicate** stops offering the pair.

Each pair also compares the steps, position by position: **Steps match**, **Steps differ (4 vs 6)**, or **No automated steps** (a Playwright test without `test.step`; the title or ID still decides the pair). A similar title whose steps all match counts as Likely, and among equally strong pairs the one whose steps match comes first.

**Compare** (or a click on the pair) opens both cases side by side: **Manual — Kept** on the left and **Automated — Synced** on the right, with full titles, keys, **Open Test Case** links (new tab), folder vs spec file, severity, tags, description and preconditions. The steps are aligned row by row, step 1 opposite step 1, with their expected results; a row whose actions differ, or a step one side lacks, is highlighted. **Previous** / **Next** (or ← →) move between pairs, and Escape closes only the comparison. **Not a duplicate** and **Link & Merge** in the comparison act at once (no second confirmation) and show the next pair left.

Both actions need a role that can edit test cases; everyone else sees the pairs only. To avoid duplicates in the first place, start the automated test's title with the case key (`AG-TC-12: …`): Agnox then links the run to the manual case on its own.

---

## Reorder Mode

Within a folder, you can manually set the display order of test cases:

1. Click the **Reorder** toggle in the list toolbar.
2. Drag rows by their handle to the desired position.
3. Click **Save Order** — the new order is persisted to the database.

> Reorder Mode is intentionally a separate toggle (not always-on drag) to keep the virtualized list stable during normal browsing.

---

## Deep Linking (URL State)

The Test Cases page URL is fully stateful — every view is shareable:

| URL param | What it encodes |
|-----------|-----------------|
| `?folder=<id>` | Opens the specified folder in the sidebar |
| `&testcase=<id>` | Opens the specified test case detail view |
| `&tab=details\|comments\|bugs\|history` | Activates the specified tab (Steps, the default, is not written) |
| `&fullscreen=true` | Opens the detail view in fullscreen mode |

**Example:** `https://app.agnox.dev/test-cases?folder=abc123&testcase=AG-TC-042&tab=history`

Copy a link from the browser address bar at any time and share it — teammates land directly in the same state.

---

## Bulk Actions

Select one or more test cases using the checkboxes (O(1) `Set`-based selection). The floating **Bulk Actions** bar appears with:

- **Optimize with AI** — convert selected cases (up to 20) to BDD format using the [Smart Test Optimizer](../ai-capabilities/test-optimizer)
- **Delete** — remove up to 100 selected test cases in a single operation

> An amber warning modal fires when any **AUTOMATED** test case is included in a bulk delete selection.

---

## AI Spec-to-Test Import

Generate test cases directly from a requirements document:

1. Click **Import from Spec** in the page header *(visible when the `specToTest` AI feature is enabled and you have Developer or Admin role)*.
2. Upload a **PDF**, **DOCX**, or **Markdown** file (max 10 MB).
3. Choose a test style: BDD, Procedural, or TDD.
4. Watch the 4-stage agentic pipeline stream progress in real time.
5. Review the generated test cases, then click **Import N Tests**.

See [Spec-to-Test Generation →](../ai-capabilities/spec-to-test) for full details.

---

## Using Test Cases in Cycles

Test cases are the building blocks for [Test Cycles](./test-cycles). When creating a cycle, you select test cases from the folder-grouped checklist to include as **MANUAL items** in the cycle.

---

## Related

- [Test Cycles →](./test-cycles)
- [Smart Test Optimizer →](../ai-capabilities/test-optimizer)
