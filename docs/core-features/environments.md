---
id: environments
title: Environments
sidebar_position: 1.1
description: How Agnox keeps the results, test health, quarantine and release gate of each environment apart, how environments are named, and how to manage them in Run Settings.
---

# Environments

Most teams run the same tests in several places: QA, staging, production, a customer's cloud. Agnox keeps them apart. A test that is flaky or quarantined in `qa` says nothing about `production`, and a green `qa` never releases a quarantine that `production` still needs.

---

## Naming an environment

An environment needs no registration. Name it on the run, and it exists:

| Where the run comes from | How to name it |
|---|---|
| [Playwright reporter](../integrations/playwright-reporter) | `environment: 'universe'`, or `AGNOX_ENVIRONMENT=universe` |
| [`agnox report upload`](../integrations/report-ingestion) | `--env universe`, or `AGNOX_ENVIRONMENT=universe` |
| `agnox trigger`, [`POST /api/ci/trigger`](../api-reference/ci-and-webhooks) | `--env universe`, `config.environment` |
| [Schedules](./scheduling) and **Run Test** | The **Environment** field |

The same rule applies everywhere:

- Names are trimmed and lower-cased: `QA` and `qa` are one environment.
- A name has 1–32 letters, digits, `-` or `_`, and starts with a letter or digit.
- **A run that names none is recorded as `production`.** Hosted runs and schedules always need one, so a run never tests production by omission.
- **An invalid name is refused**, never replaced: the API answers `400`, the CLI and MCP tools stop with an error, and the reporter prints an error and doesn't report the run. Your tests still run.

> **Tests of several environments in one pipeline?** Name the environment in every job. A job that leaves it out reports to `production`.

---

## What is kept per environment

| | Per environment |
|---|---|
| **[Stability and quarantine](./stability-and-quarantine)** | Grade, failure streak, likely regressions, automatic quarantine and its release count |
| **[Release Readiness Gate](../guides/release-readiness-gate)** | Judges one environment. Without a filter, the one of the newest run |
| **[Pipeline Digest](../integrations/slack#pipeline-digest)** | One digest per environment of a pipeline run |
| **Recurring failures and AI analysis** | Correlations and stability reports are made for one environment when one is chosen |
| **[Test cycles](./test-cycles)** | A cycle with an environment only takes results of its runs |
| **[Smart PR](../ai-capabilities/pr-routing)** | The failure history that guides the test selection |

The **Executions** and **Stability** pages have an environment filter. On **Stability**, **All environments** shows a summary: a test is listed as quarantined when it is quarantined anywhere, with its lowest grade.

### Quarantine

A quarantine applies where you say:

- **From a run**, the run's environment is preselected. Choose **All environments** to quarantine the test everywhere.
- **From Test Cases**, or from Stability with **All environments** selected, you choose the environment first.
- **All environments** means every environment the project has now. A new environment always starts clean.

---

## Managing environments

**Settings → Run Settings → General → Environments** lists the environments of the project: the ones you added and the ones its runs reported. Admins can:

- **Add** an environment before its first run.
- **Edit** its label, and the **base URL** that Agnox Hosted runs test (injected as `BASE_URL`).
- **Make default**: preselected in **Run Test**, and used by Smart PR and automated cycle items when none is named. It doesn't change where your CI runs are recorded.
- **Archive** an environment you no longer use. It disappears from the pickers, its history stays, and CI runs that name it are still accepted.

A name can't be changed after the environment exists, because results are stored under it. Change the label instead.

The **Dev**, **Staging** and **Production** URLs of Run Settings are the base URLs of `development`, `staging` and `production`: changing one changes the other.

### API

| Method | Path | Description |
|---|---|---|
| GET | `/api/projects/:id/environments` | `{ environments, defaultEnvironment }`. Each environment has `slug`, `label`, `baseUrl?`, `archived`, `configured` (`false` when only runs reported it) and `lastRunAt` |
| PATCH | `/api/projects/:id` | Admin. `environments`: the whole configured list, each `{ slug, label?, baseUrl?, archived? }`. `defaultEnvironment`: a name, or `null` for none |

In `PATCH`, an entry without `baseUrl` keeps its URL, and `null` removes it. A configured environment can't be left out of the list (`400`): archive it. If someone else changed the environments in the meantime, the answer is `409`; read the list again and retry.

---

## Related

- [Stability & Safe Auto-Quarantine](./stability-and-quarantine)
- [Release Readiness Gate](../guides/release-readiness-gate)
- [Playwright Reporter](../integrations/playwright-reporter)
