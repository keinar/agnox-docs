---
id: webhooks
title: Generic Webhooks
sidebar_position: 12
---

# Generic Outbound Webhooks

Send a JSON payload to any HTTPS endpoint whenever a run finishes, or once per CI pipeline run with its Pipeline Digest: your own service, a Zapier zap, an n8n workflow or a custom alerting system. With a signing secret, every request carries an **HMAC SHA-256** signature so your server can verify it came from Agnox.

---

## Capabilities

| Feature | Description |
|---------|-------------|
| **Two events** | `execution.finished` for every finished run, and `pipeline.digest.ready` once per CI pipeline run attempt. Choose which ones the endpoint receives |
| **Every run source** | Hosted runs, `@agnox/playwright-reporter` runs and JUnit/Allure uploads (`POST /api/v1/reports`). Local runs from a developer machine are not sent |
| **HMAC SHA-256 signing** | With a secret configured, each request includes an `x-agnox-signature: sha256=<hex>` header |
| **Readable payload** | Run name, group, environment (including `qa`), source, project, structured counts and a sanitized first failure |
| **Bounded delivery** | 10-second timeout per attempt; network errors, `429` and `5xx` are retried up to 3 attempts with backoff. Redirects are not followed |
| **Send Test Event** | Posts a signed `webhook.test` event to check your endpoint |

---

## Prerequisites

- An HTTPS endpoint on a public address that accepts `POST` requests with a JSON body. Private, loopback and link-local addresses are rejected when you save and again on every delivery.
- The endpoint must respond with `2xx` within **10 seconds**.

---

## Step 1 — Configure in Agnox

1. In the Agnox dashboard, go to **Settings → Connectors**.
2. Find the **Generic Webhook** card and fill in the fields:

| Field | Value |
|-------|-------|
| **Webhook URL** | Your HTTPS endpoint (e.g. `https://hooks.example.com/agnox`) |
| **Events** | **Run finished** (`execution.finished`) and/or **Pipeline Digest ready** (`pipeline.digest.ready`). At least one |
| **Webhook Secret** | *(Optional)* A random string used to compute the HMAC-SHA256 signature |

3. Click **Save Configuration**.
4. Click **Send Test Event** to post a signed `webhook.test` event to the endpoint.

The secret is stored encrypted (AES-256-GCM) and never returned. Once set, the card shows **Signing secret configured**:

- Saving with the secret field **blank** keeps the stored secret (for example when you only change the URL).
- Typing a new secret replaces it.
- Checking **Remove signing secret on save** removes it; requests are then unsigned.

The API behaves the same way: `PUT /api/integrations/webhook` keeps the stored secret unless the body has a non-empty `secret` or `clearSecret: true`.

### Event subscription

| `events` | What the endpoint receives |
|----------|----------------------------|
| Not set (every webhook saved before subscriptions existed) | `execution.finished` only |
| `["execution.finished"]` | Every finished run |
| `["pipeline.digest.ready"]` | One digest per CI pipeline run attempt, no per-run deliveries |
| `["execution.finished", "pipeline.digest.ready"]` | Both |

An endpoint never receives `pipeline.digest.ready` until you subscribe to it. With the API, send `events` in `PUT /api/integrations/webhook`: an array with at least one of the two names (duplicates are removed; any other value is a `400`). Without `events` in the body, the stored subscription is kept. `GET /api/integrations/webhook` returns `events`.

:::tip Generating a strong secret
Use a cryptographically random string of at least 32 characters:
```bash
openssl rand -hex 32
```
:::

---

## Payload Schema: `execution.finished`

Every run delivery is a POST with this shape:

```json
{
  "event": "execution.finished",
  "executionId": "6750f2c1a8b4e2d3f1a9c001",
  "taskId": "ingest-1764583200000-3f9a1c2b",
  "status": "FAILED",
  "title": "Nightly Checkout",
  "runName": "Nightly Checkout",
  "groupName": "web-shop",
  "environment": "qa",
  "source": "external-ci",
  "projectId": "6750f2c1a8b4e2d3f1a9b777",
  "summary": { "total": 49, "passed": 45, "failed": 3, "skipped": 1, "quarantined": 0 },
  "errorSnippet": "Checkout > pays with card\nError: expect(received).toBe(expected)",
  "startTime": "2026-12-01T11:56:00.000Z",
  "endTime": "2026-12-01T12:00:12.000Z",
  "url": "https://app.agnox.dev/dashboard?drawerId=ingest-1764583200000-3f9a1c2b"
}
```

