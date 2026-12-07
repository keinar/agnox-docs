---
id: plans-and-features
title: Plans & Features
sidebar_position: 5
description: What each Agnox plan includes — Free, Starter, Team and Business — with run quotas, execution modes, the MCP server, quarantine, the Release Readiness Gate, issue trackers and the Automation Planner.
---

# Plans & Features

Every plan includes everything in the plans below it. Limits and features are enforced by the Agnox backend on every request, not only hidden in the dashboard; see [How plan features are enforced](#how-plan-features-are-enforced).

:::tip Early Access: Starter for the first 50 organizations
The first **50 new organizations** automatically receive the **Starter** plan instead of Free, including full **Agnox MCP server** access, Agnox Hosted and Hybrid execution, Quarantine & Release Readiness Gate, and the issue trackers.
:::

---

## Plan comparison

| | **Free** | **Starter** | **Team** | **Business** |
|---|---|---|---|---|
| **Price** | $0/mo | $39/mo | $99/mo | $249/mo |
| **Projects** | 1 | 3 | Unlimited | Unlimited |
| **Team members** | 3 | 5 | 20 | 100 |
| **External CI runs / month** | 250 | 1,500 | 5,000 | 20,000 |
| **Hosted runs / month** | — | 75 | 250 | 800 |
| **Concurrent hosted runs** | — | 2 | 4 | 8 |
| **Storage** | 1 GB | 5 GB | 15 GB | 50 GB |
| **History retention** | 7 days | 14 days | 30 days | 90 days |
| **Support** | Community | Email | Email | Priority |
| **Execution modes** | | | | |
| External CI (reporter, `agnox report upload`) | ✅ | ✅ | ✅ | ✅ |
| Agnox Hosted | — | ✅ | ✅ | ✅ |
| Hybrid (External CI + Agnox Hosted) | — | ✅ | ✅ | ✅ |
| **Quality management** | | | | |
| Test cases, test cycles, import / export | ✅ | ✅ | ✅ | ✅ |
| Stability insights (grades, flaky list) | ✅ | ✅ | ✅ | ✅ |
| Quarantine (manual and automatic) | — | ✅ | ✅ | ✅ |
| Quarantine soft-fail in the reporter | — | ✅ | ✅ | ✅ |
| Release Readiness Gate (Dashboard, `agnox gate check`) | — | ✅ | ✅ | ✅ |
| **AI coding agents & API** | | | | |
| Agnox MCP server | — | ✅ | ✅ | ✅ |
| Public API v1 | — | ✅ | ✅ | ✅ |
| PR Test Auditor (`agnox audit pr`, `audit_pr_tests`) | ✅ | ✅ | ✅ | ✅ |
| **AI features** | | | | |
| AI features with your own AI key (BYOK) | ✅ | ✅ | ✅ | ✅ |
| Smart PR Routing | — | ✅ | ✅ | ✅ |
| Automation Planner | — | — | ✅ | ✅ |
| **Integrations & administration** | | | | |
| Issue trackers (Jira, Linear, Monday.com) | — | ✅ | ✅ | ✅ |
| Audit logs | — | — | — | ✅ |

**Enterprise** (custom pricing) adds single sign-on (SSO), unlimited runs, projects, members and concurrency, custom storage and retention, and dedicated 24/7 support. Contact the Agnox team for details.

### Notes

- **Hosted vs. External CI runs.** A *hosted run* executes your test image in an Agnox container (dashboard, CI trigger, PR webhook, schedules, test cycles). An *External CI run* is reported by `@agnox/playwright-reporter` or `agnox report upload` from your own pipeline or machine. Each has its own monthly counter; both reset on the first day of the month, and deleting a run does not give its slot back.
- **Concurrent runs.** Hosted runs above your plan's concurrency stay queued (`PENDING`) and start as earlier ones finish.
- **History retention.** Runs older than your plan's retention, and runs you delete, are removed by a daily cleanup together with their reports, screenshots, videos and traces.
- **AI.** Every plan includes the AI features and every model tier, running on your organization's own provider API key (BYOK), added in **Settings → AI Models**. AI stays off until a key is configured, and each feature has its own switch in **Settings → Features**. Smart PR Routing and the Automation Planner also need their plan.
- **API keys on Free.** API keys work on every plan for `@agnox/playwright-reporter` and `agnox report upload`. The rest of the Public API (`/api/v1`) and the MCP server need Starter. The MCP tool `audit_pr_tests` and `agnox audit pr` read your local repository and work without an API key.
- **Soft-fail.** The reporter exits your CI job green only when every failed test is actively quarantined in Agnox, so it applies on plans that include Quarantine. See [Quarantine soft-fail](../integrations/playwright-reporter#quarantine-soft-fail).

---

## Where each capability lives

| Capability | Lowest plan | Where to find it |
|---|---|---|
| External CI | Free | Onboarding execution mode; [Playwright Reporter](../integrations/playwright-reporter), [Report ingestion](../integrations/report-ingestion) |
| Agnox Hosted and Hybrid execution | Starter | Onboarding execution mode; [Execution Modes](../core-features/execution-modes) |
| Quarantine & soft-fail | Starter | **Stability** page and per-project auto-quarantine in **Settings → Run Settings**; [Stability & Quarantine](../core-features/stability-and-quarantine) |
| Release Readiness Gate | Starter | **Dashboard**, `agnox gate check`, MCP `get_release_readiness`; [Release Readiness Gate](../guides/release-readiness-gate) |
| Agnox MCP server | Starter | `npx -y @agnox/mcp-server@latest setup`; [MCP Server](../developer-tools/mcp-server) |
| Issue trackers | Starter | **Settings → Connectors**; [Integrations](../integrations/overview) |
| Smart PR Routing | Starter | **Settings → Features** |
| Automation Planner | Team | **Settings → Features → AI Features**, then the **Automation Planner** page |
| Audit logs | Business | **Settings → Organization → Security & compliance** (admins) |
| SSO | Enterprise | Set up with the Agnox team |

---

## How plan features are enforced

- **Plan first, then your switch.** A feature works only when your plan includes it **and** it is switched on for your organization (Test Cases, Test Cycles and the AI features in **Settings → Features**; External CI / Agnox Hosted from onboarding). Switching a feature on never unlocks one your plan does not include.
- **Locked features stay visible.** The dashboard shows a badge such as *Available on Starter* on locked pages and controls, with a link to **Billing & Plans**.
- **API answer.** A request for a capability your plan does not include returns `403` with `code: "ENTITLEMENT_REQUIRED"`, the `feature` and the `requiredPlan`. A module your admin switched off returns `403` with `code: "FEATURE_DISABLED"`. See [Organizations API](../api-reference/organizations.md#plan-entitlements).
- **After a downgrade** your data is kept: saved integrations can still be viewed and removed, quarantined tests stay quarantined, and switches that need the old plan can be turned off but not on.

To upgrade, manage your subscription or read about usage alerts, see [Team, Billing & API Keys](../core-features/organization.md#billing--plans).
