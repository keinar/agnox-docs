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
