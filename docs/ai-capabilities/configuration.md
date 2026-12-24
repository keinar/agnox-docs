---
id: configuration
title: AI Configuration & BYOK
sidebar_position: 1
---

# AI Configuration & BYOK

The AI Quality Orchestrator is a suite of opt-in AI features powered by **your own LLM provider key**. This page explains the BYOK model, how to configure your provider, and how to enable each feature.

> **BYOK-only:** Agnox runs every AI request on **your organization's own API key**. Until an admin saves a key for the active provider in **Settings → AI Models**, all AI features are disabled and their buttons are hidden across the dashboard. There is no platform-provided fallback key.

### Why BYOK?

- **Zero markup** — AI usage is billed by your provider (Google, OpenAI or Anthropic) directly at their prices. Agnox adds no AI surcharge, and AI features are available on **every plan** (Smart PR Routing needs Starter and the Automation Planner needs Team, because they build on those plans' capabilities).
- **Encrypted at rest** — keys are encrypted with **AES-256-GCM** and are never shown again, logged, or returned by the API.
- **Your choice of model** — pick a provider and a model per capability tier: **Fast**, **Balanced**, **Deep reasoning**.

---

## AI Capabilities at a Glance

| Capability | What it does | Docs |
|------------|-------------|------|
| **Root Cause Analysis** | Explains why a run failed, clusters related failures and suggests locator fixes, with optional GitHub code context | [Root Cause Analysis →](./root-cause-analysis) |
| **Auto-Bug Generation** | Drafts a ready-to-file bug report (Jira or Linear) from a failed run | [Auto-Bug →](./auto-bug) |
| **Flakiness Detective** | Scores test stability and diagnoses flaky tests | [Flakiness Detective →](./flakiness-detective) |
| **Smart PR Routing** | Runs only the tests affected by a PR | [Smart PR Routing →](./pr-routing) |
| **Spec-to-Test** | Turns a requirements document into test cases | [Spec-to-Test →](./spec-to-test) |
| **Automation Planner** | Ranks manual tests for automation and builds a brief for your coding agent (no AI key needed); optional AI strategy | [Automation Planner →](./automation-planner) |
| **Smart Test Optimizer** | Deduplicates and improves manual test cases | [Test Optimizer →](./test-optimizer) |
| **Quality Chatbot** | Answers questions about your test data in plain language | [Quality Chatbot →](./chatbot) |

---

## Enabling AI Features

All AI features are **off by default** (opt-in model). Enable them individually in **Settings → Features** under the "AI Features" section. Apart from the Automation Planner, which needs no key, a feature is usable only when its flag is on **and** the organization has an API key for its active provider; Settings → Features shows an "AI features are inactive" notice while no key is configured.

| Feature | Feature Flag | Where to Use |
|---------|-------------|--------------|
| Root Cause Analysis | `rootCauseAnalysis` | Execution drawer (failed runs), Failure Clusters on the Stability page |
| Auto-Bug Generator | `autoBugGeneration` | Failed tests in the Investigation Hub drawer |
| Flakiness Detective | `flakinessDetective` | AI analysis on the Stability page (the page itself is always available) |
| Smart Test Optimizer | `testOptimizer` | Bulk Actions bar in Test Cases |
| Smart PR Routing | `prRouting` | Run Settings toggle; push webhook, `POST /api/v1/smart-pr`, `agnox smart-pr`, `trigger_smart_pr` MCP tool |
| Quality Chatbot | `qualityChatbot` | Ask AI (sidebar) |
| Spec-to-Test Generation | `specToTest` | "Import from Spec" button in Test Cases |
| **Automation Planner** | `automationPlanner` | Automation Planner (sidebar) |

---

## Configuring AI — BYOK (Settings → AI Models)

AI features use **your own provider API key (Bring Your Own Key)**. Settings → AI Models is always visible to admins, even while AI is disabled:

1. Go to **Settings → AI Models**.
2. In the **Bring Your Own Key** table, paste the API key for your provider (Google Gemini, OpenAI or Anthropic) and click **Save Key**. Each row shows **"Configured"** (green) or **"Not configured"**.
   - If the active provider has no key yet, saving a key for another provider **switches the active provider to it**, so one step enables AI.
   - AI entry points (Ask AI, drawer AI actions, AI test generation, stability analysis) appear immediately — no reload needed.
3. Optionally choose the **AI Provider** and a model per **tier**:
   - **Fast** — PR test routing, log triage, chat queries
   - **Balanced** — failure analysis, flaky-test diagnosis, test generation
   - **Deep reasoning** — automation planning, multi-failure correlation

   Each tier sets the model's reasoning depth: low on **Fast**, medium on **Balanced**, high on **Deep reasoning** (failure analysis asks for low). On Gemini this is always sent as `thinkingLevel` (or a capped `thinkingBudget` on Gemini 2.5), so reasoning never runs unbounded.

   Your key unlocks **every tier of its provider, including Deep reasoning, on every plan**. The model list shows the models currently supported for your provider.
   - A model saved earlier that is now a previous generation, retired by its provider, or no longer offered stays selected with a **Legacy** badge. For a retired model, a note says which current model its calls run on. Pick a current model to replace it; Legacy models are not offered for new selections.
   - Only the listed models can be chosen: custom or fine-tuned model IDs are not supported.
4. To rotate a key, paste a new one; to remove it, click **Remove**. Removing the key of the active provider disables AI features again.

When no key is configured, AI endpoints answer **`403`** with `{ success: false, code: "AI_NOT_CONFIGURED" }`, and **Smart PR Routing** simply runs all tests without calling a model. Read-only AI views (report history, failure cluster counts, chat history) stay available.

### Recommended models (December 2026)

| Provider | Fast | Balanced | Deep reasoning | Also offered |
|----------|------|----------|----------------|--------------|
| Google Gemini | Gemini 3.5 Flash-Lite (`gemini-3.5-flash-lite`) | Gemini 3.8 Flash (`gemini-3.8-flash`) | Gemini 4 Carbon (`gemini-4-carbon`) | Gemini 4 Neon, Gemini 3.1 Pro (Preview) |
| OpenAI | GPT-6 Luna (`gpt-6-luna`) | GPT-6.2 Sol (`gpt-6.2-sol`) | GPT-6.3 Astra (`gpt-6.3-astra`) | GPT-6.1 Terra |
| Anthropic | Claude Haiku 5.5 (`claude-haiku-5-5`) | Claude Sonnet 5.6 (`claude-sonnet-5-6`) | Claude Opus 5.6 (`claude-opus-5-6`) | Claude Fable 5.2 |

Previous-generation models (Claude Sonnet 5.5, Opus 5.5, Sonnet 4.6 and Haiku 4.5; GPT-6.1 Sol and GPT-6 Astra) are still served for organizations that saved them, shown as **Legacy**. Retired models keep working for organizations that saved them: calls go to the replacement (Gemini 4 Argon → Gemini 4 Carbon, Gemini 2.5 Flash → Gemini 3.5 Flash-Lite, Gemini 2.5 Pro → Gemini 3.8 Flash, GPT-4o and GPT-4o Mini → GPT-6 Luna).

### BYOK Provider Reference

| Setting | Options | Description |
|---------|---------|-------------|
| **AI Provider** | Gemini, OpenAI, Anthropic | The provider every AI call goes to (needs a key) |
| **Tier models** | Registry models of the provider | Per-tier override of the default model (Fast / Balanced / Deep) |
| **Cross-provider fallback** | On / Off | When on, a failing call may retry on another provider **you have a key for** |
| **BYOK — Gemini** | Required to use Gemini | Your Google AI Studio or Vertex AI key |
| **BYOK — OpenAI** | Required to use OpenAI | Your OpenAI API key |
| **BYOK — Anthropic** | Required to use Anthropic | Your Anthropic Console key |

> **Security:** Keys are encrypted at rest using **AES-256-GCM** before they are stored. Plaintext keys are never stored, logged, or returned by any API response — the API only reports whether a key exists. A key is decrypted only at the moment of an AI call made on your behalf.

---

## Keeping AI Output Grounded

Every AI call gets its logs, documents and page snapshots with secrets redacted, and as clearly marked data that the model is told never to follow as instructions.

- **[Root Cause Analysis](./root-cause-analysis)** makes one call per failed test, told to base its answer only on the data provided. Its classification (product regression, broken test, flaky and so on) comes from rules, not from the model.
- **[Auto-Bug Generator](./auto-bug)** makes one call per report and reuses cached Root Cause Analysis diagnoses.
- **[Spec-to-Test Generation](./spec-to-test)** adds a separate **Critic** stage: it reviews the generated drafts against the spec's requirements and your existing tests, and drops any draft that matches no requirement, duplicates an existing test, or asserts behavior the spec doesn't describe.

The **Automation Planner** ranks test cases and builds briefs without AI. Only its optional AI strategy calls your provider, with the test cases you selected.

---

## Related

- [Auto-Bug Generator →](./auto-bug)
- [Flakiness Detective →](./flakiness-detective)
- [Smart Test Optimizer →](./test-optimizer)
- [Smart PR Routing →](./pr-routing)
- [Quality Chatbot →](./chatbot)
- [Spec-to-Test Generation →](./spec-to-test)
- [Automation Planner →](./automation-planner)
