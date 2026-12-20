---
id: automation-planner
title: Automation Planner
sidebar_position: 7
---

# Automation Planner

> **Plan:** the Automation Planner is included from the **Team** plan, in the dashboard and in the API / MCP tools (which also need the Public API, Starter). Other plans see what it does and where to get it. It must also be switched on in Settings → Features.

The **Automation Planner** shows which manual test cases to automate next, and gives your coding agent everything it needs to do it. Ranking and briefs are computed from your own test data: **no AI key is needed**.

**Feature flag:** `aiFeatures.automationPlanner`. Turn it on in **Settings → Features → AI Features**, with or without an AI key.

---

## From manual case to automated test

1. Open **Automation Planner**. The manual test cases of the selected project are listed, best candidates first, 100 at a time: **Show 100 more** loads the next ones. **Filters** narrows the list to folders or tags: the **Folder** picker is a searchable tree, and checking a parent folder selects all its sub-folders (a partly selected parent shows a dash). The green **N already automated** pill opens the project's automated test cases, searchable by title, key or folder, with their test file or key and an **Open Test Case** link.
2. Select up to 30 test cases and click **View Automation Brief**.
3. Click **Copy Prompt for IDE Agent** and paste it into Claude Code, Cursor or Codex in your test repository. With the [MCP server](../developer-tools/mcp-server.md) connected, you can ask the agent to call `get_automation_brief` instead.
4. The agent writes the tests and starts each title with the test case key, such as `AG-TC-12: Sign in`.
5. When the tests run, Agnox turns each manual test case into the automated one. It leaves the candidate list, and no duplicate is created.

---

## Excluding cases that cannot be automated

Some test cases need a person or real hardware: pairing a device, a firmware update over the air, a battery test. Exclude them so they stop showing up as candidates. Test Managers (Admin, Developer and Manual Tester roles) can change exclusions; every role sees them.

- **One or more test cases:** select them and click **Mark as Not Automatable** in the bar at the bottom. A short reason, such as `Hardware / Manual-only`, is optional. A single case can also be marked from the ⊘ button on its row.
- **A whole suite or folder:** open **Filters**, choose it under **Exclude a suite or folder** and click **Exclude from Planner**. Its sub-folders are excluded too, and a case with that legacy suite name is excluded as well. This is the quickest way to drop an imported Qase or TestRail suite of hardware or manual-only checks. Excluded suites are listed as chips above the candidates; click × on a chip to bring its cases back in one click.
- **Seeing and restoring:** turn on **Show excluded** in **Filters**. Excluded cases are listed with a **Not automatable** or **Excluded suite** badge, and a marked case has **Restore to Planner**.

Excluded cases are left out of the candidate list and its count, in the dashboard, the API and the MCP `list_automation_candidates` tool, unless you ask for them (`includeExcluded=true`). An Automation Brief still works for an excluded case when you request it directly by key or id, so a team that changes its mind needs no extra step.

A **Not automatable** badge is also shown on the Test Cases page and in the test case details, with the reason when there is one. If the case is automated later, the badge is hidden: an automated case is never shown as not automatable. The mark belongs to Agnox: importing test cases again with **Update existing** never changes it.

---

## How cases are ranked

Each candidate gets a score from 0 to 100. The same data always gives the same score.

| Signal | Points |
|---|---|
| Severity (Critical 30, High 22, Medium 12, Low 4) | up to 30 |
| Manual runs in test cycles (2.5 each; runs imported from Qase count too) | up to 25 |
| Manual runs that failed (one 10, two 15, three or more 20) | up to 20 |
| Smoke or Regression type, or a `smoke`, `sanity`, `regression`, `critical` or `p0` tag (Security type: 6) | up to 10 |
| Written steps (8), expected results on at least half of them (4), preconditions (3) | up to 15 |

A score of 70 or more is **Critical**, 50 or more is **High**, 30 or more is **Medium**, and anything lower is **Low**. The reasons behind the score are listed under each test case.

Only passed and failed results count as manual runs. Test cases that are already automated are left out.

