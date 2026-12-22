---
id: auto-bug
title: Auto-Bug Generator
sidebar_position: 2
---
 
# Auto-Bug Generator

Automatically generate a structured, Jira-ready bug report from a failed execution's logs — with a single click.

> **Requires:** `autoBugGeneration` feature flag enabled in **Settings → Features**.

---

## How It Works

1. Open any **FAILED** or **ERROR** execution in the Investigation Hub drawer.
2. Click **Auto Bug** (Sparkles icon) at the top of the drawer.
3. Agnox gathers the run's evidence: its error output (up to 5,000 characters), its log (up to 80,000 characters) and the run's failed tests. Secrets are redacted first. A longer log keeps its first 1,000 characters and its end, where errors concentrate, with a `[TRUNCATED: N chars]` marker where it was cut.
4. One AI call generates a structured report:
   - **Title** — concise bug title
   - **Steps to Reproduce** — ordered list
   - **Expected Behavior** and **Actual Behavior**
   - **Severity** — `critical` / `high` / `medium` / `low`
   - **Code Patches** — file path + suggested fix snippet (where detectable)
5. Review and edit any field in the **Auto Bug** modal before submitting.
6. Click **Submit to Jira** to pre-fill the Jira ticket creation modal with the finalized content, or click **Submit to Linear** to open the Linear issue creation modal pre-filled with the AI-generated report (requires Linear integration enabled in **Settings → Connectors**).

---

## Reuse of Diagnoses

The report reuses the [Root Cause Analysis](./root-cause-analysis) diagnoses already cached for the run's failed tests, so those tests cost no new analysis. The model diagnoses at most 5 more failed tests in the same call. Those shorter diagnoses are not cached, so a later **Ask AI** on such a test runs its own analysis.

Reports follow the same rules as Root Cause Analysis: a suggested fix or patch that would change what a test checks, or that doesn't say what it changes, is [replaced or left out](./root-cause-analysis#when-the-suggested-fix-is-replaced). While a failed test of the run is a suspected regression, only product changes are suggested as patches. When something was left out, the analysis text starts with a note. Review the report before you create a ticket.

All evidence is passed to the model as clearly marked data, never as instructions.

---

## Related

- [Root Cause Analysis →](./root-cause-analysis)
- [AI Configuration & BYOK →](./configuration)
- [Flakiness Detective →](./flakiness-detective)
