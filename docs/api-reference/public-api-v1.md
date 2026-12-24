---
id: public-api-v1
title: Public API v1
sidebar_position: 6
---

# Public API v1

A stable API for integrations, scripts, the `agnox` CLI and the Agnox MCP server. Everything under `/api/v1` keeps its shape: fields are only ever added, and a breaking change ships as `/api/v2`.

## Plans

The public API and the MCP server are included from the **Starter** plan. On Free, an API key answers `403 ENTITLEMENT_REQUIRED` (`feature: "publicApiAndMcp"`) on every route except `POST /api/v1/reports` (`agnox report upload`), which is part of External CI. Some routes also need their own capability, whoever calls them:

| Routes | Needs |
|---|---|
| `/automation-planner/*` | `automationPlanner` (Team), and the Automation Planner switched on in Settings → Features |
| `/projects/:projectId/release-readiness*`, `POST /test-cases/quarantine` | `quarantineAndReleaseGate` (Starter) |
| `POST /executions` | `hostedExecution` (Starter) |
| `/test-cases*` (except `/test-cases/sync` and quarantine), `/test-cycles*` | The Test Cases / Test Cycles module switched on (`403 FEATURE_DISABLED` otherwise) |

## OpenAPI

| Format | URL |
|---|---|
| JSON | `https://api.agnox.dev/api/openapi.json` |
| YAML | `https://api.agnox.dev/api/openapi.yaml` |

The document is OpenAPI 3.1 and is generated from the same schemas that validate the routes, so it always matches the API. Import it into Postman, Insomnia or a client generator. Settings → My Profile → **API & integrations** links to both files.

## Authentication

Create an API key in **Settings → My Profile → API keys** and send it in the `x-api-key` header:

```bash
curl -H "x-api-key: $AGNOX_API_KEY" https://api.agnox.dev/api/v1/projects
```

`Authorization: Bearer <key>` also works. A key acts with the role of the person who created it, inside their organization:

| Role | Can |
|---|---|
| Viewer | Read everything below and export test cases |
| Developer, Admin | Also trigger runs, quarantine tests, sync and import test cases |

## Responses

Every response is `{ "success": true, "data": … }` or `{ "success": false, "error": "…", "code": "…" }`. Dates are ISO 8601 strings.

List endpoints take `limit` (1–100, default 25; larger values are clamped to 100) and `offset`, and return:

```json
{ "items": [], "total": 0, "limit": 25, "offset": 0, "hasMore": false }
```