The [Project Context](#project-context) then adjusts the score, still without AI:

| Match | Effect |
|---|---|
| The title, folder, preconditions, description, tags or steps name a **non-automatable keyword**, as a whole word (`BLE` never matches `table`) | −35, reason `Hardware / physical constraint: NFC`, red `Constraint: NFC` chip |
| The case names a **high-cost keyword** (and no hardware keyword with the same word) | −15, reason `High setup / cost: long wait`, yellow `High setup: long wait` chip |
| A synced repository has **helpers** whose name words match the case (`controller-settings.page.ts` for *Change the controller settings*) | +10, reasons `Matched repo: …` and `Helpers: …`, `Helpers: …` chip |
| Only the repository's **test file and folder words** match (two or more) | +4, `Repo: …` chip |

---

## Project Context

Click **Project Context** in the Planner header to give the Planner what it cannot see in your test cases. It is saved per project and needs no AI key: everything is read and matched deterministically (`scoringMode: deterministic`, 0 AI tokens). Every role can see it; Test Managers (Admin, Developer and Manual Tester) can change it.

- **Repositories** (up to 10): link your automation, frontend, backend, mobile, firmware or docs repositories (`owner/repo`, optional branch, role and note). **Sync Digest** reads the repository tree from GitHub, plus `package.json` and `playwright.config` when they are under 100 KB, and stores a small digest: frameworks, test folders, helper files (page objects, fixtures, helpers, Maestro flows) and feature words. Nothing else is downloaded. Agnox reads the repository with the **GitHub App** connected under **Settings → Connectors** when it is installed on the repository's owner and the repository is among its **Selected repositories** (with the **Contents: Read** permission), and otherwise with the **GitHub** token saved there; each is used for the request only, and public repositories work without either. If one fails (an expired token, a repository the App was not granted), the other is tried, and the error names what to fix under **Settings → Connectors**. If the project has no linked repository, the one detected from its CI runs is shown; syncing it links it.
- **Specs** (up to 20, 50 KB each): paste Markdown or text, or upload a `.md` / `.txt` file, as a spec, architecture note, automation rules or hardware constraints. Agnox splits it into sections by heading (or by paragraph) when you save it.
- **Hardware / non-automatable keywords**: words such as `physical device`, `barcode scanner`, `NFC` or `batteries` that mark a case as hard to automate. Unlike [exclusions](#excluding-cases-that-cannot-be-automated), these cases stay in the list with a lower score.
- **High cost / heavy setup keywords**: words such as `long wait`, `manual setup`, `third-party approval` or `admin tool` for tests that can be automated but cost a lot to set up. They lower the score less (−15).

A repository saved under **Run Settings** before Project Context existed is shown in **Repositories** with a **From Run Settings** badge; syncing it links it.

---

## The Automation Brief

For each selected test case, the brief has its steps and expected results, preconditions, manual run history, score and reasons. It also names the test repository, detected from the project's GitHub CI runs, with a few existing spec files as examples. If no repository is detected, you can type one. **Team Coding Conventions** from Run Settings are optional and included when filled; IDE agents and the MCP server read conventions from the repository itself.

The brief is built for review meetings. Each case opens with its key, full title, score, folder path, severity, manual runs and failures, then a **Feasibility** card with a deterministic verdict: **Likely Not Automatable** (marked not automatable or a hardware keyword), **High Effort / Cost** (a high-cost keyword) or **Good Candidate**, with the reasons. Test Managers can **Mark Not Automatable** (reason optional) or **Keep** right there. Description, preconditions and steps follow as separate cards; **Copy Prompt for IDE Agent**, **Use with MCP**, **Show the prompt** and **Matched Project Context** are in the bar at the bottom.

When the project has a [Project Context](#project-context), the brief adds only what matches the selected cases: the matching helpers of up to three repositories (an automation repository always gives its framework and test folders), up to five spec sections that share the most words with the cases, and the constraints they name. It is capped at 5,000 characters (about 1,250 tokens), so prompts stay short; **Matched Project Context** in the brief shows exactly what was added and its token estimate. The API returns it as `projectContext` with `estimatedContextTokens`.

---

## How a manual case becomes automated

A test is linked to a manual test case when it names the case key:

- in its title: `AG-TC-12: Sign in` or `signs in [@AG-TC-12]`;
- in a Playwright tag or annotation whose whole value is the key, such as `{ tag: '@AG-TC-12' }`. This needs `@agnox/playwright-reporter` 2.8.0 or later, or an Agnox Hosted run;
- in a JUnit or Allure tag or property whose whole value is the key.

Without a key, a test is linked when its full title (describe blocks included) is exactly the title of one manual test case, and no other test or test case has that title.

The test case keeps its key, title, steps, folder, history and test cycles. Its type changes to Automated, and the change is recorded in its history. This happens on the first reported run, or earlier when an agent calls `sync_test_cases`.

A skipped test, such as `test.fixme()`, does not change its manual test case. If several tests name the same key, the first one is linked and the others get test cases of their own.

---

## AI strategy (optional)

With an [AI key](./configuration) configured, **Generate AI strategy** appears next to the brief. It writes a longer document for the selected test cases: risk breakdown, architecture recommendations and spec scaffolds. You can add a product spec and repository details first. The spec text is sent to the model for that document only and is not saved.

If you don't enter a repository, Agnox uses the detected one and sends its top-level file list and `playwright.config` to your AI provider.

Saved strategies are under **History**.

---

## API

| Method | Path | Description |
|---|---|---|
| `GET` | `/api/v1/automation-planner/candidates` | Ranked manual test cases (API key) |
| `POST` | `/api/v1/automation-planner/brief` | Automation Brief (API key) |

`candidates` pages with `offset` (cases to skip, default 0) and `limit` (at most 100). Cases marked not automatable or in an excluded suite are left out; `includeExcluded=true` returns them with an `exclusion` (`source` `case` or `suite`, `reason`, `suite`). The response also has `notAutomatableCount` and `excludedSuites`.

The dashboard changes exclusions with:

| Method | Path | Body |
|---|---|---|
| `POST` / `DELETE` | `/api/ai/automation-planner/not-automatable` | `{ projectId, testCaseIds, reason? }`: mark (at most 500) / restore |
| `POST` / `DELETE` | `/api/ai/automation-planner/excluded-suites` | `{ projectId, suite }`: exclude / include a suite or folder path |
| `GET` | `/api/ai/automation-planner/automated?projectId=` | The project's automated test cases (any role) |

They need the Automation Planner plan capability, the feature flag on, and a Test Manager role.

The Project Context (dashboard, JWT; reads for every role, writes for Test Managers):

| Method | Path | Body |
|---|---|---|
| `GET` | `/api/automation-planner/context?projectId=` | The project's repositories, specs, keywords and `aiMode` |
| `PUT` | `/api/automation-planner/context` | `{ projectId, nonAutomatableRules?: { keywords, note? }, highCostRules?: { keywords, note? }, aiMode? }` |
| `POST` | `/api/automation-planner/context/repos` | `{ projectId, repoFullName, branch?, role, note? }` |
| `DELETE` | `/api/automation-planner/context/repos/:repoId?projectId=` | Unlink a repository |
| `POST` | `/api/automation-planner/context/repos/:repoId/sync` | `{ projectId }`: rebuild the digest (`502` with `lastSyncError` when GitHub cannot be read) |
| `POST` | `/api/automation-planner/context/specs` | `{ projectId, title, category, content }` |
| `PUT` / `DELETE` | `/api/automation-planner/context/specs/:specId` | Edit `{ projectId, title?, category?, content? }` / delete (`?projectId=`) |

`aiMode` is stored for a future AI-assisted mode; ranking is always deterministic today. **Self-hosted:** run `migrations/062-project-planner-contexts.ts` (the producer creates the same index at startup).

See the [Public API](../api-reference/public-api-v1.md#automation-planner). Both work with any API key role, and only within your organization. They and the MCP tools do not depend on the feature flag, which controls the dashboard page.

---

## Related

- [The Agentic QA Workflow →](../playbooks/agentic-qa-workflow-mcp.md)
- [MCP Server →](../developer-tools/mcp-server.md)
- [AI Configuration & BYOK →](./configuration)