| Field | Type | Notes |
|-------|------|-------|
| `event` | string | `execution.finished` (or `webhook.test` for **Send Test Event**) |
| `executionId` | string | Execution document ID |
| `taskId` | string \| null | Run ID shown in the dashboard |
| `status` | string | `PASSED`, `FAILED`, `ERROR` or `UNSTABLE` |
| `title` | string | `runName`, else `groupName`, else the test folder |
| `runName`, `groupName` | string \| null | Readable labels sent by the reporter, CLI or trigger |
| `environment` | string \| null | Name of the run's [environment](../core-features/environments) |
| `source` | string | `agnox-hosted` or `external-ci` |
| `projectId` | string \| null | Agnox project ID |
| `summary` | object \| null | Counts from the run's test results; `failed` excludes quarantined failures, which are counted in `quarantined` |
| `errorSnippet` | string \| null | First non-quarantined failure, ANSI-stripped and secret-redacted, at most 300 characters |
| `startTime`, `endTime` | ISO date \| null | Run start and end |
| `url` | string | Link to the run in the Investigation Hub |

---

## Payload Schema: `pipeline.digest.ready`

The [Pipeline Digest](./slack) of one CI pipeline run: every job and shard of the run, with the Release Gate verdict, the pass rate against the previous run of the same workflow, new failures grouped by error, suspected regressions and the tests that do not block. It is the same digest Slack receives, as JSON.

### When it is sent

