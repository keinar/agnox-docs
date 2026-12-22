---
id: root-cause-analysis
title: Root Cause Analysis
sidebar_position: 1.5
description: How Agnox diagnoses a failed test, how it adds the failing test's code and recent changes from GitHub, and how Re-analyze refreshes a cached diagnosis.
---

# Root Cause Analysis (RCA)

Root Cause Analysis explains why a test failed and suggests a fix. Open a failed run, go to the **AI Analysis** tab of the Investigation Hub, and click **Ask AI** on a failed test.

> **Requires:** the `rootCauseAnalysis` feature flag in **Settings → Features**, and your organization's own AI provider key ([BYOK](./configuration)).

---

## How a Diagnosis Is Built

1. **Evidence.** Agnox collects the failed test's name, status, duration, retry, error message, run, group, environment, base URL and Docker image, plus the runtime context captured at the moment of failure: page URL and title, page errors, console errors, failed network requests and a page snapshot (capped). An [Adapter](../integrations/overview) gives the richest context. For GitHub runs, it also adds the [failing test's code and recent changes](#github-code-context).
2. **Cross-check.** For a stable test key, the service loads the linked case in the same project, including its description and the last eight steps with expected results. It looks up earlier non-local results of the same test (its last six are shown to the model, with passes on retry marked), filtering by environment and GitHub branch when available, and checks the repository. The stored signals described below accompany the evidence. A generated case or an earlier pass alone cannot prove intent.
3. **Diagnosis.** One call to your organization's AI model returns a **Root Cause**, a **Suggested Fix** and a category (product regression, test defect, environment, test data, flaky or inconclusive). The model is told to base its answer only on the data provided.
4. **Reconciliation.** Agnox compares that category with the stored signals, with fixed rules and no second AI call. See [Classification](#classification).

All of this data has secrets redacted first, and is passed to the model as clearly marked data, never as instructions.

The cache key includes the organization, project, run, test and failure. Repeating the request for the same failure in that run saves an AI call. A different run gets a fresh diagnosis even when the error text matches. A bug report can reuse a detailed diagnosis. Generating a bug report does not prefill Ask AI.

---

## Classification

The [Public API](../api-reference/public-api-v1.md#root-cause-analysis) and the MCP tool [`get_rca_analysis`](../developer-tools/mcp-server.md#tools) return the diagnosis together with a **classification** and the **evidence** behind it. It is decided by fixed rules in two steps: the stored signals give a verdict of their own, and that verdict is reconciled with the category of the AI diagnosis.

### Stored signals

| Signal | Points to |
|--------|----------------|
| `regressionSuspected`, or a failure streak of 3 or more runs after a pass | `likely_product_regression` |
| `branchRegressionSuspected`: fails on a feature branch while the base branch is clean | `likely_product_regression` |
| The error reports HTTP 502, 503 or 504, a refused connection or a DNS failure; or the test always fails in one environment and always passes in another | `likely_environment` |
| The error reports a missing fixture or test data | `likely_test_data` |
| The same test passed on a later attempt of the same run | `likely_flaky` |
| The failure cluster's correlation in the same project (with its `low` / `medium` / `high` confidence) | `likely_product_regression`, `likely_broken_test`, `likely_environment`, `likely_test_data` or `likely_flaky` |
| Auto-quarantined as flaky now, or [inconsistent results on comparable runs](../core-features/stability-and-quarantine.md#what-each-measurement-means) | `likely_flaky` |

When signals disagree, the strongest wins: product regression, then broken test, environment, test data, and flaky last. A test that looks like a regression is never reported as flaky. `evidence` lists every signal that fired, strongest first. With no signal, `evidence` is empty. A **stability grade** and a manual quarantine are not evidence: a D or F grade is a low pass rate, which a real bug lowers too.

Weaker facts never decide alone, but can support or contradict the AI diagnosis: the application revision changed since the last pass, the spec file changed, the failing line itself changed, the test passed before on exactly the same application and test revision, the error is about locating an element, or a request failed with 502, 503 or 504.

A changed spec file is not a changed assertion: another test in the file may be what changed. Agnox says separately whether the failing line changed, and says so in `missingEvidence` when the diff doesn't show it.

**History describes the past, not this failure.** Earlier flakiness explains a timeout or a missing element, with at most medium confidence. It doesn't explain a wrong value, which is also what a regression looks like, unless the test passed before on the same application and test revision. A failure streak has high confidence only when the application revision is known to have changed and the spec file is not.

### What a written test case proves

| Source | What it can do |
|---|---|
| An **expected result** a person wrote for a step | Support a diagnosis, once the AI quotes the sentence it relies on |
| The title or description of that test case | Add to other evidence, never decide |
| A test case generated from the test, earlier runs, earlier code | Nothing: they show what the test or product did, not what it should do |
| An approved change of behavior | Agnox has no record of approvals |

Agnox never compares a value with the text of a test case: *"must never be 95"* and *"was 95 until May"* contain 95 too. The AI reads the text in the same call, and Agnox checks that the quoted sentence is really there. It can't check that the sentence was understood, so this evidence alone gives low confidence, never high, and is marked *not verified*.

### Reconciliation with the AI diagnosis

| Stored signals | AI diagnosis | Result |
|---|---|---|
| Name a cause | Names the same cause | That classification. Agreement can raise the confidence only as far as the evidence allows: the AI has seen the same signals |
| None | Names a cause that at least one weaker fact supports | The AI's cause, with low or medium confidence |
| None | Names a cause nothing supports | `unknown` |
| Product regression | Flaky, test defect or test data | Stays `likely_product_regression`, reported as a conflict. Exception: when the application is known to be unchanged and the spec file changed, a test defect stands if the failing line changed, and the result is `unknown` if that isn't known |
| Flaky, from history only | Product regression, supported by a fact | `likely_product_regression`: a flaky test can still catch a real bug |
| Any other disagreement | | Low confidence or `unknown`, reported as a conflict |

The API and the MCP tool return the details in `diagnosis`: `category` (the AI's), `agreement` (`agrees`, `conflicts`, `model_only`, `rules_only`, `none`), `confidence`, `supportingEvidence`, `conflictingEvidence`, `missingEvidence`, `recommendedAction`, `preserveAssertion`, `humanReviewRecommended` and `fixWithheld`.

- `preserveAssertion` is always `true`. No diagnosis permits changing an expected value: when it looks outdated, the feature's owner confirms the new one first.
- `rootCause` keeps the AI's explanation. When the classification doesn't follow it, it starts with *Inconclusive* and says why.
- An application change isn't an approved requirement change, an earlier pass doesn't prove intent, and a test case generated from the test isn't a requirement. Agnox has no release policy or approval record to check, and says so in `missingEvidence`.
- The rules run again each time a saved diagnosis is read, so it follows signals that arrived later. Diagnoses saved before categories existed are matched by the label their text starts with; without one, the stored signals decide.

### When the suggested fix is replaced

The AI states what its fix changes (the product, how the test reaches its check, data, the environment, nothing yet, or the check itself) and whether it would change, loosen or bypass the check. `suggestedFix` is the AI's own text only when that is safe and fits the classification. Otherwise it's a fixed text with the next safe step, and `fixWithheld` says why:

| `fixWithheld` | Meaning |
|---|---|
| `null` | `suggestedFix` is the AI's suggestion |
| `changes_assertion` | It would change what the test checks |
| `target_unknown` | It doesn't say what it changes. This includes every diagnosis saved before this rule; **Re-analyze** gets a specific one |
| `unsupported_conclusion` | It rests on a cause the stored evidence doesn't support |
| `target_mismatch` | It repairs something other than the likely cause |

When the cause is `unknown`, the text lists what to find out next. The same rule covers saved diagnoses in the API, MCP and dashboard, and [bug reports](./auto-bug). The AI can still describe its fix wrongly, so review a suggestion before you apply it.

### How old an answer is

`provenance` has `generatedAt` (when the AI answered: `rootCause` and `sourceContext` are as of then), `evaluatedAt` (when the classification and advice were decided: this request) and `changedSinceGenerated`: `linked_test_case` when the test case was edited since, `classification` when the result is different now, `null` for diagnoses too old to know.

The dashboard's **AI Analysis** tab shows the diagnosis, with a note when the stored evidence doesn't confirm it.

---

## GitHub Code Context

When your organization has connected the GitHub App or a GitHub token, RCA also reads the failing test's code and what changed since it last passed. That lets it tell a product bug from an outdated locator from a flaky test.

### Requirements

- Read access to the test repository, either:
  - the **GitHub App** under **Settings → Connectors → GitHub App**, installed on the repository's owner with the repository among its **Selected repositories**. Agnox uses a short-lived token limited to that repository with **Contents: Read**. It's tried first.
  - a GitHub token under **Settings → Connectors → CI Providers → GitHub**, with **Contents: read** access. It's the same token Agnox uses for pull request integration.

  When one of them can't read the repository (an expired token, a repository the App wasn't granted), the other is tried.
- A run that came from GitHub, with its repository and commit or branch:
  - **External CI** runs reported by `@agnox/playwright-reporter` on GitHub Actions.
  - **Agnox Hosted** runs triggered by the GitHub Smart PR Routing webhook, or by `POST /api/ci/trigger` with `ciContext.source: "github"`.

Runs from GitLab, Azure DevOps or Bitbucket, and hosted runs started manually or by a schedule, are analyzed without GitHub context.

### What Agnox reads

| Part | Detail |
|------|--------|
| **Test snippet** | About **70 lines** around the failing line, read at the run's commit (falling back to its branch, then the default branch). The failing line is marked. It comes from the reporter's error location (2.6.1+), else from `file:line` in the error text, else from the line that declares the test. |
| **Diff summary** | What changed between the last **passing** run on the same project and branch and the failing commit. The failing test's file comes first, then related files, then source files by size of change. Lockfiles, assets and build output come last. |

### Limits and safety

- **Strict budget.** The diff is capped at 3,000 characters and the snippet at 4,500, and together they never exceed **7,500 characters (about 1,900 tokens)**. Over budget, the diff is trimmed first.
- **Org-scoped cache.** GitHub responses are cached in Redis under keys that include your organization: 24 hours for commit SHAs, 10 minutes for branch references and for "not found" results. Another organization can never read your cached code.
- **Never blocks RCA.** If GitHub is slow (each request has a 4-second limit, 6 seconds overall), returns an error, hits its rate limit, or doesn't have the commit yet (for example, a local commit you haven't pushed), RCA still runs, just without code context.
- **Redacted before it's saved.** The code, diffs and test case text returned as `sourceContext` pass the same redaction as the AI input (secrets always, personal data when your organization or the run asks for it) before they are saved, and again when they are returned. If your secret values can't be read, no source context is saved or returned. Code is cut only between words or lines, so a secret is never cut into a part that redaction can't recognize. The AI's own text is redacted too.
- **Your project only.** History, linked cases and cluster results come from the run's own project.
- **Data, not instructions.** The code is passed to the model as clearly marked data, with secrets redacted.
- **No tokens exposed.** Your GitHub token and the App's installation tokens are never logged, sent to the model or returned by the API. Installation tokens are cached encrypted until they expire.

### When there is no GitHub context

`contextUsed.githubSkippedReason` (in the API and the MCP `get_rca_analysis` tool) says why the test code is missing:

| Reason | Meaning |
|--------|---------|
| `no_ci_context` | The run didn't come from GitHub CI (a local, manual, scheduled or GitLab/Azure/Bitbucket run). |
| `missing_file_path` | The test result has no spec file. |
| `no_credentials` | Neither the GitHub App nor a GitHub token is connected. |
| `repo_access_denied` | The App or the token can't read the repository: it was refused (`401`/`403`), the App is installed on another account or suspended, or the repository isn't selected. |
| `source_not_found` | The file, the commit (not pushed yet?) or the failing line wasn't found. |
| `rate_limited` | GitHub's rate limit was reached. Try **Re-analyze** later. |
| `github_unavailable` | GitHub didn't answer in time or failed. |

### Separate application repository

Set **App Repo** in the project run settings. Agnox reads it with the organization's **GitHub App** (**Settings → Connectors → GitHub App**) when the App is installed on the repository's owner and that repository is selected: a short-lived token limited to that repository with **Contents: Read**. Otherwise, or when the App cannot read it, Agnox uses the saved GitHub token, and back again when that token is missing or expired. On GitHub CI runs, send the full 40-character commit SHA of the deployed application as reporter metadata, for example `metadata: { applicationRevision: process.env.DEPLOYED_SHA }`. Use the actual deployed revision. The test runner SHA may belong to a different repository.

Agnox compares the pinned application revision to the most recent matching pass in the history window when both have distinct revisions. If the earlier revision is missing, a single commit patch supplies a lead only. A comparison can span multiple commits. Neither proves that a change was approved. A matching revision skips the application lookup. Without a configured repository, a valid revision and read access, the model works with the remaining evidence. External links never select the repository.

The application summary adds at most 3,600 characters to the provider input, and case, history and signal data together add at most 6,000. The GitHub badge shows the application revision when its change was included.

### The `GitHub context` badge

When code context was used, the diagnosis shows a **GitHub context** badge with the file, the commit it was read at, and the commit the diff starts from, for example `tests/checkout.spec.ts @ 3f2a9c1 · diff since 8b41d07`. It shows only file paths and commit SHAs. The badge also appears on saved diagnoses.

### Response time

A new diagnosis is one model call, retried only when the provider fails or doesn't answer within 60 seconds. RCA asks the model for a short, low-depth reasoning pass: on Gemini models the reasoning depth is always set (`thinkingLevel`, or a capped `thinkingBudget` on Gemini 2.5) instead of left to the model, which is meant to keep answers inside that limit. A cached diagnosis makes no AI or GitHub call.

The API returns `performance` with each diagnosis, in milliseconds, so you can see where the time went. `generation` keeps the timing of the original analysis when the answer comes from the cache; it's `null` for diagnoses saved before timing existed.

| Field | Meaning |
|---|---|
| `cacheHit`, `totalMs` | Whether this request was answered from the cache, and how long it took |
| `cacheLookupMs`, `evidenceCollectionMs` | Finding the saved diagnosis and reading the stored signals again |
| `generation.evidenceCollectionMs` | Database evidence, including `applicationFetchMs` (the application change) |
| `generation.githubFetchMs` | Test code and diff. Runs in parallel with the evidence: don't add them up, use `contextWallMs` |
| `generation.llmWallTimeMs` | The whole AI call: every attempt, wait, fallback and repair |
| `generation.providerAttempts`, `fallbackCount`, `repaired` | How many calls the provider got, how often another model took over, and whether the answer had to be repaired |

---

## Re-analyze

Once a diagnosis exists, the button changes to **Re-analyze**. Re-analyze skips the cached diagnosis (`forceRefresh: true`), reads GitHub context again, runs the model again, and replaces the cached and saved diagnosis.

Use it after connecting GitHub, after pushing a fix, or whenever a diagnosis seems out of date. The first **Ask AI** on a failure still uses the cache.

API: `POST /api/executions/:executionId/analyze` with `{ "testName": "<full test title, exactly as stored>", "testId": "<id of the test in the run>", "forceRefresh": true }`. `testId` is optional; without it, a title that several failed tests share (such as one test in two browser projects) is answered with `409`. The older `refresh: true` still works as an alias. The legacy form `POST /api/executions/:executionId/tests/:testName/analyze` (URL-encoded title in the path) still works for titles up to 512 characters; longer titles are refused with `414 URI Too Long`, so send the title in the body. **Suggest locator fix** works the same way: `POST /api/executions/:executionId/locator-suggestions` with `{ "testName": "…", "refresh": true }` (legacy: `POST /api/executions/:executionId/tests/:testName/locator-suggestions`).

---

## Related

- [Stability & Safe Auto-Quarantine →](../core-features/stability-and-quarantine)
- [AI Configuration & BYOK →](./configuration)
- [Running & Managing Executions →](../core-features/executions)
- [Security & Data Storage →](../getting-started/security-and-data-storage)
