---
id: auto-bug
title: Auto-Bug Generator
sidebar_position: 2
---
 
# Auto-Bug Generator

Automatically generate a structured, tracker-ready bug report from one failed test — with a single click.

> **Requires:** `autoBugGeneration` feature flag enabled in **Settings → Features**.

---

## How It Works

1. Open a run in the Investigation Hub drawer and go to its **Tests** tab.
2. Click **Auto Bug** (Sparkles icon) on the failed test.
3. Agnox gathers that test's evidence: its error, spec file, attempts and the page context captured at failure. The run's log and its other failures are not sent. Secrets are redacted first.
4. One AI call generates a structured report:
   - **Title** — concise bug title
   - **Steps to Reproduce** — ordered list
   - **Expected Behavior** and **Actual Behavior**
   - **Severity** — `critical` / `high` / `medium` / `low`
   - **Code Patches** — file path + suggested fix snippet (where detectable)
5. Review and edit any field in the **Auto Bug** modal before submitting.
6. Click **Submit to Jira**, **Submit to Linear** or **Submit to Monday** to open that tracker's modal pre-filled with the report (the tracker must be connected in **Settings → Connectors**). The new bug is linked to the test and shows under **Test Cases → Bugs**.

---

## Reuse of Diagnoses

The report reuses the test's [Root Cause Analysis](./root-cause-analysis) diagnosis when one is cached. Otherwise the model diagnoses it in the same call; that shorter diagnosis is not cached, so a later **Ask AI** on the test runs its own analysis.

Through the API, `POST /api/ai/generate-bug-report` without a test (`testId`, `testKey` or `testName`) still reports a whole **FAILED** or **ERROR** run, from its error output, log and up to 5 undiagnosed failed tests.

Reports follow the same rules as Root Cause Analysis: a suggested fix or patch that would change what a test checks, or that doesn't say what it changes, is [replaced or left out](./root-cause-analysis#when-the-suggested-fix-is-replaced). While the test is a suspected regression, only product changes are suggested as patches. When something was left out, the analysis text starts with a note. Review the report before you create a ticket.

All evidence is passed to the model as clearly marked data, never as instructions.

---

## Related

- [Root Cause Analysis →](./root-cause-analysis)
- [AI Configuration & BYOK →](./configuration)
- [Flakiness Detective →](./flakiness-detective)
