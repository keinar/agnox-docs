---
id: intro
title: What is Agnox?
sidebar_position: 1
---

# What is Agnox?

**Agnox** is the **continuous test context layer** for engineering teams. It connects manual QA, CI execution and the developer — or the AI coding agent — inside the IDE around a single test case ID (`AG-TC-12`).

When the nightly run goes red, you don't have to dig through Allure reports, videos and traces. Ask your coding agent in the IDE: through the [Agnox MCP server](../developer-tools/mcp-server) it pulls the test's history and the CI failure context, checks the product code, separates real bugs from outdated tests, and offers to fix the tests that drifted. A likely product regression is reported with its evidence, never skipped or quarantined to turn the run green.

```bash
npx -y @agnox/mcp-server@latest setup
```

## The Problem Agnox Solves

Modern QA teams face fragmented tooling: CI logs in GitHub Actions, manual test plans in spreadsheets, bug reports in Jira, and flakiness data scattered across dashboards. Agnox centralizes the entire quality operation in one place.

## Two Ways to Run Tests

Agnox supports two integration modes — choose the one that fits your workflow:

| | **Agnox Hosted** | **External CI (Passive Reporter)** |
|---|---|---|
| **How it works** | Agnox provisions a Docker container and executes your tests | Your CI pipeline runs tests; a lightweight reporter streams results to Agnox in real time |
| **Requires Docker image** | Yes — push your image to Docker Hub | No — works with any existing Playwright setup |
| **Best for** | Full isolation, multi-framework, scheduled runs | Teams already running Playwright in GitHub Actions, GitLab CI, or locally |

> **Which one fits your team?** [Agnox Hosted →](../integrations/agnox-hosted) compares the two models side by side and shows how to use both together.

> **Not using Playwright?** Any framework that writes **JUnit XML** or **Allure results** (Maestro, Pytest, Selenium, WebdriverIO, Jest, JUnit/TestNG…) reports as External CI with `agnox report upload`. See [JUnit XML & Allure Report Ingestion →](../integrations/report-ingestion).

## Official Framework SDKs

For teams using the External CI path, Agnox provides **official Adapters** for each major testing framework. Installing an Adapter is a single configuration-level change — **no individual test files are modified**.

Adapters automatically capture **Runtime Context at the exact moment of failure**: the current page URL, console errors, failed network requests, and a DOM snapshot. This structured data feeds directly into the AI Root Cause Analysis engine, delivering significantly more accurate diagnostics than log parsing alone. Agnox Hosted runs keep the same context when the tests in your image use the Playwright Adapter's `test` and `expect`, and secrets are redacted from it before storage on both paths.

See the [Integrations Overview →](../integrations/overview) for a full comparison of AI RCA quality with and without an Adapter, and for the list of available packages.

## Platform Highlights

### Investigation Hub
Triage failures instantly with a real-time streaming terminal and visual artifact gallery. Drill into screenshots, traces, and logs from a single unified interface — and let AI surface the root cause automatically.

### Quality Hub
Build a living manual test repository with suite-grouped test cases. Generate structured test steps in seconds with AI, then combine manual and automated items into **Hybrid Test Cycles**.

### AI Quality Orchestrator
Opt-in AI features that work across your quality data, running on **your organization's own LLM API key** (Gemini, OpenAI or Anthropic — added in **Settings → AI Models**). Until a key is configured, AI features are hidden:
- **Auto-Bug Generator** — structured bug reports from failed logs, submittable to Jira, Linear, or Monday.com
- **Flakiness Detective** — stability analysis and actionable recommendations
- **Smart Test Optimizer** — BDD conversion with duplicate detection
- **Smart PR Routing** — run only the tests that cover a change, with no GitHub token. Changes arrive from a push webhook, `POST /api/v1/smart-pr`, `agnox smart-pr` or the `trigger_smart_pr` MCP tool, with an optional dry run
- **Quality Chatbot** — natural-language queries over your test database
- **Spec-to-Test Generation** — upload a PDF, DOCX, or Markdown spec to auto-generate a test case library
- **Automation Planner** — ranks the manual tests worth automating (deterministic, no AI key needed), lets you exclude hardware or manual-only cases and whole suites, and hands an Automation Brief to your coding agent; an AI strategy document is optional
- **Failure correlation & locator healing** — classify recurring failure signatures across runs and get verified replacement locators for broken selectors

### Test Stability & Quarantine
Every result is linked to its test case by a stable test key, so Agnox grades stability across runs, auto-quarantines genuinely flaky tests (per project, opt-in) while consistent failures stay visible as likely regressions, and lets you quarantine or release a test by hand. Reporter runs whose only failures are quarantined pass the quality gate.

### Release Readiness Gate
A deterministic **Ready**, **Review Required** or **Blocked** verdict from your latest CI runs, with the evidence behind each check. Read it on the Dashboard, set the thresholds per project, and fail a pipeline with `agnox gate check`. See [Release Readiness Gate →](../guides/release-readiness-gate).

### PR Test Auditor
`agnox audit pr` reads a pull request's diff and flags focused tests, new skips, hard waits, forced clicks and weakened assertions in Playwright and Maestro tests, offline and without an API key. See [PR Test Auditor →](../guides/pr-test-auditor).

### AI Coding Agents (MCP)
The [Agnox MCP server](../developer-tools/mcp-server) gives Claude Code, GitHub Copilot, Cursor and Windsurf 16 tools to read failures, root causes, stability and release readiness, audit their own test changes, run Smart PR on local changes, send the Slack Pipeline Digest, and quarantine flaky tests. The same package ships the [`agnox` CLI](../developer-tools/cli).

### Enterprise Connectors
Create Jira, Linear, or Monday.com issues directly from failed tests. Receive real-time Slack and MS Teams notifications. Trigger runs from GitHub Actions, GitLab CI, Azure DevOps, Bitbucket, or any CI system. Send execution payloads to any endpoint via the generic outbound webhook.

## Navigation

The Agnox dashboard is organized as follows:

- **Dashboard** — Live execution feed with flat and grouped views
- **Test Cases** — Manual test case repository (Quality Hub)
- **Test Cycles** — Hybrid cycle management and execution player
- **Stability** — Stability reports and failure clusters (AI analysis needs an AI key)
- **Ask AI** — Quality Chatbot *(AI feature — shown when your org has an AI key)*
- **Automation Planner** — AI-driven automation strategy generator *(AI feature — shown when your org has an AI key)*
- **Settings** — Organization, team, billing, integrations, AI configuration

### Light / Dark Theme

Use the theme toggle in the top-right header. Your preference is saved in `localStorage` and applied on every subsequent visit.

### Getting Started Checklist

New users see a floating **Getting Started** widget in the bottom-right corner with an interactive 3-step checklist:

| Step | Action |
|------|--------|
| **Connect Docker Image** | Guided tour through Run Settings → first test execution → Investigation Hub |
| **Run Your First Test** | Resumes the tour at the execution step |
| **Explore Platform Features** | 5-step discovery tour covering Test Cases, Test Cycles, Team Members, and Env Variables |

You can reopen the checklist at any time via the rocket icon at the bottom of the sidebar.

## Next Steps

- [Quick Start →](./quick-start) — get your first test running in 5 minutes
- [Installation →](./installation) — sign up and configure your account
- [Plans & Features →](./plans-and-features) — what Free, Starter, Team and Business include
- [GitHub Actions & CI/CD →](../integrations/github-actions) — report runs, gate releases and audit pull requests from CI
