---
id: slack
title: Slack Notifications
sidebar_position: 4
---

# Slack Notifications

Receive a Slack message whenever a run finishes, with the run name, environment, results, the first failure and a link to the Investigation Hub. Notifications are sent for hosted runs, Playwright reporter runs and JUnit/Allure report uploads (`POST /api/v1/reports`). Local runs from a developer machine never notify.

---

## Setup

1. Go to **Settings → Connectors**.
2. Under the **Slack** card, paste your Slack **Incoming Webhook URL**.
3. Select which execution statuses should trigger notifications:
   - `PASSED`
   - `FAILED`
   - `ERROR`
   - `UNSTABLE`
4. Click **Save Webhook**.
5. Click **Send Test Message** to post a sample message to the channel.

Only organization admins can change or test the webhook. The URL is stored encrypted (AES-256-GCM) and never returned.

---

## Getting a Slack Webhook URL

1. Go to [api.slack.com/apps](https://api.slack.com/apps) and create a new app.
2. Enable **Incoming Webhooks** in the app settings.
3. Click **Add New Webhook to Workspace** and select the channel.
4. Copy the webhook URL (format: `https://hooks.slack.com/services/...`). Agnox only accepts URLs in this format.

---

## Notification Content

Every message is a Block Kit message with:

| Part | Content |
|------|---------|
| **Header** | Status and the run's title: its run name, else its run group, else its test folder |
| **Status** | `PASSED`, `FAILED`, `ERROR` or `UNSTABLE` |
| **Environment** | The run's environment (`development`, `qa`, `staging`, `production`) |
| **Results** | `passed · failed · skipped` counts, plus quarantined failures when there are any |
| **Source** | Agnox Hosted or External CI (reporter and report-upload runs) |
| **Run / Group / Duration** | Shown when the run has them |
| **First failure** | For a failing run: the first non-quarantined failed test and the first lines of its error. ANSI colour codes are removed and secrets redacted |
| **View Investigation Hub** | Button that opens the run in the execution drawer |

Deliveries have a 10-second timeout and are tried up to 3 times (2 retries with backoff) on network errors, `429` and `5xx` responses. A failed delivery is logged and never affects the run.

---

## Pipeline Digest

A sharded CI pipeline sends one Slack alert per job. The **Pipeline Digest** replaces them with one message per pipeline run, sent when the pipeline finishes:

- **Release Gate** verdict (`READY`, `REVIEW_REQUIRED`, `BLOCKED`) and its reason.
- **Pass rate**, with the change against the previous run of the same workflow on the same branch. Each test counts once, with its latest outcome, so a re-run of failed jobs replaces the earlier failures.
- **New today**: tests that fail now but passed in the previous run. Tests with the same error are grouped.
- **Suspected product regressions**: tests that keep failing (for example "failing 3 runs in a row since Dec 6"). These are likely product bugs, not flaky tests.
- **Still failing**: the other blocking failures, grouped by shared error or by job.
- **Not blocking**: quarantined failures, and flaky tests that failed once and then passed on a retry.
- Buttons that open the pipeline run in Agnox and the Investigation Hub.

The digest is deterministic and uses no AI tokens. Long lists are cut to fit Slack's limits and end with "…and N more", linking to Agnox.

### Which runs are a pipeline run

A pipeline run is a run group named `<workflow> #<run number>`, for example `Nightly #42`. In GitHub Actions, `@agnox/playwright-reporter` and `agnox report upload` give every job and shard this group automatically. The Workflow runs webhook relies on this default name. If you set `AGNOX_GROUP_NAME` or `--group` yourself, send the digest with `agnox digest --group <name>` instead. While the digest is on, those runs skip their per-run Slack alert.

These runs still alert individually:
- Runs without a group, or with a fixed group name such as `web` or `Daily Sanity`.
- Agnox Hosted runs and local runs.

Microsoft Teams and the generic webhook still receive every run.

### Turning it on

1. Go to **Settings → Connectors → Slack** and save a webhook URL.
2. Under **Pipeline Digest**, choose when to send it:
   - **Every pipeline run**
   - **When the Release Gate is not ready** (review required or blocked)
   - **Only when the Release Gate is blocked**
3. Click **Save Webhook**, then **Send Test Digest** to post a sample digest.
4. Send the digest when the pipeline finishes, in one of two ways:
   - **GitHub Actions: Workflow runs webhook.** In the repository (or organization) **Settings → Webhooks → Add webhook**:
     - **Payload URL**: the URL shown under Pipeline Digest, `https://api.agnox.dev/api/webhooks/ci/workflow-run?token=<organization id>`.
     - **Content type**: `application/json`.
     - **Secret**: the organization's webhook secret (generate it under the same panel or in **Settings → Run Settings**).
     - **Events**: **Let me select individual events → Workflow runs**.

     No GitHub token is needed. See [CI and webhooks →](../api-reference/ci-and-webhooks#post-apiwebhooksciworkflow-run).
   - **Any CI: `agnox digest`.** Add it as the last step of the pipeline, after every job reported its results. See [CLI →](../developer-tools/cli#agnox-digest).

In GitHub Actions, the webhook and `agnox digest` send the run attempt, so the same attempt is never posted twice. A re-run of failed jobs is a new attempt and gets its own digest.

---

## Other Connectors

The **Connectors** settings page also has:
- **Jira** — create tickets from the Investigation Hub; descriptions are sent as Atlassian Document Format ([Jira →](./jira))
- **Linear** — create Linear issues from the Investigation Hub or the Auto Bug modal ([Linear →](./linear))
- **Monday.com** — create board items from the Investigation Hub or the Auto Bug modal ([Monday.com →](./monday))
- **Microsoft Teams** — Adaptive Card notifications through a Teams Workflows webhook ([MS Teams →](./ms-teams))
- **Generic Webhook** — signed `execution.finished` POST to any HTTPS endpoint ([Webhooks →](./webhooks))
- **GitHub / GitLab / Azure DevOps / Bitbucket** — personal access tokens for CI context and pull request comments

A **Connected** badge appears once credentials are stored. Admins get a **Test Connection** (or **Send Test**) button on Jira, Linear, Monday.com, the generic webhook, Slack and Teams.

---

## Related

- [MS Teams →](./ms-teams)
- [Webhooks →](./webhooks)
- [Report ingestion →](./report-ingestion)
- [Scheduling →](../core-features/scheduling)
- [Running Executions →](../core-features/executions)