- **The Pipeline Digest must be on.** When you tick **Pipeline Digest ready** in **Settings → Connectors → Generic Webhook**, the drawer shows the Pipeline Digest presets (**Off**, **Every pipeline run**, **When the Release Gate is not ready**, **Only when the Release Gate is blocked**); saving the webhook saves the choice. It is the same organization setting as **Slack → Pipeline Digest**, so changing it in either drawer changes both. A Slack webhook URL is not required: with the digest on and no Slack URL, only the webhook receives it.
- **The verdict filter applies.** When the run's verdict is not one you selected, neither Slack nor the webhook gets a digest.
- **Something must report that the pipeline finished.** Either the GitHub **Workflow runs** webhook (`POST /api/webhooks/ci/workflow-run`) or `agnox digest` / `POST /api/v1/digest` as the last step of the pipeline. The Slack drawer shows how to set up both.
- **Once per pipeline run attempt.** A digest goes out once for each run attempt (GitHub's `run_attempt`), however many times GitHub redelivers or `agnox digest` runs. A re-run of failed jobs is a new attempt and gets a new digest.
- **Delivery.** The same 10-second timeout, retries (up to 3 attempts for `agnox digest` / `POST /api/v1/digest`; **1 attempt** through the GitHub webhook, because GitHub stops waiting after about 10 seconds) and SSRF rules as `execution.finished`. When Slack and the webhook are both configured, they are sent in parallel. If at least one accepts the digest, the attempt counts as sent and the channel that failed is not retried. If every channel fails, a redelivery sends again.

### Example

```json
{
  "event": "pipeline.digest.ready",
  "projectId": "6750f2c1a8b4e2d3f1a9b777",
  "projectName": "Web shop",
  "groupName": "Nightly #42",
  "runId": "47960683846",
  "runAttempt": 1,
  "workflowName": "Nightly",
  "environment": "staging",
  "branch": "main",
  "commit": "a1b2c3d",
  "verdict": "BLOCKED",
  "gate": {
    "summary": "Blocked: 4 tests failed outside quarantine.",
    "checks": [
      { "id": "unquarantined_failures", "name": "No unquarantined failures", "status": "fail", "summary": "4 tests failed outside quarantine." },
      { "id": "pass_rate", "name": "Pass rate threshold", "status": "pass", "summary": "Effective pass rate 97.6% (164 of 168) meets the 95% minimum." }
    ]
  },
  "passRate": { "rate": 97.6, "passed": 164, "failed": 4, "skipped": 3, "quarantinedFailures": 1, "previousRate": 99.4, "delta": -1.8 },
  "previous": { "groupName": "Nightly #41", "runId": "47960511120", "passRate": 99.4, "verdict": "READY", "url": "https://app.agnox.dev/dashboard?projectId=6750f2c1a8b4e2d3f1a9b777&groupName=Nightly+%2341" },
  "counts": {
    "blockingFailures": 4, "newFailures": 2, "suspectedRegressions": 1, "otherBlockingFailures": 1, "unlistedBlockingFailures": 0,
    "quarantinedFailures": 1, "flakyTests": 2, "jobsFinished": 3, "jobsInProgress": 0
  },
  "jobs": [
    { "taskId": "ingest-1764583200000-3f9a1c2b", "runName": "e2e 1/2", "tool": "playwright", "status": "FAILED", "total": 80, "passed": 78, "failed": 2, "url": "https://app.agnox.dev/dashboard?drawerId=ingest-1764583200000-3f9a1c2b" }
  ],
  "newFailures": [
    {
      "kind": "cluster", "label": "2 tests, same error", "signature": "9f2c41d0", "sampleError": "TimeoutError: locator.click: Timeout 10000ms exceeded.",
      "seenInRuns": 1, "firstSeen": "2026-12-01T11:58:00.000Z", "testCount": 2,
      "tests": [
        { "testKey": "checkout.spec.ts::pays with a saved card", "name": "checkout › pays with a saved card", "file": "checkout.spec.ts", "taskId": "ingest-1764583200000-3f9a1c2b", "runName": "e2e 1/2", "signature": "9f2c41d0", "error": "TimeoutError: locator.click: Timeout 10000ms exceeded.", "url": "https://app.agnox.dev/dashboard?drawerId=ingest-1764583200000-3f9a1c2b" }
      ]
    }
  ],
  "suspectedRegressions": [
    { "testKey": "login.spec.ts::rejects an expired session", "name": "login › rejects an expired session", "file": "login.spec.ts", "taskId": "ingest-1764583200000-3f9a1c2b", "runName": "e2e 1/2", "signature": null, "error": "expect(page).toHaveURL(/login/) failed", "url": "https://app.agnox.dev/dashboard?drawerId=ingest-1764583200000-3f9a1c2b", "kind": "regression", "consecutiveFailures": 3, "failingSince": "2026-11-29T02:00:00.000Z" }
  ],
  "otherBlocking": [],
  "quarantinedTests": ["search › suggests recent queries"],
  "flakyTests": ["cart › updates the badge", "profile › uploads an avatar"],
  "links": {
    "dashboard": "https://app.agnox.dev/dashboard?projectId=6750f2c1a8b4e2d3f1a9b777&groupName=Nightly+%2342",
    "investigationHub": "https://app.agnox.dev/dashboard?drawerId=ingest-1764583200000-3f9a1c2b"
  },
  "generatedAt": "2026-12-01T12:00:03.000Z",
  "sentAt": "2026-12-01T12:00:04.000Z"
}
```

| Field | Type | Notes |
|-------|------|-------|
| `event` | string | `pipeline.digest.ready` |
| `projectId`, `projectName` | string, string \| null | Agnox project of the pipeline run |
| `groupName` | string | Run group the digest covers (for example `Nightly #42`) |
| `runId` | string \| null | CI pipeline run id (`GITHUB_RUN_ID`) when the runs recorded one; `null` when the digest covers a run group |
| `runAttempt` | number \| null | Pipeline run attempt, when the sender gave one (always set by the GitHub webhook) |
| `workflowName`, `environment`, `branch`, `commit` | string \| null | CI context of the runs |
| `verdict` | string | Release Gate verdict: `READY`, `REVIEW_REQUIRED` or `BLOCKED` |
| `gate` | object | Gate `summary` and its `checks` (`id`, `name`, `status`: `pass` / `warn` / `fail`, `summary`) |
| `passRate` | object | Effective pass rate (0-100, `null` without counted tests), counts, and `previousRate` / `delta` (percentage points) against the previous run, `null` when unknown |
| `previous` | object \| null | Previous run of the same workflow (and branch, when known) |
| `counts` | object | Totals: blocking, new and other blocking failures, suspected regressions, blocking failures beyond the listing cap, quarantined failures, flaky tests, finished and in-progress jobs |
| `jobs` | array | One entry per finished job or shard |
| `newFailures`, `otherBlocking` | array | Failure groups: `kind` is `cluster` (tests sharing one error), `job` (failures of one job) or `test`; `testCount` is the group's size |
| `suspectedRegressions` | array | Failing tests flagged as likely product regressions (`kind`: `regression`, or `branch` when failing only on a non-baseline branch), with the failure streak |
| `quarantinedTests`, `flakyTests` | string[] | Failures that do not block: quarantined, or passed after a failed attempt |
| `links.dashboard`, `links.investigationHub` | string \| null | The run group in the dashboard and the first failure in the Investigation Hub |
| `generatedAt`, `sentAt` | ISO date | When the digest was built and when this delivery was sent |

Each list holds at most **50** entries (and each group at most 50 tests); the totals in `counts` and `testCount` are never capped. Test names and errors are ANSI-stripped and secret-redacted. The payload carries no organization id or secret.

---

## Test event

**Send Test Event** posts:

```json
{ "event": "webhook.test", "message": "Test event from Agnox. Real deliveries use the events the webhook subscribes to (execution.finished, pipeline.digest.ready).", "sentAt": "2026-12-01T12:00:00.000Z" }
```

---

## Verifying the Signature

Every event (`execution.finished`, `pipeline.digest.ready`, `webhook.test`) is signed the same way. Agnox computes the signature as:

```
HMAC-SHA256(secret, rawRequestBody)
```

and sends it in the `x-agnox-signature` header as `sha256=<hex>`. Strip the `sha256=` prefix, compute the HMAC over the **raw** body bytes and compare in constant time.

### Node.js Example

```typescript
import crypto from 'crypto';
import express from 'express';

function verifyAgnoxWebhook(rawBody: Buffer, header: string | undefined, secret: string): boolean {
  if (!header?.startsWith('sha256=')) return false;
  const received = Buffer.from(header.slice('sha256='.length), 'hex');
  const expected = crypto.createHmac('sha256', secret).update(rawBody).digest();

  // timingSafeEqual throws when the lengths differ, so check them first
  return received.length === expected.length && crypto.timingSafeEqual(received, expected);
}

const app = express();

app.post('/agnox', express.raw({ type: 'application/json' }), (req, res) => {
  const signature = req.header('x-agnox-signature');

  if (!verifyAgnoxWebhook(req.body, signature, process.env.AGNOX_WEBHOOK_SECRET!)) {
    return res.status(401).send('Invalid signature');
  }

  const payload = JSON.parse(req.body.toString('utf8'));
  // handle payload...
  res.sendStatus(200);
});
```

### Python Example

```python
import hashlib
import hmac

def verify_agnox_webhook(raw_body: bytes, header: str | None, secret: str) -> bool:
    if not header or not header.startswith("sha256="):
        return False
    received = header[len("sha256="):]
    expected = hmac.new(secret.encode(), raw_body, hashlib.sha256).hexdigest()
    return hmac.compare_digest(expected, received)
```

:::info Always use the raw body
Parse the JSON **after** verification. Computing the HMAC over a re-serialised object can produce a different digest.
:::

---

## Troubleshooting

| Issue | Likely Cause |
|-------|-------------|
| `Signature mismatch` | Secret doesn't match, the `sha256=` prefix wasn't stripped, or you're verifying a parsed body instead of the raw bytes |
| No delivery received | Your endpoint took longer than 10 s on every attempt, returned a redirect, or the run was a local run |
| No `pipeline.digest.ready` received | The webhook is not subscribed to it, the Pipeline Digest is off (**Settings → Connectors → Generic Webhook** or **Slack**), the verdict is not one you selected, nothing reported the end of the pipeline (GitHub **Workflow runs** webhook or `agnox digest`), or this run attempt was already sent |
| `execution.finished` stopped arriving | The webhook is subscribed to `pipeline.digest.ready` only |
| `Invalid webhook URL` when saving | The URL is not HTTPS, carries credentials, or resolves to a private address |
| Payload received but no signature header | No secret is configured — set one in **Settings → Connectors → Generic Webhook** |

---

## Related

- [Slack →](./slack)
- [MS Teams →](./ms-teams)
- [Report ingestion →](./report-ingestion)
- [API Reference →](../api-reference/api-overview)
