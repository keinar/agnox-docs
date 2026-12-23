---
id: pr-routing
title: Smart PR Routing
sidebar_position: 5
---

# Smart PR Routing

> **Plan:** Smart PR Routing is included from the **Starter** plan (it starts Agnox Hosted runs), and needs your own AI key. On Free, the switch in Settings → Features shows *Available on Starter* and the webhook answers `403 ENTITLEMENT_REQUIRED`.

Automatically trigger targeted test runs when code is pushed to your repository — routing only the **relevant test folder** based on the changed files.

> **Requires:** `prRouting` feature flag enabled in **Settings → Features**.

---

## Three Ways to Start Smart PR

None of them needs a GitHub personal access token: Agnox never calls the GitHub API for Smart PR. Each one sends the changed files to the same AI selection and starts the same Agnox Hosted run.

| Workflow | Credential | Best for |
|---|---|---|
| **1. Push webhook** (GitHub, GitLab): `POST /api/webhooks/ci/pr` | The project's **Webhook Secret** | Every push, configured once in the Git provider, with an optional [branch filter](#branch-filter) (`smartPrBranches`, `*` and `**` globs) |
| **2. Public API**: [`POST /api/v1/smart-pr`](../api-reference/public-api-v1.md#smart-pr) | `AGNOX_API_KEY` (Developer or Admin key) | A CI step that posts the files of a pull request, on any provider. Rate limit 10 per minute per organization, with an optional `dryRun` |
| **3. CLI and MCP**: [`agnox smart-pr`](../developer-tools/cli.md#agnox-smart-pr), [`trigger_smart_pr`](../developer-tools/mcp-server.md#tools) | `AGNOX_API_KEY` | A terminal, a CI job or a coding agent, reading the files from `git diff` (`--from-git`) or from a list (`--files`). `--dry-run` / `dryRun` previews the selection |

- **Pull request events carry no file list.** A GitHub `pull_request` or GitLab `merge_request` webhook is acknowledged with `dispatched: false`, reason `pr_webhook_has_no_files`, and starts nothing. For pull requests, use workflow 2 or 3, or post `changedFiles` to the webhook from CI.
- **A dry run** (`dryRun: true` or `--dry-run`) queues nothing and does not count against the run quota. The AI selection still runs, so it may spend your organization's AI tokens.
- **`--from-git` compares committed changes only** (`git diff --name-only <base>...HEAD`). Commit your edits first, or list them with `--files`.
- **The branch filter** applies to workflows 2 and 3 only when a branch is sent. `agnox smart-pr --from-git` sends the current branch.

---

## How It Works

When a **push** event or a `changedFiles` list is received:

1. The changed files are extracted from `commits[].added/modified/removed` (GitHub and GitLab push events) or from a custom `changedFiles[]` list. No GitHub token is needed: Agnox never calls the GitHub API for Smart PR.
   - GitHub **pull request** and GitLab **merge request** payloads do not list changed files. They are acknowledged with `dispatched: false` and reason `pr_webhook_has_no_files`. For PR-level triggers, send `changedFiles` from your CI (see [Sending changedFiles from CI](#sending-changedfiles-from-ci)).
   - If the project has **Allowed branches**, a push from any other branch is acknowledged with reason `branch_filtered` (see [Branch filter](#branch-filter)).
2. **CI context** (branch, commit SHA, PR URL) is extracted robustly from both event types with automatic fallbacks (`body.ref`, `body.after`, `body.head_commit.url`). The [Public API](#api-key-cli-and-mcp-no-webhook) takes `branch`, `repository` and `commitSha` fields instead.
3. If a **test manifest** exists for the project, the AI uses it for precise file-to-test mapping. Otherwise, it falls back to folder-level heuristics.
4. The **blast-radius safety net** widens the selection when shared files change (config, fixtures, `global-setup`, `package.json`, auth helpers). It adds the project's always-run patterns, or the whole suite when there are none.
5. A test execution is automatically queued using your project's Run Settings.
6. The response includes the `taskId`, the selected `targetPaths` and the `reasoning` (why those tests were selected). See [Webhook Response](#webhook-response).

---

## GitHub Setup

1. Go to **Settings → Run Settings** and enable the **Smart PR Routing** toggle.
2. Copy the **Webhook URL** displayed in the callout:
   ```
   https://api.agnox.dev/api/webhooks/ci/pr?token=<orgId>&projectId=<projectId>
   ```
3. In **Settings → Run Settings**, click **Generate secret** (admins only) and copy the **Webhook Secret**. It is shown only once. If you lose it, rotate it to get a new one.
4. In your **GitHub** repository, go to **Settings → Webhooks → Add webhook**:
   - **Payload URL:** paste the copied URL
   - **Content type:** `application/json`
   - **Secret:** paste the same **Webhook Secret** from step 3
   - **Events:** select **Just the push event**
   - Click **Add webhook**

> **Push, not pull request:** GitHub *pull request* webhooks do not include changed files. They are acknowledged with `dispatched: false` and reason `pr_webhook_has_no_files`, and never start a run. Use the push event. For pull request triggers, run [`agnox smart-pr --from-git`](#api-key-cli-and-mcp-no-webhook) with an API key, or send `changedFiles` to the webhook from a workflow step:

### Sending changedFiles from CI

```yaml
# .github/workflows/smart-pr.yml (on: pull_request)
- uses: actions/checkout@v4
  with: { fetch-depth: 0 }
- run: |
    FILES=$(git diff --name-only origin/${{ github.base_ref }}...HEAD | jq -R . | jq -sc .)
    curl -sf -X POST "$AGNOX_PR_WEBHOOK_URL"       -H "Content-Type: application/json"       -H "X-Agnox-Webhook-Token: $AGNOX_WEBHOOK_SECRET"       -d "{\"changedFiles\": $FILES, \"ref\": \"${{ github.head_ref }}\", \"after\": \"${{ github.event.pull_request.head.sha }}\", \"repository\": {\"full_name\": \"${{ github.repository }}\"}}"
  env:
    AGNOX_PR_WEBHOOK_URL: ${{ secrets.AGNOX_PR_WEBHOOK_URL }}
    AGNOX_WEBHOOK_SECRET: ${{ secrets.AGNOX_WEBHOOK_SECRET }}
```

The `ref`, `after` and `repository` fields are optional; they record the branch, commit and repository on the run and let the [branch filter](#branch-filter) apply.

### HMAC Signature Verification

Every GitHub delivery is validated using **`X-Hub-Signature-256`** HMAC verification before any processing occurs:

1. GitHub signs the raw request body with your Webhook Secret using HMAC-SHA256.
2. The Agnox backend decrypts the stored secret and computes the expected signature over the same raw body.
3. The computed signature is compared using a **constant-time equality check** to prevent timing attacks.
4. Requests without a valid signature or token are rejected with `401 Unauthorized`, and no task is dispatched.

> **Setup requirement:** A webhook secret is mandatory. Organizations without one receive `403 Forbidden` on every delivery. The `token` URL parameter only identifies your organization and is not a credential.
>
> **Rotation:** Generating a new secret invalidates the previous one immediately, so update your webhooks right away.

---

## GitLab Setup

1. In your **GitLab** project, go to **Settings → Webhooks**.
2. Paste the Webhook URL in the **URL** field.
3. Paste your **Webhook Secret** in the **Secret token** field. GitLab sends it in the `X-Gitlab-Token` header, which Agnox compares in constant time.
4. Under **Trigger**, check **Push events**.
5. Click **Add webhook**.

> **Merge request events** do not list changed files. They are acknowledged with `dispatched: false` and reason `pr_webhook_has_no_files`. For merge requests, run [`agnox smart-pr --from-git`](#api-key-cli-and-mcp-no-webhook) in a GitLab CI job:
>
> ```yaml
> smart-pr:
>   rules: [{ if: $CI_PIPELINE_SOURCE == "merge_request_event" }]
>   script:
>     - git fetch origin "$CI_MERGE_REQUEST_TARGET_BRANCH_NAME"
>     - npx -y @agnox/mcp-server@latest smart-pr --from-git "origin/$CI_MERGE_REQUEST_TARGET_BRANCH_NAME"
> ```
>
> Store `AGNOX_API_KEY` (and `AGNOX_PROJECT_ID`) as masked CI/CD variables.

---

## Bitbucket Setup

Bitbucket webhook payloads do **not** list changed files, so send the file list from a Bitbucket Pipelines step. Sign the body with the Webhook Secret (Agnox verifies `X-Hub-Signature`, the same format Bitbucket uses), or send the secret in `X-Agnox-Webhook-Token`:

```yaml
- step:
    name: Agnox Smart PR Routing
    script:
      - git fetch origin "$BITBUCKET_PR_DESTINATION_BRANCH"
      - FILES=$(git diff --name-only "origin/$BITBUCKET_PR_DESTINATION_BRANCH...HEAD" | jq -R . | jq -sc .)
      - |
        curl -sf -X POST "$AGNOX_PR_WEBHOOK_URL" \
          -H "Content-Type: application/json" \
          -H "X-Event-Key: pullrequest:updated" \
          -H "X-Agnox-Webhook-Token: $AGNOX_WEBHOOK_SECRET" \
          -d "{\"changedFiles\": $FILES, \"repository\": {\"full_name\": \"$BITBUCKET_REPO_FULL_NAME\"}, \"pullrequest\": {\"source\": {\"branch\": {\"name\": \"$BITBUCKET_BRANCH\"}, \"commit\": {\"hash\": \"$BITBUCKET_COMMIT\"}}}}"
```

Or skip the webhook secret: run `npx -y @agnox/mcp-server@latest smart-pr --from-git "origin/$BITBUCKET_PR_DESTINATION_BRANCH"` with `AGNOX_API_KEY` (see [API Key, CLI and MCP](#api-key-cli-and-mcp-no-webhook)).

Store `AGNOX_PR_WEBHOOK_URL` and `AGNOX_WEBHOOK_SECRET` as secured repository variables. The `X-Event-Key` header labels the run as **Bitbucket**. A native Bitbucket webhook (**Repository Settings → Webhooks**, with the Webhook Secret in the **Secret** field) is authenticated and its branch, commit and PR link are recorded. Without a `changedFiles` list, though, the delivery is acknowledged with `dispatched: false` and nothing runs.

---

## Azure DevOps Setup

Azure DevOps service hooks cannot sign payloads, so authenticate with the Webhook Secret instead:

1. In your Azure DevOps project, go to **Project Settings → Service hooks → Create subscription → Web Hooks**.
2. Choose **Pull request created** / **Pull request updated** (or **Code pushed**).
3. Paste the Webhook URL, and either:
   - set **Basic authentication password** to the Webhook Secret (any username), or
   - add the HTTP header `X-Agnox-Webhook-Token:<Webhook Secret>`.

Like Bitbucket, Azure DevOps payloads do not list changed files. Send `changedFiles` from an Azure Pipelines step, keeping the `eventType`/`resource` fields so the run is labelled **Azure DevOps** with its branch, commit and PR link:

```yaml
- script: |
    FILES=$(git diff --name-only "origin/$(System.PullRequest.TargetBranchName)...HEAD" | jq -R . | jq -sc .)
    curl -sf -X POST "$(AGNOX_PR_WEBHOOK_URL)" \
      -H "Content-Type: application/json" \
      -H "X-Agnox-Webhook-Token: $(AGNOX_WEBHOOK_SECRET)" \
      -d "{\"changedFiles\": $FILES, \"eventType\": \"git.pullrequest.updated\", \"resource\": {\"pullRequestId\": $(System.PullRequest.PullRequestId), \"sourceRefName\": \"$(System.PullRequest.SourceBranch)\", \"lastMergeSourceCommit\": {\"commitId\": \"$(Build.SourceVersion)\"}}}"
  displayName: Agnox Smart PR Routing
```

Or, with an API key instead of the webhook secret: `npx -y @agnox/mcp-server@latest smart-pr --from-git "origin/$(System.PullRequest.TargetBranchName)"`. The branch is read from `SYSTEM_PULLREQUEST_SOURCEBRANCH`.

---

## API Key, CLI and MCP (no webhook)

With an API key you need no webhook and no webhook secret, on any Git provider or CI system. All three call [`POST /api/v1/smart-pr`](../api-reference/public-api-v1.md#smart-pr), which makes the same selection as the webhook.

### Public API

```bash
curl -X POST https://api.agnox.dev/api/v1/smart-pr \
  -H "x-api-key: $AGNOX_API_KEY" -H "Content-Type: application/json" \
  -d '{ "changedFiles": ["src/checkout.ts"], "projectId": "<projectId>", "branch": "feature/checkout", "dryRun": true }'
```

- **Key:** a Developer or Admin API key.
- **Rate limit:** 10 requests per minute per organization, the same as triggering a run.
- **Body:** `changedFiles` (required: trimmed, deduplicated, first 500 used), `projectId`, `env`, `groupName`, `branch`, `repository`, `commitSha` and `dryRun`.
- **Response:** `dispatched`, the selected `targetPaths` with `reasoning`, `routingReason` and `blastRadiusMode`. A queued run also returns its `taskId` and `url`.

### CLI in CI or a terminal

```yaml
# .github/workflows/smart-pr.yml (on: pull_request)
- uses: actions/checkout@v4
  with: { fetch-depth: 0 }
- run: npx -y @agnox/mcp-server@latest smart-pr --from-git origin/${{ github.base_ref }}
  env:
    AGNOX_API_KEY: ${{ secrets.AGNOX_API_KEY }}
    AGNOX_PROJECT_ID: ${{ vars.AGNOX_PROJECT_ID }}
```

- **`--from-git [base]`** sends the files of `git diff --name-only <base>...HEAD` (default base `origin/main`), the branch and the `HEAD` commit.
- **Pull request checkouts:** these have a detached `HEAD`, so the branch comes from the CI (`GITHUB_HEAD_REF`, `CI_COMMIT_REF_NAME`…) and the [branch filter](#branch-filter) still applies.
- **Committed changes only:** uncommitted edits are not part of the diff.
- **Other options:** `--files a,b` sends a list instead, `--dry-run` previews the selection and `--json` prints the API answer.

See [`agnox smart-pr`](../developer-tools/cli.md#agnox-smart-pr).

### MCP tool

The [`trigger_smart_pr`](../developer-tools/mcp-server.md#tools) tool lets a coding agent (Claude Code, Copilot, Cursor) preview or run Smart PR for its own changes.

- **Input:** `changedFiles`, plus the optional fields of the Public API.
- **Output:** `dispatched`, `executionId`, `selectedPaths`, `blastRadius` and `reasoning`.
- **Recommended:** ask the agent for a `dryRun` first, then confirm the real run.

### Dry run

`dryRun: true` (or `--dry-run`) returns the selected tests and their reasoning. It queues nothing and does not count against the run quota. The AI selection still runs, so a dry run may spend your organization's AI tokens.

---

## Authentication Reference

| Provider | Credential Agnox checks |
|---|---|
| GitHub | `X-Hub-Signature-256: sha256=<HMAC of raw body>` |
| Bitbucket | `X-Hub-Signature: sha256=<HMAC of raw body>` |
| GitLab | `X-Gitlab-Token: <secret>` |
| Azure DevOps | Basic auth with the secret as the password, or `X-Agnox-Webhook-Token: <secret>` |
| Any other CI | `X-Hub-Signature-256` HMAC, or `X-Agnox-Webhook-Token: <secret>` |

The first credential present decides: if a signature is sent and is wrong, the delivery is rejected even if a valid token is also present. All comparisons are constant-time.

---

## Project Targeting (`?projectId=`)

For organizations with **multiple projects**, append `?projectId=<projectId>` to the webhook URL:

```
https://api.agnox.dev/api/webhooks/ci/pr?token=<orgId>&projectId=<projectId>
```

This parameter is **highly recommended** whenever your organization contains more than one project. Without it, the endpoint falls back to the oldest project in the organization, which will fetch incorrect run settings (docker image, target URLs, environment variables) for the repository triggering the webhook.

Find your Project ID in **Settings → Run Settings → Execution Defaults** or in the URL bar when a project is selected in the dashboard.

> **Tip:** Combine `projectId` with other query parameters for a fully explicit URL:
> ```
> https://api.agnox.dev/api/webhooks/ci/pr?token=<orgId>&projectId=<projectId>&env=staging&groupName=PR-Checks
> ```

---

## Branch Filter

By default every branch can start a Smart PR run. To limit it, list the branches in **Settings → Run Settings → Smart PR Routing → Allowed branches** (saved per project as `smartPrBranches`):

| Entry | Matches |
|-------|---------|
| `main` | Exactly `main` |
| `release/*` | `release/1.2`, not `release/1.2/hotfix` (`*` stays within one path segment) |
| `release/**` | `release/1.2` and `release/1.2/hotfix` |

- `refs/heads/` is stripped from the pushed `ref` before matching. Tag pushes never match.
- A delivery from any other branch answers `200` with `{ "dispatched": false, "reason": "branch_filtered", "branch": "<branch>" }` and starts nothing.
- An empty list allows all branches. A `changedFiles` POST that names no branch is not filtered.
- [`POST /api/v1/smart-pr`](#api-key-cli-and-mcp-no-webhook) and `agnox smart-pr` are filtered only when they send a `branch`. `agnox smart-pr --from-git` sends the current branch, and `--branch` overrides it. Their answer is `{ "dispatched": false, "dryRun": …, "reason": "branch_filtered", "branch": "<branch>" }`.
- The filter belongs to the project the webhook resolves to, so use `?projectId=` when the organization has more than one project.

---

## Environment Pinning (`?env=`)

Append `?env=<name>` to the webhook URL to pin the target [environment](../core-features/environments): `prod`, `staging`, `dev`, or any other environment of the project that has a base URL:

```
https://api.agnox.dev/api/webhooks/ci/pr?token=<orgId>&env=staging
```

The run tests that environment's base URL from your Run Settings and is recorded under it. Without the parameter, the project's default environment is used when it has a URL, then staging → dev → prod. `prod`, `staging` and `dev` fall back the same way when they have no URL; any other environment without one is refused with `422 ENVIRONMENT_URL_MISSING`.

---

## Execution Grouping (`?groupName=`)

Append `?groupName=<My-Group>` to the webhook URL to link the Smart PR executions to a specific Execution Group:

```
https://api.agnox.dev/api/webhooks/ci/pr?token=<orgId>&groupName=PR-Checks
```

Linking Smart PR executions to an Execution Group is **highly recommended**, as it enables the Smart PR runs to participate natively in the **Flakiness Detective** and **Auto-Quarantine** mechanisms. For example, if a test was quarantined in previous runs, the Smart PR run ignores its failure and keeps the PR green. A test that starts failing consistently is treated as a likely regression and is never auto-quarantined, so it still fails the PR.

If omitted, the group name defaults to `'Smart-PR-Run'`.

---

## Test Manifest

Agnox builds a **test manifest** for each project automatically: after every Agnox Hosted Run, the structure of your test suite is recorded, and Smart PR Routing uses it for precise file-to-test routing (e.g., mapping `src/auth/login.ts` → `tests/auth/login.spec.ts`). Until a project has completed its first hosted run, the AI uses generic folder heuristics.

Manifests are kept per project, so projects in the same organization never share routing data.

---

## Webhook Response

```json
{
  "success": true,
  "data": {
    "taskId": "pr-1764…",
    "targetFolder": "tests/api",
    "targetPaths": ["tests/api"],
    "routingReason": "ai_selected",
    "reasoning": "Changed files include API route handlers; routing to API test folder.",
    "blastRadiusMode": "normal",
    "dispatchedAt": "2026-03-04T10:00:00.000Z"
  }
}
```

`targetPaths` of `["all"]` runs the whole suite. `blastRadiusMode: "high"` means shared files widened the selection. For the Public API's answer, see [Smart PR in the Public API](../api-reference/public-api-v1.md#smart-pr).

A delivery that starts nothing still answers `200`, with `dispatched: false` and a `reason`: `branch_filtered` (with `branch`), `pr_webhook_has_no_files` (with a `hint`), or a sentence for other payloads without a file list.

---

## Related

- [AI Configuration & BYOK →](./configuration)
- [Public API v1: Smart PR →](../api-reference/public-api-v1.md#smart-pr)
- [CI & Webhooks API: PR webhook →](../api-reference/ci-and-webhooks.md#post-apiwebhookscipr)
- [Agnox CLI: `agnox smart-pr` →](../developer-tools/cli.md#agnox-smart-pr)
- [MCP Server: `trigger_smart_pr` →](../developer-tools/mcp-server.md#tools)
- [GitHub Actions Integration →](../integrations/github-actions)
- [Running Executions →](../core-features/executions)