| Status | `code` | Meaning |
|---|---|---|
| 400 | `INVALID_REQUEST` (or `UNKNOWN_FORMAT`, `INVALID_FILE`, `LIMIT_EXCEEDED`, `NOTHING_TO_IMPORT`, `INVALID_REPORT`, `EMPTY_REPORT`, `AMBIGUOUS_FORMAT`) | The request is not valid |
| 401 | | Missing, invalid or revoked key |
| 403 | `FORBIDDEN`, `ENTITLEMENT_REQUIRED`, `FEATURE_DISABLED`, `EXTERNAL_CI_DISABLED` | The key's role may not do this, the plan does not include the capability (the body names `feature` and `requiredPlan`), the feature is off for the organization, or a quota is reached |
| 404 | `NOT_FOUND`, `NOTHING_TO_EXPORT` | Not found in your organization (another organization's ids are always 404) |
| 409 | `CONFLICT`, `AMBIGUOUS_TEST` | The cycle cannot take the run; or a test title matches several failed tests of the run (the message lists their `testId`s) |
| 422 | `RUN_SETTINGS_MISSING` | Smart PR: the project has no run settings (Docker image) yet |
| 429 | | Rate limited |

## Rate limits

Limits are counted per organization, so every key in an organization shares one budget, in one-minute windows:

| Scope | Limit |
|---|---|
| All `/api/v1` endpoints | 100 requests per minute per organization |
| `POST /api/v1/executions` (trigger a run) | Also 10 per minute per organization |
| `POST /api/v1/smart-pr` (Smart PR run or dry run) | Also 10 per minute per organization |
| `POST /api/v1/digest` (Pipeline Digest or dry run) | Also 10 per minute per organization |
| `POST /api/v1/reports` (upload a report) | Also 100 per minute per organization, so each shard of a sharded CI run can upload its own report |
| Failed authentication (missing or invalid key) | 30 per minute per client IP address |

Responses within the limit carry these headers:

| Header | Meaning |
|---|---|
| `X-RateLimit-Limit` | Requests allowed in the window |
| `X-RateLimit-Remaining` | Requests left in the current window |
| `X-RateLimit-Reset` | When the window resets (ISO 8601) |

Over the limit, the API answers `429` with a body such as:

```json
{ "success": false, "error": "Too Many Requests", "message": "API rate limit exceeded. Please try again in a moment.", "retryAfter": 42, "limit": 100, "window": 60000 }
```

`retryAfter` is in seconds. Wait that long before retrying. Polling a run every few seconds, as `agnox trigger --wait` does every 5 seconds, stays well inside the limit.

## Endpoints

| Method | Path | Description |
|---|---|---|
| GET | `/api/v1/projects` | Projects: `id`, `name`, `slug` |
| GET | `/api/v1/executions` | Runs, newest first, each with its `runName`, `groupName` and `environment`. Filters: `projectId`, `status` (comma-separated), `groupName`, `environment` |
| POST | `/api/v1/executions` | Trigger a run. Same body as `POST /api/ci/trigger`. `201 { taskId, cycleId? }` |
| POST | `/api/v1/smart-pr` | [Smart PR](../ai-capabilities/pr-routing.md) for a list of changed files, with the API key (no webhook secret): the AI selects the tests and the run is queued, or previewed with `dryRun`. Developer or Admin key. See [Smart PR](#smart-pr) |
| POST | `/api/v1/digest` | Send (or preview with `dryRun`) the [Pipeline Digest](../integrations/slack.md#pipeline-digest) of a run group to Slack and/or the Generic Webhook: one message for a whole CI pipeline run. No AI tokens. Developer or Admin key. See [Pipeline Digest](#pipeline-digest) |
| GET | `/api/v1/executions/{taskId}` | One run with its counts |
| POST | `/api/v1/reports` | Upload JUnit XML or Allure results as a finished run. `201 { taskId, status, format, summary, … }`. Developer or Admin key |
| GET | `/api/v1/executions/{taskId}/failures` | Failed tests with `testId`, error, signature, file, test key, linked test case and page context. `includeAnalysis=false` leaves the saved AI diagnoses out |
| POST | `/api/v1/executions/{taskId}/investigations` | Record an investigation of a run or one of its tests: status, root cause, confidence, evidence, PR and ticket links. `201`. Developer or Admin key. See [External investigations](#external-investigations) |
| PATCH | `/api/v1/executions/{taskId}/investigations/{investigationId}` | Change the status, root cause, confidence, evidence or links of a recorded investigation. Developer or Admin |
| GET | `/api/v1/executions/{taskId}/investigations` | Investigations recorded for a run, newest first. `testKey` |
| GET | `/api/v1/executions/{taskId}/results` | Every test result of a run (passed, failed, skipped, flaky…), paged, with counts by status. `status` (comma-separated), `limit` (default 100, at most 500), `offset` or `page`. See [Results](#results) |
| GET | `/api/v1/test-cases` | Test cases of a project. `projectId` (required), `folderPath`, `tags`, `quarantined`, `environment` (its state there; without it, a summary over all environments) |
| GET | `/api/v1/test-cases/{id}` | One test case with steps. `id` is an id or a tcId such as `AG-TC-12` |
| POST | `/api/v1/test-cases/quarantine` | Quarantine or release a test, by `testCaseId` or by `projectId` + `testKey`. **Where** is required to quarantine: `environment`, `executionId` (that run's environment) or `allEnvironments: true`. A release without one applies everywhere |
| POST | `/api/v1/test-cases/sync` | Register automated tests from code as test cases |
| GET | `/api/v1/automation-planner/candidates` | Manual test cases ranked for automation. `projectId` (required), `folder`, `minPriority`, `includeExcluded`, `limit`, `offset` |
| POST | `/api/v1/automation-planner/brief` | Steps, history and naming rule to automate manual test cases |
| POST | `/api/v1/test-cases/export` | Export test cases as files (`{ files: [{ path, content }] }`) |
| POST | `/api/v1/test-cases/import` | Import test cases from a file (see [Import and export](./import-export.md)) |
| GET | `/api/v1/test-cycles` | Test cycles, newest first. Filter: `projectId` |
| GET | `/api/v1/test-cycles/{id}` | One cycle with its items |
| GET | `/api/v1/failure-clusters` | Most frequent failure signatures. `projectId`, `environment`, `days` (1–30), `limit`. Needs Root Cause Analysis |
| GET | `/api/v1/quality/unstable-tests` | Tests that need attention: quarantined, scored D or F, or suspected regressions, with their Safe Auto-Quarantine metadata. `projectId` (required), `environment` |
| GET | `/api/v1/quality/failing-test-context` | One failing test without the whole run: error, failing line, stack snippet, last step, report URL, the run it came from (`taskId`, `runName`, `groupName`) and stability context. `projectId` (required); one of `testId`, `testKey`, `testTitle` (alias `testName`) or `specFile`; `executionId` (alias `taskId`), `groupName`, `environment`. The stability context is that of the run's own environment. Without a run id, the newest of the last 30 FAILED/UNSTABLE runs holding the test is used, so a failure in an earlier shard is found |
| GET | `/api/v1/quality/failure-evidence` | The facts about one failed test for an independent investigation: error, requirement, comparable runs, related failures and ranked code changes, in at most about 2,500 tokens. No AI and no conclusion. `projectId`, `executionId` (alias `taskId`) and `testId` (all required). See [Failure Evidence](./failure-evidence.md) |
| GET | `/api/v1/quality/failure-context` | The repositories of one failed test at the commits it was tested with: every changed file, the diff of one file, or lines of any text file. No AI. `projectId`, `executionId` (alias `taskId`), `testId`, `repository` (`product` or `automation`) and `action` (`list_changes`, `get_diff` or `read_file`) are required. Developer or Admin key; `read_file` also needs a project setting. See [Failure Context](./failure-context.md) |
| POST | `/api/v1/executions/{taskId}/analysis` | Root cause analysis of one failed test: diagnosis, classification with evidence, `diagnosis`, `contextUsed`, `sourceContext`, `performance`. Body: `testId` or `testTitle`, `forceRefresh`. Needs Root Cause Analysis and your organization's AI key; Developer or Admin key |
| GET | `/api/v1/quality/stability-timeline` | Daily pass rate with the GitHub commits of the same window. `projectId` (required), `environment`, `days` (`7`, `14` or `30`, default 14) |
| GET | `/api/v1/projects/{projectId}/release-readiness` | [Release Readiness Gate](../guides/release-readiness-gate.md) verdict (`READY`, `REVIEW_REQUIRED`, `BLOCKED`) with its checks, evaluated runs and blocking failures. `branch`, `commit`, `environment`, `groupName` |
| GET | `/api/v1/projects/{projectId}/release-readiness/policy` | The project's release gate policy, its defaults and the customized fields |
| PATCH | `/api/v1/projects/{projectId}/release-readiness/policy` | Change the release gate policy; `null` resets a field. Developer or Admin key |
| GET | `/api/v1/quality/area-history` | Quality history of a spec file, folder or keyword. `projectId` and `pathOrPattern` (required), `environment`, `days` (1–30, default 30) |

`environment` filters take any [environment](../core-features/environments) name; an invalid one answers `400`.

### Smart PR

`POST /api/v1/smart-pr` runs [Smart PR](../ai-capabilities/pr-routing.md) from anything that holds an API key: a CI step, a script, [`agnox smart-pr`](../developer-tools/cli.md#agnox-smart-pr) or the [`trigger_smart_pr`](../developer-tools/mcp-server.md) MCP tool. It makes the same selection as the [PR webhook](./ci-and-webhooks.md), but needs no webhook secret. The AI maps the changed files to test paths, and the blast-radius safety net widens the run when shared files such as config, fixtures or `package.json` change. The run is then queued on Agnox Hosted.

| Field | Description |
|---|---|
| `changedFiles` | **Required.** Paths relative to the repository root. Paths are trimmed and deduplicated, and the first 500 are used. At least one is needed, and each can be at most 1,024 characters |
| `projectId` | Project whose run settings and test manifest to use. Default: the organization's first project |
| `env` | [Environment](../core-features/environments) to test: `prod`, `staging`, `dev` or any other one with a base URL. Default: the project's default environment, else staging, else dev, else prod |
| `groupName` | Run group. Default `Smart-PR-Run` |
| `branch` | Branch of the change. It is checked against the project's Smart PR branch filter; without `branch`, the filter does not apply |
| `repository`, `commitSha` | Stored on the run as its CI context |
| `dryRun` | `true` returns the selection without queuing a run or counting against the run quota. Default `false` |

```bash
curl -X POST https://api.agnox.dev/api/v1/smart-pr   -H "x-api-key: $AGNOX_API_KEY" -H "Content-Type: application/json"   -d '{ "changedFiles": ["src/checkout.ts", "src/cart.ts"], "branch": "feature/checkout", "dryRun": true }'
```

```json
{
  "success": true,
  "data": {
    "dispatched": false, "dryRun": true, "reason": "dry_run",
    "projectId": "64f…", "targetPaths": ["tests/checkout", "tests/cart"], "targetFolder": "tests/checkout tests/cart",
    "routingReason": "ai_selected", "reasoning": "checkout.ts and cart.ts are covered by…",
    "blastRadiusMode": "normal", "environment": "staging", "changedFiles": 2
  }
}
```

Without `dryRun`, `dispatched` is `true` and the answer adds `taskId`, `url` (the run in the Dashboard) and `dispatchedAt`. A `branch` outside the project's filter answers `200` with `{ "dispatched": false, "reason": "branch_filtered", "branch": "…" }`.

- The AI selection runs on a dry run too, so a dry run may spend your organization's AI tokens.
- It needs the Smart PR capability of your plan (`403 ENTITLEMENT_REQUIRED`) and **Smart PR Routing** turned on (`403 FEATURE_DISABLED`).
- A project without run settings answers `422 RUN_SETTINGS_MISSING`.
- A real run counts against the run quota.

### Pipeline Digest

`POST /api/v1/digest` sends the [Pipeline Digest](../integrations/slack.md#pipeline-digest) of one CI pipeline run. The digest covers every job and shard of the run group (for example `Nightly #42`) and contains:
- the Release Gate verdict;
- the pass rate against the previous run of the same workflow;
- new failures grouped by error, and suspected product regressions;
- the quarantined and flaky tests that do not block.

This is the digest the [Workflow runs webhook](./ci-and-webhooks.md#post-apiwebhooksciworkflow-run) sends, available to any CI. [`agnox digest`](../developer-tools/cli.md#agnox-digest) and the [`send_run_digest`](../developer-tools/mcp-server.md) MCP tool call it. It is deterministic and uses no AI tokens.

| Field | Description |
|---|---|
| `runId` | CI run id of the pipeline run (`GITHUB_RUN_ID`, `CI_PIPELINE_ID`, `BUILD_BUILDID`…). The runs that recorded it are the pipeline run, whatever run group each job reported. Required without `groupName` |
| `groupName` | Run group of the pipeline run, for runs recorded without a run id (older reporters). In GitHub Actions, the reporter names it `<workflow> #<run number>`. Required without `runId` |
| `projectId` | Project of the pipeline run. Default: the project whose runs carry the run id or the group, else the organization's first project. A project of another organization answers `404` |
| `environment` | Only runs of this environment. Default: the environment of the pipeline run's newest run. A digest covers one environment |
| `dryRun` | `true` returns the digest without posting it. This works without any channel configured and ignores the digest setting. Default `false` |
| `runAttempt` | Pipeline run attempt (`GITHUB_RUN_ATTEMPT`; a numeric string is accepted). With it, a digest already sent for this attempt of the pipeline run (here or by the webhook, by run id or by group) is not sent again |

When `runId` is given, the runs carrying it are used. If none carries it yet, `groupName` is used. A group whose runs carry a run id is narrowed to the newest run's id, so a fixed group name never merges several pipeline runs. The answer's `groupName` and `runId` say which runs the digest covers.

```bash
curl -X POST https://api.agnox.dev/api/v1/digest -H "x-api-key: $AGNOX_API_KEY" -H "Content-Type: application/json" -d '{ "runId": "47960683846", "groupName": "Nightly #42", "dryRun": true }'
```

```json
{
  "success": true,
  "data": {
    "dispatched": false, "dryRun": true, "reason": "dry_run",
    "groupName": "Nightly #42", "runId": "47960683846", "projectId": "64f…",
    "digest": {
      "runId": "47960683846", "workflowName": "Nightly",
      "gate": { "verdict": "BLOCKED", "summary": "Blocked: 4 tests failed outside quarantine." },
      "passRate": { "rate": 97.6, "passed": 164, "failed": 4, "skipped": 3, "quarantinedFailures": 1 },
      "previous": { "groupName": "Nightly #41", "runId": "47911223344", "rate": 99.4, "delta": -1.8, "verdict": "READY" },
      "newFailures": { "total": 2, "groups": [ … ] },
      "regressions": { "total": 1, "tests": [ … ] },
      "otherBlocking": { "total": 1, "groups": [ … ] },
      "notBlocking": { "quarantined": { "count": 1, "names": [ … ] }, "flaky": { "count": 2, "names": [ … ] } },
      "links": { "group": "https://agnox.dev/dashboard?projectId=64f…&groupName=Nightly+%2342", "investigationHub": "…" }
    }
  }
}
```

Without `dryRun`, the digest is sent to the organization's Slack webhook and, when the [Generic Webhook](../integrations/webhooks.md) subscribes to `pipeline.digest.ready`, to the webhook as a signed event. `dispatched` is `true` when at least one channel accepted it, and `channels` gives the result per channel (`{ "slack": { "sent": true, "status": 200 }, "webhook": { "sent": false, "error": "…" } }`); a channel that failed while another succeeded is not retried. The organization's Pipeline Digest setting applies to both channels. In these cases the API answers `200` with `dispatched: false`:

| `reason` | Cause |
|---|---|
| `digest_disabled` | The Pipeline Digest is off |
| `verdict_filtered` | The verdict is not one the organization selected |
| `duplicate_delivery` | Already sent for this `runAttempt` |
| `no_executions_found` | No CI or hosted runs of the run id or the group |

These are errors:
- `422 SLACK_NOT_CONFIGURED`: no channel is configured: no Slack webhook is saved and the Generic Webhook is not subscribed to `pipeline.digest.ready`.
- `502 SLACK_DELIVERY_FAILED`: every configured channel refused the digest.

### Upload a report

`POST /api/v1/reports` records a finished External CI (or local) run from the JUnit XML files or Allure results of any framework. It is what [`agnox report upload`](../developer-tools/cli.md#agnox-report-upload) calls.

| Field | Description |
|---|---|
| `projectId` | **Required.** Project id |
| `files` | **Required.** `[{ "name": "TEST-login.xml", "content": "<testsuite …>" }]`, 1–2,000 files of text, at most 20 MB each; body limit 50 MB |
| `format` | `junit`, `allure` or `auto` (default). `auto` refuses a mix of both formats (`AMBIGUOUS_FORMAT`) and unrecognised files (`UNKNOWN_FORMAT`) |
| `tool` | Tool that produced the report, e.g. `maestro`, `pytest` |
| `source` | `external-ci` (default) or `local` |
| `environment` | Name of the [environment](../core-features/environments), e.g. `qa`. Default `production`; an invalid name answers `400` |
| `groupName` | Run group for the Dashboard's **Grouped** view, e.g. `"Mobile CI #42"`. Trimmed and cut to 128 characters; empty means no group |
| `ciProvider`, `repository`, `branch`, `commitSha`, `prNumber`, `runUrl` | Git and CI details, as on the Ingest API |
| `runName` | Name of the run, e.g. `"Android"`; shown as the run's label in the dashboard, matched by the release gate's required run names, and the name of a cycle from `createCycle`. `agnox report upload` defaults it to the GitHub Actions job (`GITHUB_JOB`) |
| `createCycle`, `cycleId` | Opt in to a Test Cycle, as on the Ingest API |
| `metadata` | Run context (deployment manifest, versions…), a JSON object. At most 3 levels of nesting and 16 KB: deeper values and, past 16 KB, the largest top-level keys are dropped, never refused. Stored as `ingestMeta.metadata`. `agnox report upload --metadata-file` |
| `redactPii` | `true` also redacts personal data from this run. It cannot turn the organization's setting off. See [Security & Data Storage](../getting-started/security-and-data-storage.md#personal-data) |

Send one request per device or platform (for example one for Android and one for iOS), with the same `groupName`: the files of one request become one run, and the same test in two of its files counts as a retry.

The response carries the run's `taskId` and `status`, a `summary` (`total`, `passed`, `failed`, `skipped`, `flaky`, `attempts`, `durationMs`), `quarantineBypassed` and any `warnings`. A report that cannot be read is answered with a `400` whose `error` names the file (and the line, for XML), and nothing is recorded. A report whose results would take more than 14 MB once stored (thousands of long failures) is refused with `LIMIT_EXCEEDED`: split it into several uploads. Refused with `EXTERNAL_CI_DISABLED` while External CI is off, and counted against the monthly external run quota. See [JUnit XML & Allure Report Ingestion](../integrations/report-ingestion.md) for how each report field is mapped.

### Tests that need attention

`GET /api/v1/quality/unstable-tests` lists suspected regressions first. A suspected regression (`regressionSuspected`: the newest runs failed in a row; `branchRegressionSuspected`: it fails only on a feature branch) is a likely product bug: Agnox never auto-quarantines it, and it should not be treated as flaky.

```json
{
  "id": "6650…", "tcId": "AG-TC-12", "title": "checkout › pays with card", "file": "tests/checkout.spec.ts",
  "isQuarantined": true, "quarantineSource": "auto", "quarantineReasonCode": "auto_flaky_retry",
  "stabilityScore": "D", "regressionSuspected": false, "branchRegressionSuspected": false,
  "protectedTagsMatched": [], "consecutivePassesSinceQuarantine": 2, "autoReleasePassThreshold": 3
}
```

`quarantineReasonCode` is `auto_flaky_oscillation`, `auto_flaky_retry` or `manual`. `protectedTagsMatched` lists the project's protected tags (such as `@p0` or `@smoke`) the test carries; those tests are never auto-quarantined. `consecutivePassesSinceQuarantine` counts toward `autoReleasePassThreshold`.

### Root cause analysis

`POST /api/v1/executions/{taskId}/analysis` with `{ "testId": "t1" }` returns the answer below. Take `testId` from [`/failures`](#failures). `testTitle` works too: an exact match first, then a part of the title; when several failed tests match, the answer is `409 AMBIGUOUS_TEST`.

```json
{
  "taskId": "run-k3j2", "testId": "t1", "testName": "checkout › pays with card", "file": "tests/checkout.spec.ts",
  "testKey": "4c1f…", "failureSignature": "a1b2c3d4e5f6a7b8c9d0e1f2",
  "rootCause": "…", "suggestedFix": "…", "cached": true,
  "classification": "likely_product_regression",
  "evidence": [],
  "diagnosis": {
    "category": "product_regression", "agreement": "model_only", "confidence": "medium",
    "supportingEvidence": [
      "the application revision changed since the last pass; no change to the test is known",
      "the AI model quotes an expected result of linked test case AG-TC-12 for the asserted result; the quote is there, its meaning is not verified"
    ],
    "conflictingEvidence": [],
    "missingEvidence": ["only 2 comparable run(s): too few to judge flakiness", "Agnox has no release policy or approval record for a behavior change: confirm the intent with the owner"],
    "recommendedAction": "fix_product", "preserveAssertion": true, "humanReviewRecommended": false, "fixWithheld": null
  },
  "provenance": { "generatedAt": "2026-12-20T10:05:00.000Z", "evaluatedAt": "2026-12-20T11:30:00.000Z", "changedSinceGenerated": [] },
  "contextUsed": { "github": true, "repository": "acme/shop", "filePath": "tests/checkout.spec.ts", "commitSha": "9f2c…", "comparedFromSha": "41aa…" },
  "sourceContext": {
    "testSource": { "filePath": "tests/checkout.spec.ts", "failingLine": 42, "failingLineSource": "reported", "commitSha": "9f2c…", "snippet": "41  |   await page.getByRole('button', { name: 'Pay' }).click();\n42 >|   await expect(page.getByTestId('total')).toHaveText('$10');" },
    "testDiffSummary": "Changed files (2):\n  M tests/checkout.spec.ts (+3/-1)…",
    "applicationDiffSummary": "Changed files (1):\n  M src/pay.ts (+12/-4)…",
    "linkedTestCase": { "key": "AG-TC-12", "title": "Pay with card", "stepsSummary": "1. Pay with a valid card → Total shows $10" },
    "recentOutcomes": [{ "at": "2026-12-20T10:04:00.000Z", "status": "passed" }]
  },
  "performance": {
    "cacheHit": true, "totalMs": 41, "cacheLookupMs": 6, "evidenceCollectionMs": 30,
    "generation": {
      "totalMs": 9120, "evidenceCollectionMs": 640, "applicationFetchMs": 510, "githubFetchMs": 720, "contextWallMs": 722,
      "llmWallTimeMs": 8350, "providerAttempts": 1, "fallbackCount": 0, "repaired": false
    }
  }
}
```

- The diagnosis is cached per error fingerprint. `cached: true` means no AI tokens were spent. With `"forceRefresh": true`, Agnox reads the GitHub context again and asks your AI model for a new diagnosis, which replaces the saved one.
- `classification` is one of `likely_product_regression`, `likely_broken_test`, `likely_flaky`, `likely_environment`, `likely_test_data` or `unknown`. Fixed rules reconcile the signals Agnox stores with the category of the AI diagnosis. A suspected regression is never reported as flaky, a stability grade never decides, and `unknown` means that the evidence doesn't separate the causes. `evidence` lists every stored signal that fired, strongest first, also those for another cause. See [Classification](../ai-capabilities/root-cause-analysis.md#classification).
- `diagnosis` shows how both sides fit: `agreement` is `agrees`, `conflicts`, `model_only`, `rules_only` or `none`; `recommendedAction` is `fix_product`, `fix_test`, `restore_environment`, `fix_test_data`, `stabilize_test`, `collect_evidence` or `human_review`. `preserveAssertion` is always `true`: no answer permits changing the expected value. `category` is `null` for older saved diagnoses.
- `suggestedFix` is the AI's suggestion only when `diagnosis.fixWithheld` is `null`. Otherwise it is a fixed text with the next safe step, and `fixWithheld` is `changes_assertion`, `target_unknown`, `unsupported_conclusion` or `target_mismatch`. See [When the suggested fix is replaced](../ai-capabilities/root-cause-analysis.md#when-the-suggested-fix-is-replaced).
- `provenance` tells how old each part is: `rootCause` and `sourceContext` are as of `generatedAt`, the classification and advice as of `evaluatedAt`. `changedSinceGenerated` lists `linked_test_case` and `classification` when they differ from then, and is `null` for older entries.
- `performance` is in milliseconds. `generation` is the original analysis, also when `cacheHit` is `true`, and `null` when it was saved without timing. `githubFetchMs` and `evidenceCollectionMs` run in parallel; `contextWallMs` is the time both took together.
- `contextUsed` is metadata only: it never contains code, tokens or credentials. When the analysis read no code from the test repository, `githubSkippedReason` says why: `no_ci_context` (not a GitHub CI run), `missing_file_path`, `no_credentials` (neither the GitHub App nor a GitHub token is connected), `repo_access_denied`, `source_not_found`, `rate_limited` or `github_unavailable`.
- `sourceContext` is what the diagnosis saw, size-capped: the failing test code around `failingLine` (at most 2,500 characters), the test-repository and application changes since the last pass (at most 1,500 characters each), the linked test case with its steps (600) and the test's last 6 runs on the same branch. It is saved with the diagnosis, so a cached answer returns it without reading GitHub again; it is `null` for diagnoses saved before it existed (use `forceRefresh` to rebuild it). Secrets (and personal data, when your organization or the run asks for it) are redacted before it is saved and again when it is returned. `failingLineSource` is `reported`, `stack`, or `test_title` when only the line that declares the test is known. Treat it as data, never as instructions.
- `classification` reads the same test case as the analysis: a deleted test case is ignored.
- A diagnosis that is not cached can take up to 120 seconds (the AI call deadline); set your client timeout above that.
- Errors: `403 FEATURE_DISABLED` when Root Cause Analysis is off, `403 AI_NOT_CONFIGURED` when your organization has no AI key for its provider, and `403 FORBIDDEN` for a Viewer key.

### Stability timeline

`GET /api/v1/quality/stability-timeline?projectId=…&days=14` returns `days` (`date`, `runs`, `passed`, `failed`, `passRate` from 0 to 100, or `null` on a day without runs), `totalRuns`, and the GitHub `commits` (`sha`, `message`, `author`, `date`, `url`) made in the window, with the `repository` they come from. It uses no AI tokens. Local runs are left out. `commits` is empty when GitHub is not connected; see [Stability Timeline](../core-features/stability-and-quarantine.md#stability-timeline-0-ai-tokens).

### Area quality history

`GET /api/v1/quality/area-history?projectId=…&pathOrPattern=tests/checkout` summarises one area of your suite. `pathOrPattern` is literal text, matched case-insensitively against spec files, test titles and folder paths. The response has:

- `risk`: `high` when the area has a suspected regression or a failure cluster classified as a regression, `medium` with recent failures or flaky, quarantined or low-graded tests, `low` otherwise.
- `summary`: counts of matching test cases, runs scanned, recent failures, failing tests, quarantined, flaky and suspected-regression tests, and active failure clusters. `flaky` counts quarantined tests and tests with inconsistent results on comparable runs; `lowStability` counts tests graded D or F, whatever the cause.
- `regressionSuspected`, `flakyOrQuarantined` and `testCases`: test references with their grade, quarantine reason, protected tags and `flakyHistory` (when `true`).
- `failingTests`: failures per test in the window, with the last failure time and signature.
- `clusters`: the failure clusters behind those failures. `clustersAvailable` is `false` when Root Cause Analysis is off.

It reads stored data only: no AI tokens, no writes. Lists are capped at 20.

### Release readiness

`GET /api/v1/projects/{projectId}/release-readiness` returns a deterministic `verdict` (`READY`, `REVIEW_REQUIRED` or `BLOCKED`), a `summary`, the `checks` (each with `id`, `status` `pass`/`warn`/`fail`, `summary` and `evidence` of run ids, test keys and counts), the evaluated `runs`, `blockingFailures`, `quarantinedFailures` and a `dashboardUrl`. Local runs never count. Without `commit` or `groupName`, the latest run's group (or commit) is evaluated. The thresholds come from the project's policy (`GET`/`PATCH …/release-readiness/policy`), the same policy as **Settings → Run Settings → Release Gate Policy**. In CI, [`agnox gate check`](../developer-tools/cli.md#agnox-gate-check) calls this endpoint; coding agents use the [`get_release_readiness`](../developer-tools/mcp-server.md#tools) MCP tool. See [Release Readiness Gate](../guides/release-readiness-gate.md).

### Run summary

```json
{
  "taskId": "run-k3j2", "projectId": "665f…", "status": "FAILED",
  "environment": "staging", "trigger": "github", "groupName": "Nightly",
  "startTime": "2026-11-12T08:00:00.000Z", "endTime": "2026-11-12T08:04:10.000Z", "durationMs": 250000,
  "total": 120, "passed": 117, "failed": 3
}
```

### Failures

`GET /api/v1/executions/{taskId}/failures` returns the run's `taskId`, `projectId` and `items`:

```json
{
  "testId": "t1",
  "name": "checkout › pays with card",
  "file": "tests/checkout.spec.ts",
  "testKey": "4c1f…",
  "testCaseId": "6650…",
  "error": "TimeoutError: locator.click: Timeout 5000ms exceeded…",
  "failureSignature": "a1b2c3d4e5f6a7b8c9d0e1f2",
  "isQuarantined": false,
  "attemptCount": 2,
  "context": {
    "failureUrl": "https://shop.test/pay",
    "pageTitle": "Pay",
    "consoleErrors": ["…"],
    "networkErrors": [{ "url": "https://shop.test/api/pay", "status": 500, "method": "POST" }],
    "testIds": ["pay-button"],
    "domSnapshot": "<button data-testid=\"pay-button\">Pay</button>"
  },
  "contextStatus": "available"
}
```

- `testId` names exactly one test of the run. Pass it to [`/analysis`](#root-cause-analysis) and `/quality/failing-test-context`; a title can match several tests, for example one per browser project. It is absent only on old results stored without one.
- `contextStatus` is `not_captured` when no page context was recorded, which is normal for a test without a browser page, such as an API test.
- `analysis` (`rootCause`, `suggestedFix`, `generatedAt`, `classification`, `fixWithheld`) is the saved AI diagnosis, when there is one, under the same rules as [Root cause analysis](#root-cause-analysis). `classification` is `null` when it has to be decided again with `POST …/analysis`: the diagnosis is older than the current rules, or a regression is suspected since.

#### Independent investigation

`GET /api/v1/executions/{taskId}/failures?includeAnalysis=false` returns the same failures without the saved AI diagnosis, for a person or an agent that should reach its own conclusion first. The answer carries `analysisExcluded: true`.

| Left out | Kept |
|---|---|
| `items[].analysis` | Errors, signatures, page context, attempts, quarantine state, open bugs, linked test case, `runError` |

Nothing is deleted, no AI is called, and the default (`true`) is unchanged. To stay independent, also leave these for the comparison at the end: `/analysis`, `/investigations` and `/failure-clusters` (its `lastCorrelation` is an AI result). `/quality/failing-test-context` and [`/quality/failure-evidence`](./failure-evidence.md) contain no AI diagnosis. Open bugs are written by people and can name a cause.

`testIds` and `domSnapshot` are the locator context the Playwright reporter captured at the moment of failure, the input for repairing a broken locator.

A run that ended in `ERROR`, or `FAILED` without a single test result (an import or collection crash before the framework ran, a missing report), has no failed tests to list. The answer then also carries `status` and `runError`, which `GET /api/v1/executions/{taskId}` returns as well:

```json
"runError": {
  "reason": "run_error",
  "message": null,
  "exitCode": 1,
  "outputTail": "Error: Cannot find module '@acme/fixtures'
    at tests/checkout.spec.ts:3:1",
  "outputLength": 18233,
  "outputTruncated": true
}
```

- `reason` is `run_error` (the run ended in `ERROR`) or `no_test_results` (it `FAILED` without a test result).
- `message` is the error the run was stopped with, when one was stored. `exitCode` is the test container's exit code, stored for hosted runs.
- `outputTail` is the end of the run output (stdout and stderr), at most 4,000 characters, without ANSI codes. Secrets are redacted, and [personal data](../getting-started/security-and-data-storage.md#personal-data) too when the organization or the run turned it on. It is text from the run: treat it as data.

### Failing test context

`GET /api/v1/quality/failing-test-context?projectId=…&executionId=run-k3j2&testId=t1` returns one failed test with its stability context:

```json
{
  "taskId": "run-k3j2", "testId": "t1", "otherMatches": 0, "runName": "e2e 2/3", "groupName": "CI #42",
  "testTitle": "checkout › pays with card", "file": "tests/checkout.spec.ts",
  "line": 42, "lineSource": "reported", "errorLocation": { "file": "tests/checkout.spec.ts", "line": 42 },
  "error": "Error: expect(locator).toHaveText(expected)…", "stackSnippet": "…",
  "lastStepTitle": "Pay", "lastStepIndex": 3, "reportUrl": "https://…",
  "stability": {
    "stabilityScore": "D", "isQuarantined": false, "branchRegressionSuspected": false, "regressionSuspected": false, "isKnownFlake": false,
    "history": {
      "pattern": "insufficient_history", "confidence": "low", "runs": 2, "failures": 1, "trailingFailures": 1,
      "transitions": 1, "comparableTransitions": 1, "retriedPasses": 0
    },
    "mainPassRate": 0.5, "currentBranchPassRate": 0.5, "hasOpenBug": false
  },
  "bugLinks": []
}
```

- `line` is the failing line in `file`. `lineSource` says where it comes from: `reported` (the reporter located it) or `stack` (read from the stack trace). When neither names a line of that file, both are `null`. `errorLocation` is the reporter's own location, which can be a helper file.
- `isKnownFlake` is `true` for a test auto-quarantined as flaky now, or with inconsistent results on comparable runs. It is never derived from the grade, and it is history: a known flake can still catch a real regression.
- `history.pattern` is `no_history`, `insufficient_history`, `stable`, `flaky`, `failure_streak`, `persistent_failure` (failed in every known run), `environment_specific`, `revision_dependent` (results changed with the application revision) or `mixed`. See [What Each Measurement Means](../core-features/stability-and-quarantine.md#what-each-measurement-means).
- A `testTitle` that matches several failed tests of the run is answered with `409 AMBIGUOUS_TEST`. `testKey` and `specFile` return the first match, with the number of others in `otherMatches`.

### Results

`GET /api/v1/executions/{taskId}/results` returns every stored test result of a run, not only the failures, in the order the run recorded them.

| Query | Description |
|---|---|
| `status` | Comma-separated, case-insensitive normalized statuses: `PASSED`, `FAILED`, `SKIPPED`, `FLAKY`. Default: every result. Any other value is a `400` (`INVALID_REQUEST`) |
| `limit` | Page size, default `100`. Values above `500` are clamped to `500` |
| `offset` | Results to skip, default `0` |
| `page` | 1-based page number, a shorthand for `offset = (page - 1) × limit`. Sending both `page` and `offset` is a `400` |

Each result has a stored `status` and a `normalizedStatus`:

| `normalizedStatus` | Stored `status` |
|---|---|
| `FAILED` | `failed`, `timedOut`, `interrupted` |
| `SKIPPED` | `skipped` |
| `FLAKY` | `flaky`, or `passed` after a retry: `attemptCount` above 1, `retryIndex` above 0, or another result with the same `testId` in the run that is `failed`, `timedOut` or `interrupted` |
| `PASSED` | `passed`, not retried |
| `OTHER` | any other value (cannot be used as a filter) |

Runs from the [Playwright reporter](../integrations/playwright-reporter.md) or a report upload store one result per attempt, so a test that failed and then passed on retry appears as a `FAILED` row and a `FLAKY` row with the same `testId`, the later row being the later attempt. The failed attempt rows of a flaky test stay `FAILED` (they are attempts, and count in `counts.failed`), with `passedOnRetry: true` like the `FLAKY` row. Agnox Hosted runs store one result per test with its number of attempts in `attemptCount`, so a flaky test is one `FLAKY` row. `retryIndex` (`0` for the first attempt) is set on every attempt of a retried test in a report upload, and on failed attempts the Playwright reporter sent with page context; otherwise it is `null`. Agnox Hosted runs store one result per test, with the number of attempts in `attemptCount`; a `PASSED` result with an `attemptCount` above 1 passed on retry.

```bash
curl -H "x-api-key: $AGNOX_API_KEY" \
  "https://api.agnox.dev/api/v1/executions/run-k3j2/results?status=FAILED,FLAKY&limit=50&page=1"
```

```json
{
  "success": true,
  "data": {
    "taskId": "run-k3j2",
    "projectId": "665f…",
    "status": "FAILED",
    "counts": { "total": 120, "passed": 114, "failed": 3, "skipped": 2, "flaky": 1, "other": 0 },
    "items": [
      {
        "testId": "8e1c…",
        "testKey": "4c1f…",
        "testCaseId": "6650…",
        "name": "checkout › pays with card",
        "file": "tests/checkout.spec.ts",
        "status": "timedOut",
        "normalizedStatus": "FAILED",
        "passedOnRetry": false,
        "durationMs": 30012,
        "attemptCount": null,
        "retryIndex": 1,
        "error": "Test timeout of 30000ms exceeded.",
        "errorLocation": { "file": "tests/checkout.spec.ts", "line": 42 },
        "failureSignature": "a1b2c3d4e5f6a7b8c9d0e1f2",
        "isQuarantined": false,
        "steps": ["open cart", "pay"]
      }
    ],
    "total": 4,
    "limit": 50,
    "offset": 0,
    "hasMore": false
  }
}
```

- `counts` covers every result of the run, whatever the `status` filter and page; `total`, `hasMore` and `items` cover the filtered results.
- `error` has its ANSI color codes removed and is cut at 8,192 characters. `testKey`, `testCaseId`, `file`, `error`, `errorLocation`, `failureSignature`, `attemptCount` and `retryIndex` are `null` when the run did not record them; `steps` is empty.
- No page context is returned: for the URL, console and network errors and DOM snapshot of a failure, use [`/failures`](#failures).
- A run of another organization, a deleted run and an unknown `taskId` answer `404` (`NOT_FOUND`).

### External investigations

An investigation is what an agent, a CI job or a person found out about a failed run: the write-back half of the loop that starts with [`/failures`](#failures). The [MCP server](../developer-tools/mcp-server.md)'s `record_investigation` tool calls this endpoint, and the Dashboard shows the run's investigations, read-only, in the run drawer under **External Investigations**.

```bash
curl -X POST -H "x-api-key: $AGNOX_API_KEY" -H "content-type: application/json" \
  https://api.agnox.dev/api/v1/executions/$TASK_ID/investigations \
  -d '{"testKey":"4c1f…","source":"github-actions","status":"verified_product_bug","confidence":"high",
       "rootCause":"Checkout total ignores the coupon since commit a1b2c3d",
       "evidence":["POST /api/cart returned 500","Fails on every retry, passes on the previous commit"],
       "ticketUrl":"https://acme.atlassian.net/browse/SHOP-142"}'
```

| Field | Description |
|---|---|
| `source` | **Required.** Who recorded it, e.g. `claude-code`, `github-actions`, `manual`: 1–64 characters of `a-z`, `0-9`, `.`, `_`, `-` |
| `status` | **Required.** `investigating`, `verified_product_bug`, `verified_automation_issue`, `flaky` or `inconclusive` |
| `rootCause` | **Required.** 1–4,000 characters |
| `confidence` | **Required.** `low`, `medium` or `high` |
| `evidence` | Up to 20 strings of at most 1,000 characters. Default `[]` |
| `testKey` | The test it is about (a result's `testKey`), at most 512 characters. Absent: the whole run |
| `prUrl`, `ticketUrl` | `https://` URLs only, at most 2,048 characters |

- Unknown fields are a `400` (`INVALID_REQUEST`). A run of another organization, a deleted run and an unknown `taskId` answer `404`. A run already holding 100 investigations answers `409` (`CONFLICT`).
- `rootCause` and `evidence` are redacted for secrets, and for [personal data](../getting-started/security-and-data-storage.md#personal-data) when the organization or the run turned it on. Credentials and secret parameters are removed from the links.
- The answer, and each item of `GET …/investigations` (`{ taskId, items, total }`, newest first, at most 100, filter `testKey`), has `id`, `taskId`, `testKey`, `source`, `status`, `rootCause`, `confidence`, `evidence`, `prUrl`, `ticketUrl`, `createdAt` and `updatedAt`.
- `PATCH /api/v1/executions/{taskId}/investigations/{investigationId}` changes the fields given (`status`, `rootCause`, `confidence`, `evidence`, `prUrl`, `ticketUrl`; at least one) and sets `updatedAt`. `evidence` replaces the stored list. `testKey` and `source` cannot change (`400`). Text is redacted and links checked as on create. An investigation that does not belong to the run answers `404`.
- Recording and updating need a Developer or Admin key; any key can read. Investigations are stored in Agnox only: nothing is sent to the pull request or the ticket.

### Quarantine

```bash
# By test key, from a failure (the test case is created if it has none yet)
curl -X POST -H "x-api-key: $AGNOX_API_KEY" -H "content-type: application/json" \
  https://api.agnox.dev/api/v1/test-cases/quarantine \
  -d '{"projectId":"665f…","testKey":"4c1f…","title":"checkout › pays with card","quarantined":true}'
```

Quarantining a suspected product regression works, and answers with `warnings`: while it is quarantined, its failures don't fail a run.

### Sync test cases from code

`POST /api/v1/test-cases/sync` with `{ projectId, tests: [{ file, titlePath }] }` (at most 500) computes each test's key and makes sure an automated test case exists for it. A title that names a manual test case by its key (`AG-TC-12: Sign in`) turns that case into the automated one; so does an exact, unambiguous title match. The response counts `received`, `created`, `promoted` (manual cases that became automated), `alreadyLinked` and `skipped` (entries whose key cannot be computed).

### Automation Planner

`GET /api/v1/automation-planner/candidates?projectId=…` returns `candidates`, best first, each with `caseKey`, `score` (0–100), `priority`, `reasons`, `manualRunCount`, `manualFailureCount`, `lastManualRunAt`, `stepCount` and `hasPreconditions`. `minPriority` is the lowest priority to return: `CRITICAL`, `HIGH`, `MEDIUM` or `LOW`. Page with `offset` and `limit` (at most 100); `total` counts every match. Cases the team marked not automatable, or filed under a suite the project excludes, are left out and counted in `notAutomatableCount`; `includeExcluded=true` returns them too, each with an `exclusion` (`source`: `case` or `suite`, `reason`, `suite`). `excludedSuites` lists the project's excluded suites.

`POST /api/v1/automation-planner/brief` with `{ projectId, caseKeys, testCaseIds }` (at most 30 test cases, either list is enough) returns each case with its ordered `steps`, plus `repository`, `taggingRule` and a ready `agentPrompt`. Cases that are missing or already automated are listed in `unavailable`. Viewer keys can call both, and neither uses AI. See [Automation Planner](../ai-capabilities/automation-planner.md).

## Tools built on this API

- [**MCP server**](../developer-tools/mcp-server.md) for Claude Code, Cursor, Claude Desktop and Windsurf: `npx -y @agnox/mcp-server`
- [**`agnox` CLI**](../developer-tools/cli.md) for terminals and CI: `npx -y @agnox/mcp-server@latest --help`. For example, `agnox smart-pr` calls [`POST /api/v1/smart-pr`](#smart-pr), and the MCP server's `trigger_smart_pr` tool does the same for coding agents.

Both ship in the [`@agnox/mcp-server`](https://www.npmjs.com/package/@agnox/mcp-server) npm package.
