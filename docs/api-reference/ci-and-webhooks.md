---
id: ci-and-webhooks
title: CI & Webhooks API
sidebar_position: 2
---

# CI & Webhooks API

The endpoints you use to connect Agnox to your CI/CD pipelines and Git provider: **API keys**, the **CI trigger** for Agnox Hosted Runs, the **Smart PR Routing webhook**, and **listing executions**. To run Smart PR with an API key instead of a webhook secret, use [`POST /api/v1/smart-pr`](./public-api-v1.md#smart-pr).

> Running Playwright in your own CI? The [Playwright Reporter](../integrations/playwright-reporter) calls the ingest API for you — you don't need any of the calls below except creating an API key.

All responses use the standard envelope `{ "success": boolean, "data"?: ..., "error"?: string }`. Base URL: `https://api.agnox.dev`.

---

## API Keys

API keys authenticate CI pipelines and scripts. Send them in the `x-api-key` header:

```
x-api-key: pk_live_<your-key>
```

Keys have the format `pk_live_` followed by 32 characters, belong to the user who created them, act within that user's organization, and are **shown only once** — store them in your CI secret store (e.g. `AGNOX_API_KEY`).

The easiest way to create a key is **Settings → Profile → API Access**. The same is available over the API; these endpoints require a logged-in dashboard session (JWT) — an API key cannot create, list or revoke keys.

### POST `/api/auth/api-keys`

Create a key.

```bash
curl -X POST https://api.agnox.dev/api/auth/api-keys \
  -H "Authorization: Bearer <jwt-token>" \
  -H "Content-Type: application/json" \
  -d '{ "name": "GitHub Actions" }'
```

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `name` | string | No | A label for the key (max 100 characters) |

**Response (201 Created)**

```json
{
  "success": true,
  "message": "API key created. Store this key securely - it will not be shown again.",
  "apiKey": "pk_live_a1b2c3d4e5f6...",
  "data": {
    "id": "65f1c2...",
    "name": "GitHub Actions",
    "prefix": "pk_live_a1b2",
    "createdAt": "2026-03-01T10:00:00.000Z"
  }
}
```

### GET `/api/auth/api-keys`

List your keys (the full key is never returned).

```json
{
  "success": true,
  "data": [
    { "id": "65f1c2...", "name": "GitHub Actions", "prefix": "pk_live_a1b2", "createdAt": "2026-03-01T10:00:00.000Z", "lastUsed": "2026-03-02T08:15:00.000Z" }
  ]
}
```

### DELETE `/api/auth/api-keys/:id`

Revoke a key. Requests using it are rejected immediately.

---

## POST `/api/ci/trigger`

Start an **Agnox Hosted Run** of your test image from any CI system. Each call counts toward your plan's monthly **Agnox Hosted Runs** quota.

**Auth:** `x-api-key` (or `Authorization: Bearer <jwt>`)

```bash
curl -sS --fail-with-body -X POST https://api.agnox.dev/api/ci/trigger \
  -H "Content-Type: application/json" \
  -H "x-api-key: $AGNOX_API_KEY" \
  -d '{
    "projectId": "<your-project-id>",
    "image": "your-dockerhub-user/my-tests:latest",
    "command": "npx playwright test",
    "folder": "tests/e2e",
    "config": {
      "environment": "staging",
      "baseUrl": "https://staging.myapp.com",
      "envVars": { "FEATURE_FLAG_X": "on" }
    },
    "ciContext": {
      "source": "github",
      "repository": "myorg/my-repo",
      "branch": "feature/checkout",
      "prNumber": 42,
      "commitSha": "abc1234",
      "runUrl": "https://github.com/myorg/my-repo/actions/runs/123"
    }
  }'
```

### Request Body

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `projectId` | string | Yes | Project ID (**Settings → Run Settings**) |
| `image` | string | Yes | Docker image to run — see [Docker Setup](../integrations/docker-setup) |
| `command` | string | Yes | Test command, e.g. `npx playwright test` |
| `folder` | string | No | Test folder passed to `entrypoint.sh` (default `all`) |
| `config` | object | Yes | Run configuration |
| `config.environment` | string | Yes | Name of the [environment](../core-features/environments), e.g. `staging`, `qa` or `universe`. An invalid name answers `400` |
| `config.baseUrl` | string | No | Target URL injected as `BASE_URL` (must be a valid URL). Omitted: the base URL of `config.environment` in **Run Settings** is used. There is no fallback to another environment's URL: without one, the run gets no `BASE_URL` |
| `config.envVars` | object | No | Extra environment variables for this run (string values) |
| `ciContext` | object | Yes | Where the run comes from |
| `ciContext.source` | string | Yes | `github`, `gitlab`, `azure`, `jenkins` or `webhook` (use `webhook` for any other CI, e.g. Bitbucket) |
| `ciContext.repository` | string | No | `owner/repo` (max 300 characters; credentials in a URL are removed) |
| `ciContext.branch` | string | No | Branch the run tests |
| `ciContext.prNumber` | integer | No | Pull request number |
| `ciContext.commitSha` | string | No | Commit SHA |
| `ciContext.runUrl` | string | No | Link to the CI run (http or https) |

The CI metadata is stored on the run. With `source: "github"`, a `repository`, and a `commitSha` or `branch`, Root Cause Analysis reads the failing test's code and the changes since the last passing run from GitHub (needs the GitHub integration).
| `createCycle` | boolean | No | Also create a Test Cycle for this run |
| `cycleId` | string | No | Add the run to an existing Test Cycle of the same project |

### Response (201 Created)

```json
{
  "success": true,
  "data": { "taskId": "run-1a2b3c4d", "status": "PENDING" }
}
```

With `createCycle` or `cycleId`, `data` also includes `cycleId`. Follow the run live in the dashboard or poll [`GET /api/executions`](#list-executions).

### Errors

| Status | Cause |
|--------|-------|
| 400 | Invalid payload (missing `projectId` / `image` / `command` / `config.environment` / `ciContext.source`, invalid folder path, invalid environment variables) or invalid cycle |
| 401 | Missing or invalid API key |
| 403 | Monthly **Agnox Hosted Runs** quota exceeded |
| 404 | Project or cycle not found in your organization |
| 429 | Rate limit exceeded, or storage limit reached |
| 503 | The run could not be queued — retry shortly |

---

## POST `/api/webhooks/ci/pr`

The **Smart PR Routing** webhook. Point your Git provider's **push** webhook at it; Agnox maps the changed files to the affected tests and starts an Agnox Hosted Run. See [Smart PR Routing](../ai-capabilities/pr-routing) for setup.

> **Pull request events start nothing.** GitHub `pull_request` and GitLab `merge_request` payloads do not list changed files, so they answer `dispatched: false`, reason `pr_webhook_has_no_files`. For pull requests, use [`POST /api/v1/smart-pr`](./public-api-v1.md#smart-pr) with an API key (or [`agnox smart-pr --from-git`](../developer-tools/cli.md#agnox-smart-pr)), or post `changedFiles` here from CI.
>
> **Tokenless:** no GitHub personal access token is needed. Agnox never calls the GitHub API for Smart PR.

```
https://api.agnox.dev/api/webhooks/ci/pr?token=<organization-id>&projectId=<project-id>&env=staging
```

### Query Parameters

| Parameter | Required | Description |
|-----------|----------|-------------|
| `token` | Yes | Your organization ID (identifies the organization — it is **not** a credential) |
| `projectId` | Recommended | Project whose Run Settings are used |
| `env` | No | `prod`, `staging` or `dev` |
| `groupName` | No | Execution group for the run (default `Smart-PR-Run`) |

### Authentication

Every request must prove knowledge of your organization's **webhook secret** (**Settings → Run Settings → Smart PR Routing**, or [`/api/organization/webhook-secret`](./organizations)). Any one of:

| Method | Used by |
|--------|---------|
| `X-Hub-Signature-256` — HMAC-SHA256 of the raw body | GitHub (set the webhook **Secret**) |
| `X-Gitlab-Token` header | GitLab (set the **Secret token**) |
| `X-Agnox-Webhook-Token` header | Custom scripts and other CI systems |
| HTTP Basic auth with the secret as the password | Providers that only support Basic auth |

### Body

A GitHub or GitLab **push** payload (changed files are read from `commits[].added/modified/removed`; no GitHub token is needed), or a custom body. Pull request and merge request payloads do not list files: send `changedFiles` for PR-level triggers.

```json
{ "changedFiles": ["src/auth/login.ts", "src/cart/checkout.ts"] }
```

```bash
curl -X POST "https://api.agnox.dev/api/webhooks/ci/pr?token=$AGNOX_ORG_ID&projectId=$AGNOX_PROJECT_ID" \
  -H "Content-Type: application/json" \
  -H "X-Agnox-Webhook-Token: $AGNOX_WEBHOOK_SECRET" \
  -d '{ "changedFiles": ["src/auth/login.ts"] }'
```

### Response (200 OK)

```json
{
  "success": true,
  "data": {
    "taskId": "pr-...",
    "targetFolder": "tests/auth",
    "targetPaths": ["tests/auth"],
    "routingReason": "ai_selected",
    "reasoning": "Changed files are in src/auth — running the auth suite.",
    "blastRadiusMode": "normal",
    "dispatchedAt": "2026-03-01T10:00:00.000Z"
  }
}
```

### Skipped deliveries (200 OK, nothing dispatched)

A delivery that is authentic but cannot or should not start a run is acknowledged with `200` so webhook delivery logs stay green, and the reason says why:

```json
{ "success": true, "data": { "dispatched": false, "reason": "branch_filtered", "branch": "feature/login" } }
```

| `reason` | Cause |
|----------|-------|
| `branch_filtered` | The push branch is outside the project's **Allowed branches** (`smartPrBranches`; exact names, `*` within one path segment, `**` across segments) |
| `pr_webhook_has_no_files` | A GitHub `pull_request` or GitLab `merge_request` event without `changedFiles`. A `hint` field explains the fix: use a push webhook or POST `changedFiles` from CI |
| *(sentence)* | Any other payload without a file list (e.g. native Bitbucket or Azure DevOps events) |

### Errors

| Status | Cause |
|--------|-------|
| 400 | Missing or invalid `token` |
| 401 | Missing or invalid webhook credential |
| 403 | No webhook secret configured, Smart PR Routing is disabled, or monthly **Agnox Hosted Runs** quota exceeded |
| 404 | Organization not found |
| 429 | Storage limit reached |

---

## POST `/api/webhooks/ci/workflow-run`

The **Pipeline Digest** webhook. Point a GitHub **Workflow runs** webhook at it. When a workflow run completes, Agnox sends one Slack message for the whole run: every job and shard of the run group `<workflow> #<run number>`. See [Slack → Pipeline Digest](../integrations/slack#pipeline-digest) for what the digest contains and how to turn it on.

> **Tokenless:** no GitHub personal access token is needed. The digest is built from the results the jobs reported to Agnox, and it uses no AI tokens.

```
https://api.agnox.dev/api/webhooks/ci/workflow-run?token=<organization-id>
```

In GitHub, go to the repository (or organization) **Settings → Webhooks → Add webhook**:
- Set this URL as the **Payload URL**.
- Set **Content type** to `application/json`.
- Set **Secret** to the organization's webhook secret.
- Under events, select only **Workflow runs**.

### Query Parameters

| Parameter | Required | Description |
|-----------|----------|-------------|
| `token` | Yes | Your organization ID (identifies the organization — it is **not** a credential) |
| `projectId` | No | Project of the runs. Default: the project whose runs carry the run id or the group, else the organization's first project. A project of another organization answers `404` |
| `env` | No | Only runs of this environment. Omitted: the environment of the pipeline run's newest run. A pipeline that tests several environments needs one webhook, or one `agnox digest --env`, for each |

### Authentication

The same as [`POST /api/webhooks/ci/pr`](#post-apiwebhookscipr): `X-Hub-Signature-256` (GitHub signs every delivery with the webhook **Secret**), `X-Gitlab-Token`, `X-Agnox-Webhook-Token`, or HTTP Basic auth with the secret as the password.

### What happens

1. Only `workflow_run` deliveries with `action: "completed"` send anything. GitHub's `ping` and the `requested` / `in_progress` actions are acknowledged without sending.
2. The jobs of the run are found by `workflow_run.id`. `@agnox/playwright-reporter` and `agnox report upload` record it on every job as the CI run id (`GITHUB_RUN_ID`), whatever run group the job reported, so jobs with a custom `AGNOX_GROUP_NAME` or `--group` are found too. Runs recorded without a run id (older reporters) are found by the run group `"<workflow_run.name> #<workflow_run.run_number>"`, falling back to `workflow.name`. That is the group the reporter and `agnox report upload` give every job of the run by default.
3. The org's **Pipeline Digest** setting (`slackDigestEvents`) decides whether this verdict is sent.
4. The delivery is deduplicated by organization, project, pipeline run and `workflow_run.run_attempt`. The pipeline run is the CI run id when the jobs carry one, else the run group, so this webhook and [`agnox digest`](../developer-tools/cli#agnox-digest) never post the same attempt twice. A redelivery of the same attempt is not posted again. A re-run of failed jobs is a new attempt and gets its own digest.
5. The pass rate is compared with the previous run of the same workflow: the newest earlier run with the same CI workflow name (`GITHUB_WORKFLOW`), else the newest earlier group with the same name before `#`.

### Response (200 OK)

```json
{
  "success": true,
  "data": {
    "dispatched": true,
    "channels": { "slack": { "sent": true, "status": 200 } },
    "groupName": "Nightly #42",
    "runId": "47960683846",
    "projectId": "64f…",
    "digest": {
      "groupName": "Nightly #42",
      "runId": "47960683846",
      "verdict": "BLOCKED",
      "passRate": 97.6,
      "passRateDelta": -1.8,
      "previousGroupName": "Nightly #41",
      "blockingFailures": 4,
      "newFailures": 2,
      "suspectedRegressions": 1,
      "quarantinedFailures": 1,
      "flakyTests": 2,
      "jobs": 3,
      "url": "https://agnox.dev/dashboard?projectId=64f…&groupName=Nightly+%2342"
    }
  }
}
```

### Skipped deliveries (200 OK, nothing sent)

| `reason` | Cause |
|----------|-------|
| `ignored_event` | Not a `workflow_run` delivery (for example GitHub's `ping`) |
| `ignored_action` | A `workflow_run` delivery whose `action` is not `completed` |
| `no_channel_configured` | No Slack webhook is saved, and the [Generic Webhook](../integrations/webhooks.md) is not subscribed to `pipeline.digest.ready` |
| `digest_disabled` | The Pipeline Digest is off (**Settings → Connectors → Slack**) |
| `no_executions_found` | No CI or hosted runs of this run id or group in the project |
| `verdict_filtered` | The Release Gate verdict is not one the organization selected |
| `duplicate_delivery` | A digest was already sent for this run attempt |
| `no_project` | The organization has no project |

### Errors

| Status | Cause |
|--------|-------|
| 400 | Missing or invalid `token`, or a `workflow_run` without `name` and `run_number` |
| 401 | Missing or invalid webhook credential |
| 403 | No webhook secret configured |
| 404 | Organization not found, or `projectId` is not a project of the organization |
| 502 | No channel accepted the digest (Slack and, when subscribed, the Generic Webhook). Redeliver it from GitHub to retry. Each channel gets one attempt here, but GitHub stops waiting after about 10 seconds, so a very slow endpoint shows as a timeout in GitHub's delivery log instead |

For any other CI, run [`agnox digest`](../developer-tools/cli#agnox-digest) as the last step of the pipeline, or call [`POST /api/v1/digest`](./public-api-v1#pipeline-digest).

---

## List Executions

### GET `/api/executions`

List your organization's runs, newest first. Works with an API key — useful to poll the result of a triggered run.

```bash
curl -H "x-api-key: $AGNOX_API_KEY" \
  "https://api.agnox.dev/api/executions?limit=10&status=FAILED,ERROR"
```

| Parameter | Description |
|-----------|-------------|
| `limit` | 1–100 (default 25) |
| `offset` | Number of runs to skip (default 0) |
| `status` | Comma-separated statuses, e.g. `PASSED`, `FAILED,ERROR` |
| `environment` | Environment name, e.g. `staging` |
| `projectId` | Only runs of this project |
| `groupName` | Only runs of this execution group |
| `source` | `agnox-hosted` or `external-ci` |

**Response (200 OK)**

```json
{
  "success": true,
  "data": {
    "executions": [ { "taskId": "run-1a2b3c4d", "status": "PASSED", "...": "..." } ],
    "total": 128,
    "limit": 10,
    "offset": 0
  }
}
```

Runs older than your plan's retention window (7 / 14 / 30 / 90 days) are no longer returned.

---

## Related

- [API Overview →](./api-overview)
- [GitHub Actions & CI/CD →](../integrations/github-actions)
- [Playwright Reporter →](../integrations/playwright-reporter)
