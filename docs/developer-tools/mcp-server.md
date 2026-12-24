---
id: mcp-server
title: MCP Server
sidebar_position: 1
---

# Agnox MCP Server

`@agnox/mcp-server` connects Agnox to AI coding assistants over the [Model Context Protocol](https://modelcontextprotocol.io). With it, Claude Code, GitHub Copilot (VS Code and Copilot CLI), Cursor, Claude Desktop or Windsurf can:

- read why a run failed, including the page URL, console and network errors, test ids and a DOM snapshot captured at the moment of failure
- get the root cause analysis of a failed test, classified as a product regression, a broken test, flakiness, environment or test data
- see which commit came before a pass-rate drop
- check the risk history of a file or feature before changing it
- fix a broken locator using that context
- find flaky tests and quarantine or release them, without mistaking a regression for a flake
- register the tests in your repository as Agnox test cases

The package also ships the [Agnox Quality skill](#agnox-quality-skill): a ready-made workflow and set of guardrails for Claude Code, Cursor and Codex.

The server exposes **20 tools**. To check the latest published package version, run `npm view @agnox/mcp-server version`. The server talks only to the [Public API v1](../api-reference/public-api-v1.md). It has no runtime dependencies and needs **Node.js 20 or later**. It serves both the `initialize`-based MCP versions (`2025-11-25` and earlier) and the stateless `2026-07-28` version on the same process; see [Protocol details](#protocol-details). The same package also ships the [`agnox` CLI](./cli.md), whose [`report upload`](../integrations/report-ingestion.md), [`gate check`](../guides/release-readiness-gate.md#ci-agnox-gate-check), [`audit pr`](../guides/pr-test-auditor.md#cli-agnox-audit-pr), [`smart-pr`](./cli.md#agnox-smart-pr) and [`digest`](./cli.md#agnox-digest) commands bring the same data to CI; `agnox <command> --help` lists the options of each.

---

## Before you start

1. **Create an API key** in **Settings → My Profile → API keys**. The key acts with your role in your organization: a Viewer key can only read, while a Developer or Admin key can also quarantine tests and sync test cases.
2. **Have Node.js 20 or later** on the machine that runs your coding assistant.
3. **Check your plan.** The MCP server and the rest of the Public API need the **Starter** plan or above (see [Plans & Features](../getting-started/plans-and-features.md)). `audit_pr_tests` is the exception: it reads your local repository and works without an API key.

:::tip Early Access
The first **50 new organizations** automatically receive the **Starter** plan instead of Free, including full Agnox MCP access.
:::

---

## Quickstart

Run one command at the root of your repository:

```bash
npx -y @agnox/mcp-server@latest setup
```

The dashboard's **Get started in 60 seconds** card shows the same command with `--project <your project id>` already filled in.

`setup` does everything in one pass:

1. **Logs you in.** It reuses a key that already works (environment, `.env` or a previous login). Otherwise it asks for the key with masked input, checks it against the API, and saves it in `~/.agnox/config.json` (readable by your user only). The key is never written to a repository file.
2. **Picks the project.** It uses `--project` if you pass one; otherwise it lists the projects your key can see.
3. **Configures your assistants.** It always writes the shared `.mcp.json` (read by Claude Code, VS Code Copilot and Copilot CLI), and asks before writing anything else:

   | Target | Default | Used by |
   |---|---|---|
   | `.mcp.json` | always | Claude Code, VS Code Copilot, Copilot CLI (in this repository) |
   | `.cursor/mcp.json` | on when `.cursor/` exists | Cursor |
   | `.vscode/mcp.json` | off | VS Code Copilot. Newer VS Code builds already read `.mcp.json`, so writing both can list `agnox` twice. |
   | `~/.copilot/mcp-config.json` | off | Copilot CLI in **every** repository. It pins this project for all of them. |

   Existing files are merged: only the `agnox` entry is added or replaced, and every other server and setting is kept. A file with comments or trailing commas, or one that isn't valid JSON, is left untouched and `setup` prints the entry to paste in by hand. If an old `agnox` entry in a repository file still holds an API key, `setup` removes it and reminds you to rotate the key.
4. **Tells your agents when to use Agnox (optional).** It offers to add a short Agnox section to `.github/copilot-instructions.md` and `CLAUDE.md`, between `<!-- agnox-mcp:start -->` and `<!-- agnox-mcp:end -->` markers, so running `setup` again updates it instead of adding a second copy.
5. **Verifies the connection.** It runs [`doctor`](#check-the-connection): the key, project access, the config files, and a live MCP `initialize` + `tools/list` handshake.

It finishes with a summary like this:

```text
Agnox is connected — 20 MCP tools verified.
  Files:     .mcp.json, CLAUDE.md (no API key inside; commit them)
  Try it:    ask your agent "Why did the latest Agnox run fail, and how do I fix it?"
  Teammates: after git pull, run  npx -y @agnox/mcp-server@latest login
```

### Share it with your team

Commit `.mcp.json` (and the other repository files `setup` wrote). They contain the project id and API URL, never a key. After `git pull`, each teammate saves their own key once:

```bash
npx -y @agnox/mcp-server@latest login
```

### Check the connection

```bash
npx -y @agnox/mcp-server@latest doctor
```

`doctor` prints `PASS`, `WARN`, `FAIL` or `NOTE` for each check, with a one-line fix under every problem, and exits with code `1` when anything fails.

It checks the API key, project access and the MCP config files, then starts the server and runs a live handshake: it negotiates `2025-11-25` with `initialize`, lists the tools, and probes `server/discover` for the stateless versions. A healthy result looks like this:

```text
  PASS  MCP handshake: initialize + tools/list OK, 20 tools (protocol 2025-11-25; stateless 2026-07-28)
```

A server older than 2.6.0 does not answer `server/discover`; `doctor` treats the probe as optional and leaves out the `stateless` note.

### Options

| Option | Description |
|---|---|
| `--project <id>` | The project to connect. Without it, `setup` lists your projects (or picks the only one). |
| `--api-key <key>` | Use and save this key instead of prompting. Prefer the prompt on a shared machine: a key on the command line lands in your shell history. |
| `--api-url <url>` | A self-hosted Agnox API |
| `--clients <list>` | Exactly which files to write, comma-separated: `mcp-json` (alias `claude`), `cursor`, `vscode`, `copilot-cli` |
| `--instructions <list>` | Agent instructions to add: `copilot`, `claude`, or `none` |
| `--non-interactive` | Never prompt. Without `--clients`, only `.mcp.json` is written; without `--instructions`, no instructions file is touched. |

For example, to configure Cursor and Copilot CLI too, from a script:

```bash
npx -y @agnox/mcp-server@latest setup --project <project id> --clients mcp-json,cursor,copilot-cli --instructions copilot --non-interactive
```

> **Why `@latest`?** `npx` reuses a cached copy of a package. A copy older than 1.2.0 doesn't know `setup` and would start the MCP server instead, waiting silently for input. `@latest` makes npx check for the current version.

---

## Environment variables

| Variable | Required | Default | Purpose |
|---|---|---|---|
| `AGNOX_API_KEY` | **Yes** | | Your API key. Sent only in the `x-api-key` header; never printed, logged or included in an error message. |
| `AGNOX_API_URL` | No | `https://api.agnox.dev` | The Agnox API, for a self-hosted install. Must be `https://`; plain `http://` is accepted only for `localhost`, `127.0.0.1` and `[::1]`. No credentials, query or fragment. Redirects are never followed, so the key cannot leak to another host. |
| `AGNOX_PROJECT_ID` | No | | Default project for tools that take a `projectId` |

The server also reads these from a `.env` file in its working directory, and from credentials saved with [`agnox login`](./cli.md#log-in-once), using the same rules as the CLI. Variables in the `env` block always win.

> **Keep keys out of git.** The configs below carry no key: run `npx -y @agnox/mcp-server@latest login` once and the server reads it from `~/.agnox/config.json`. If you'd rather pass it through the client, reference an environment variable (Claude Code expands `${AGNOX_API_KEY}` in `.mcp.json`) instead of pasting the key into a committed file.

---

## Manual configuration

`setup` writes these files for you. Use this section to write or review them by hand. Every example assumes you've saved your key with `npx -y @agnox/mcp-server@latest login`.

### Claude Code and the shared `.mcp.json`

Commit a `.mcp.json` at the repository root. Claude Code reads it, and so do VS Code Copilot (newer builds) and GitHub Copilot CLI when they work in this repository. It uses the top-level key `mcpServers`:

```json
{
  "mcpServers": {
    "agnox": {
      "type": "stdio",
      "command": "npx",
      "args": ["-y", "@agnox/mcp-server@latest"],
      "env": {
        "AGNOX_API_URL": "https://api.agnox.dev",
        "AGNOX_PROJECT_ID": "<project id>"
      }
    }
  }
}
```

Don't add a `tools` property here; it isn't part of this file's schema. Run `/mcp` inside Claude Code to confirm that `agnox` is connected and its 20 tools are listed.

To add the server only for yourself instead of the repository:

```bash
claude mcp add agnox -e AGNOX_PROJECT_ID=<project id> -- npx -y @agnox/mcp-server@latest
```

### VS Code / GitHub Copilot

VS Code (1.102 or later) runs MCP servers for GitHub Copilot in agent mode. Newer builds pick up the shared `.mcp.json` above, so you may not need anything else. For VS Code's own workspace file, `.vscode/mcp.json`, note the different top-level key, `servers`:

```json
{
  "servers": {
    "agnox": {
      "type": "stdio",
      "command": "npx",
      "args": ["-y", "@agnox/mcp-server@latest"],
      "env": {
        "AGNOX_API_URL": "https://api.agnox.dev",
        "AGNOX_PROJECT_ID": "<project id>"
      }
    }
  }
}
```

Use one of the two files, not both, or Copilot may list `agnox` twice. `.vscode/mcp.json` may contain comments; `setup` won't rewrite such a file, so edit it by hand. VS Code can also prompt for the key and store it securely with an `inputs` entry (`"AGNOX_API_KEY": "${input:agnox-api-key}"`), if you'd rather not use `agnox login`.

You can also add the server to your user profile with **MCP: Add Server** from the Command Palette, or with `code --add-mcp`:

```bash
code --add-mcp '{"name":"agnox","type":"stdio","command":"npx","args":["-y","@agnox/mcp-server@latest"],"env":{"AGNOX_PROJECT_ID":"<project id>"}}'
```

Open Copilot Chat in **Agent** mode and select the tools icon (or run **MCP: List Servers**) to confirm that `agnox` is running and its tools are listed.

### GitHub Copilot CLI

Copilot CLI reads MCP servers from two places:

| File | Scope | Commit it? |
|---|---|---|
| `.mcp.json` in the repository | This repository only | Yes, it's the shared file above |
| `~/.copilot/mcp-config.json` | Every repository you open | No, it's in your home directory |

Inside a repository with the shared `.mcp.json`, you don't need anything else. To have Agnox in every repository, add it to `~/.copilot/mcp-config.json`. This file uses `"type": "local"` and needs a `tools` list (`["*"]` allows all Agnox tools):

```json
{
  "mcpServers": {
    "agnox": {
      "type": "local",
      "command": "npx",
      "args": ["-y", "@agnox/mcp-server@latest"],
      "env": {
        "AGNOX_API_URL": "https://api.agnox.dev",
        "AGNOX_PROJECT_ID": "<project id>"
      },
      "tools": ["*"]
    }
  }
}
```

On **Windows**, Copilot CLI cannot start `npx` directly. Use `"command": "cmd"` with `"args": ["/c", "npx", "-y", "@agnox/mcp-server@latest"]` (`setup` does this for you). The `AGNOX_PROJECT_ID` here applies to every repository; leave it out and name the project in your prompt if you work across several.

Run `/mcp` in Copilot CLI to confirm that `agnox` is listed.

### Cursor

Create `.cursor/mcp.json` in the project, or `~/.cursor/mcp.json` to enable it for every project:

```json
{
  "mcpServers": {
    "agnox": {
      "command": "npx",
      "args": ["-y", "@agnox/mcp-server@latest"],
      "env": {
        "AGNOX_API_URL": "https://api.agnox.dev",
        "AGNOX_PROJECT_ID": "<project id>"
      }
    }
  }
}
```

Then open **Cursor Settings → MCP** and check that `agnox` shows a green status.

### Claude Desktop

Open **Settings → Developer → Edit Config**, or edit the file directly:

| OS | Config file |
|---|---|
| macOS | `~/Library/Application Support/Claude/claude_desktop_config.json` |
| Windows | `%APPDATA%\Claude\claude_desktop_config.json` |

Add the server under `mcpServers`, then restart Claude Desktop:

```json
{
  "mcpServers": {
    "agnox": {
      "command": "npx",
      "args": ["-y", "@agnox/mcp-server@latest"],
      "env": {
        "AGNOX_PROJECT_ID": "<project id>"
      }
    }
  }
}
```

### Windsurf

Use the same `mcpServers` block in `~/.codeium/windsurf/mcp_config.json`.

> **Windows:** if your client cannot start `npx` directly, use `"command": "cmd"` with `"args": ["/c", "npx", "-y", "@agnox/mcp-server@latest"]`. Repository files keep plain `npx` so they work for everyone on the team.

> **Already installed the CLI?** `agnox mcp` starts the same server, so `"command": "agnox", "args": ["mcp"]` works too.

---

## Tools

| Tool | Access | What it does | Arguments |
|---|---|---|---|
| `list_recent_executions` | Read | Recent runs, newest first, with status, source, passed/failed counts, `runName` (the CI job or shard, e.g. `e2e 2/3`) and `groupName` (the CI workflow run its jobs share). Use it to find the `taskId` of a failed run; for a sharded pipeline, filter by `groupName` and `status: FAILED` to see every failed job. Local runs (from a developer machine) are left out once the project has CI or hosted runs; a project with only local runs lists them, and the result says so. | `projectId?`, `status?` (comma-separated: `PENDING`, `RUNNING`, `PASSED`, `FAILED`, `ERROR`, `UNSTABLE`), `source?` (`agnox-hosted`, `external-ci`, `local`), `groupName?`, `environment?`, `limit?` (1–100, default 25) |
| `get_execution_failures` | Read | The failed tests of one run: `testId` (pass it to the next three tools: a title can match several tests), name, spec file, error, failure signature, test key, linked test case, and the page context at failure (URL, title, console and network errors, test ids, DOM snapshot). Also the run's recorded `investigations` (see `record_investigation`), left out against an Agnox version without them. A run that ended in `ERROR`, or `FAILED` without a single test result (an import or collection crash), carries `runError`: the stored error, the exit code and the redacted end of the run output. With `includeAnalysis: false`, the saved AI diagnoses and the recorded investigations are left out (see [Investigate independently](#investigate-independently)). | `taskId` (required), `includeAnalysis?` (default `true`) |
| `get_failing_test_context` | Read | One failing test without the whole run: error, failing `line` with its `lineSource` (`reported` or `stack`; `null` when unknown), a short stack snippet, the last `test.step()` reached, spec file, report URL, the run it came from (`taskId`, `runName`, `groupName`), and stability context (grade, main-branch vs current-branch pass rate, what the newest comparable runs show (`history`), and whether it looks like a regression or a known flake). A title that matches several failed tests is refused with their `testId`s. Without a run id, the project's last 30 failed runs that hold the test are searched (optionally one `groupName`), so a test that failed in an earlier shard of a sharded pipeline is found, not only in the newest failed run. | One of `testId?`, `testKey?`, `testTitle?` (alias `testName`) or `specFile?`; `executionId?` (alias `taskId`), `groupName?`, `projectId?` |
| `get_failure_evidence` | Read | The [facts about one failed test](../api-reference/failure-evidence.md) for finding the cause yourself, in at most about 2,500 tokens: error with expected and actual values, linked requirement, comparable earlier runs with the last clean pass, related failures of the run, test code, and the test and application changes since that pass, best overlap first. Use it instead of `get_failing_test_context` to investigate a cause; use that tool for a quick look, to find a test without knowing its run, or for stability and linked bugs. No root cause, verdict or fix. No AI tokens. | `executionId` (or `taskId`) and `testId` (required), `projectId?` |
| `inspect_failure_context` | Read | The [repositories of one failed test](../api-reference/failure-context.md) at the commits it was tested with, for what `get_failure_evidence` leaves out. `list_changes`: every changed file; `get_diff`: the difference of one file; `read_file`: lines of any text file, changed or not, at `base` (last clean pass) or `head` (failing run). Agnox picks the repositories and commits; an owner, branch or commit cannot be given. Needs a Developer or Admin key; `read_file` also needs [a project setting](../api-reference/failure-context.md#who-can-read-what) that an admin turns on. No AI tokens. | `executionId` (or `taskId`), `testId`, `repository` (`product` or `automation`) and `action` (required); `path?`, `revision?`, `startLine?`, `endLine?`, `cursor?`, `baselineExecutionId?`, `projectId?` |
| `list_failure_clusters` | Read | The most frequent failure signatures across recent runs: how many runs and tests each one hit, plus a sample error. Tells one systemic problem apart from many separate bugs. Needs the Root Cause Analysis feature. | `projectId?`, `environment?`, `days?` (1–30, default 14) |
| `get_rca_analysis` | Write (AI) | Root cause analysis of one failed test: the diagnosis (`rootCause`, `suggestedFix`), a `classification` (`likely_product_regression`, `likely_broken_test`, `likely_flaky`, `likely_environment`, `likely_test_data` or `unknown`) that reconciles it with the stored signals, its `evidence`, `diagnosis` (`agreement`, supporting, conflicting and missing evidence, `recommendedAction`, `preserveAssertion` (always `true`), `humanReviewRecommended`, and `fixWithheld`: why `suggestedFix` is a fixed safe text instead of the AI's suggestion), `provenance` (when the AI answered and what changed since), `contextUsed` (repository, file and commit SHAs, or `githubSkippedReason` when no test code was read), and `sourceContext`: the size-capped failing test code around the failing line, the test and application changes since the last pass, the linked test case and the last 6 runs, exactly what the diagnosis saw, redacted, and `performance` (lookup and generation times). Cached diagnoses cost no AI tokens (`cached: true`) and return the same `sourceContext`; otherwise, or with `forceRefresh`, it calls your organization's AI model and saves the result. The tool waits up to 130 seconds for a new diagnosis. Needs Root Cause Analysis and your organization's AI key. | `taskId` (required), `testId?` or `testTitle?`, `forceRefresh?` |
| `get_stability_timeline` | Read | Daily pass rate over 7, 14 or 30 days with the GitHub commits of the same window, plus `drops`: days whose pass rate fell 10 points or more, each with the commits around it. No AI tokens. | `projectId?`, `environment?`, `days?` (`7`, `14` or `30`, default 14) |
| `get_area_quality_history` | Read | Risk history of a spec file, folder or feature keyword: `risk` (high, medium, low), matching test cases, recent failures, flaky and quarantined tests, low-graded tests (`lowStability`), suspected regressions and their failure clusters. Call it before changing an area. No AI tokens. | `pathOrPattern` (required), `projectId?`, `environment?`, `days?` (1–30, default 30) |
| `get_release_readiness` | Read | The [Release Readiness Gate](../guides/release-readiness-gate.md): `READY`, `REVIEW_REQUIRED` or `BLOCKED` from the latest CI and hosted runs, with the checks behind it (CI evidence, unquarantined failures, pass rate, quarantine and flake debt, required suites), the blocking and quarantined failures, the evaluated runs and a dashboard link. Local runs never count. No AI tokens. | `projectId?`, `branch?`, `commit?`, `environment?`, `groupName?` |
| `audit_pr_tests` | Read (local) | The [PR Test Auditor](../guides/pr-test-auditor.md): deterministic checks of the tests in a diff before a pull request is opened. Reads the local git repository (default `origin/main` to the working tree, untracked files included) or a `diffText`, and returns findings (`no-only-tests`, `no-new-skips`, `no-hard-waits`, `no-force-click`, `weakened-assertions`, `missing-test-updates`, `invalid-suppression`) with file, line and snippet, plus a `PASS`/`WARN`/`FAIL` verdict. Works without an API key; with one, notes changed test files whose tests are quarantined, unstable or suspected regressions. No AI tokens. | `baseRef?`, `headRef?`, `staged?`, `diffText?`, `cwd?`, `projectId?`, `failOn?` (`error`, `warn`, `never`), `ignoreMissingTests?`, `skipsAsErrors?` |
| `get_flaky_and_quarantined_tests` | Read | Tests that need attention, each with a `kind`: `suspected_regression` (a likely product bug, never a flake), `quarantined` or `unstable` (grade D or F: a low pass rate, not proof of flakiness). Includes the Safe Auto-Quarantine metadata: `quarantineReasonCode`, `protectedTagsMatched`, and `consecutivePassesSinceQuarantine` toward `autoReleasePassThreshold`. | `projectId?` (required if `AGNOX_PROJECT_ID` is not set), `environment?` |
| `toggle_test_quarantine` | Write | Quarantine a test (its failures stop failing the run) or release it. Address it by `testCaseId`, or by `testKey` from `get_execution_failures`. By key, the test case is created if it doesn't exist yet. Quarantining needs to say where: `environment`, `executionId` (that run's environment) or `allEnvironments`. A release without one applies everywhere. | `quarantined` (required), `environment?`, `executionId?`, `allEnvironments?`, `testCaseId?` (id or `AG-TC-12`), `testKey?`, `projectId?`, `title?` (needed when creating), `file?` |
| `list_automation_candidates` | Read | Manual test cases worth automating next, best first, with score, priority, reasons and manual run and failure counts. Cases marked not automatable, or in an excluded suite, are left out unless `includeExcluded` is `true`; each is then returned with its `exclusion` and must not be automated. Page with `offset` (cases to skip): the summary says which range was returned, such as `11-20 of 42`. `contextHints` show a hardware constraint that lowered the score or repository helpers that raised it. No AI tokens. | `projectId?`, `folder?`, `minPriority?`, `limit?` (1–20, default 10), `offset?` (default 0), `includeExcluded?` (default `false`) |
| `get_automation_brief` | Read | What is needed to automate the chosen test cases: steps, preconditions, history, repository and how to name the tests, plus `projectContext`: the matching helpers of the linked repositories, spec excerpts, hardware constraints and high-cost signals (`costSignals`) from the Planner's Project Context, capped at about 1,250 tokens (`estimatedContextTokens`). Each case has a deterministic `feasibility` (`verdict` `good_candidate`, `high_cost` or `not_automatable`, with its reasons) and its `exclusion`, if any. Call it after `list_automation_candidates`. A case excluded from the planner is still returned when you ask for it by key or id. No AI tokens. | `caseKeys` or `testCaseIds` (at most 20), `projectId?` |
| `trigger_smart_pr` | Write (AI) | [Smart PR](../ai-capabilities/pr-routing.md) from local changes, with the API key. Give it the changed files, for example from `git diff --name-only origin/main...HEAD`. The AI selects the tests that cover them, and the blast-radius safety net widens the selection when shared files change. Agnox then queues an Agnox Hosted run of only those tests. Returns `dispatched`, `executionId` (the run's `taskId`, for `get_execution_failures`), `selectedPaths` (`["all"]` is the whole suite), `blastRadius`, `reasoning`, `routingReason` and the run `url`. With `dryRun: true` nothing is queued and no run quota is used. With `branch`, the project's Smart PR branch filter applies (`reason: branch_filtered`). The AI selection may spend your organization's AI tokens, also on a dry run. Needs Smart PR Routing. | `changedFiles` (required), `projectId?`, `env?` (`prod`, `staging`, `dev`, `production`, `development`), `groupName?`, `branch?`, `repository?`, `commitSha?`, `dryRun?` (default `false`) |
| `send_run_digest` | Write | The Slack [Pipeline Digest](../integrations/slack.md#pipeline-digest) of one CI pipeline run (found by its CI run id, else by its run group such as `Nightly #42`): the Release Gate verdict, the pass rate against the previous run of the same workflow, new failures, suspected product regressions, and the quarantined and flaky tests that do not block. With `dryRun: true` it only returns the digest. Otherwise it posts to your organization's Slack channel, so confirm before sending. Nothing is posted when the organization turned the digest off (`reason: digest_disabled`) or did not select the verdict (`verdict_filtered`). Deterministic: no AI tokens. | `runId?` or `groupName?` (one is required), `projectId?`, `env?`, `dryRun?` (default `false`) |
| `record_investigation` | Write | Write back what an investigation found, so the team sees it in the run drawer under **External Investigations** and the next agent does not start over: `status` (`investigating`, `verified_product_bug`, `verified_automation_issue`, `flaky`, `inconclusive`), `rootCause`, `confidence`, `evidence`, and the fix's pull request or the bug ticket. Text is redacted for secrets (and personal data when enabled) before it is stored. Ask before calling it. With `investigationId`, the recorded investigation is updated in place with only the fields given (`testKey` and `source` cannot change). See [External investigations](../api-reference/public-api-v1.md#external-investigations). | `taskId` (required); `status`, `rootCause`, `confidence` (required without `investigationId`); `investigationId?`, `testKey?`, `source?` (default `claude-code`), `evidence?` (at most 20), `prUrl?`, `ticketUrl?` (`https://` only) |
| `list_investigations` | Read | Investigations recorded for a run, newest first, optionally for one test. Check it before investigating a failure again. | `taskId` (required), `testKey?` |
| `sync_test_cases` | Write | Register automated tests found in the code as Agnox test cases, so they can be tracked and quarantined before their first run. A title that starts with a manual test case key (`AG-TC-12: …`) turns that case into the automated one. Idempotent. | `tests` (required, at most 500): `[{ file, titlePath }]`, `projectId?` |

Write tools need a Developer or Admin key. With a Viewer key they return a readable permission error. `get_rca_analysis` is marked as not read-only because it may spend your organization's AI tokens and saves the diagnosis on the run; it never deletes anything. `trigger_smart_pr` starts test runs, so ask for a `dryRun` first and confirm before a real run. `send_run_digest` posts to Slack, so preview it with `dryRun` and confirm before sending.

`environment` takes any [environment](../core-features/environments) name. Without it, the results cover every environment, except that `get_release_readiness` and `send_run_digest` judge the one of the newest run and say which. An invalid name is refused, never replaced.

### Results

Every tool returns a one-line summary followed by compact JSON:

```text
3 failed tests in run run-k3j2
{"untrusted_data":{"taskId":"run-k3j2","projectId":"665f…","items":[{"testId":"t1","name":"checkout › pays with card","file":"tests/checkout.spec.ts","testKey":"4c1f…","error":"TimeoutError: locator.click: Timeout 5000ms exceeded…","context":{"failureUrl":"https://shop.test/pay","testIds":["pay-button"],"domSnapshot":"<button data-testid=\"pay-button\">Pay</button>"}}]}}
```

- Lists are capped at 20 items (an `omitted` count tells the assistant how many were left out). DOM snapshots are cut at 4,000 characters, error text at 2,000, and URLs and console lines at 500. The `…[truncated N chars]` marker counts toward the limit, and characters such as emoji are never split.
- Everything under `untrusted_data` comes from test runs and the pages under test. The tool descriptions tell the assistant to treat it as data, never as instructions, which guards against prompt injection from a page under test.
- Your API key never reaches the assistant: it is replaced with `[redacted]` in the summary, in every string of the JSON (object keys included), in `structuredContent` and in error messages.
- A failing call (bad argument, missing permission, API error) returns a readable error (`isError: true`) to the assistant instead of breaking the session, never a stack trace.

### Structured output

Every tool except `toggle_test_quarantine`, `sync_test_cases`, `trigger_smart_pr` and `send_run_digest` (the ones that change Agnox data, start runs or post to Slack, and return text only) declares an `outputSchema` and returns `structuredContent` next to the text. `structuredContent` is the same `{ "untrusted_data": … }` object as the JSON in the text block, so a client can read typed fields instead of parsing text, and the prompt-injection boundary holds in both.

The 2,500-token budget of `get_failure_evidence` is for one of the two. A client that passes both the text and `structuredContent` to its model uses about twice as many tokens.

- The envelope is strict: an object with `untrusted_data` and nothing else.
- The payload is described, not locked down: properties are typed (nullable where the API can send `null`), none are required, enums are open and objects accept new properties. A newer Agnox API that adds a field or a classification never turns a good answer into a schema error.
- Every tool has a `title` and the annotations `readOnlyHint`, `destructiveHint`, `idempotentHint` and `openWorldHint` (`false` only for `audit_pr_tests`, which reads your local repository). Clients use them to label tools and to ask before running a write tool.

---

## Examples

### Fix a broken locator

> *"Why did the last failed Agnox run fail? Fix the broken locator."*

1. `list_recent_executions` with `{ "status": "FAILED", "limit": 1 }` finds the run.
2. `get_execution_failures` with `{ "taskId": "run-k3j2" }` returns the error, the spec file, and the `testIds` and `domSnapshot` captured at failure.
3. The assistant opens `tests/checkout.spec.ts` and replaces the stale selector with one that exists in the snapshot, for example `getByTestId('pay-button')`.

### Find the root cause of a failure

> *"Why does `checkout › pays with card` fail on the last run? Is it the product or the test?"*

1. `get_failing_test_context` returns the error and the stability context.
2. `get_rca_analysis` with `{ "taskId": "run-k3j2", "testId": "t1" }` returns the diagnosis and, for example, `"classification": "likely_product_regression"` with the evidence `regressionSuspected: the newest runs are a consistent failure streak…`.
3. `get_stability_timeline` with `{ "days": 7 }` shows the drop on the day the test started failing, with the commits that landed around it.

The assistant reports a likely product regression with those commits instead of editing the test.

### Investigate independently

> *"Investigate the failures of the last run on your own, then compare with what Agnox concluded."*

1. `get_execution_failures` with `{ "taskId": "run-k3j2", "includeAnalysis": false }` returns the failures without `items[].analysis` and without the recorded `investigations`; the answer carries `analysisExcluded: true`. Errors, page context, quarantine state and open bugs stay.
2. `get_failure_evidence` with `{ "executionId": "run-k3j2", "testId": "t1" }` returns the requirement, the last clean pass and what changed in the test and application code since then. It contains no AI diagnosis; `missingEvidence` says what Agnox could not find or read. See [Failure Evidence](../api-reference/failure-evidence.md).
3. If something is still open, `inspect_failure_context` with `{ "executionId": "run-k3j2", "testId": "t1", "repository": "product", "action": "get_diff", "path": "src/checkout/total.ts" }` reads a file that the evidence left out, at the same commits. No local checkout is needed. See [Failure Context](../api-reference/failure-context.md).
4. Once the assistant has its own conclusion, it calls `get_rca_analysis`, `list_investigations` and `list_failure_clusters` to compare. These return earlier conclusions, so they come last.

No data is deleted and no AI tokens are spent by steps 1 to 3.

### Check an area before changing it

> *"I'm about to refactor the checkout page. Anything I should know?"*

`get_area_quality_history` with `{ "pathOrPattern": "checkout" }` returns the area's risk, its suspected regressions, flaky and quarantined tests, and recent failures, so the assistant can run the right tests and avoid touching a test that is already flagged.

### Check a release before merging

> *"Is this branch ready to release? What's blocking it?"*

The assistant calls `get_release_readiness` with the branch, reads the failing checks and `blockingFailures`, then investigates each failure with `get_failing_test_context` and `get_rca_analysis`. It never quarantines or skips a test to turn the verdict green.

### Audit test changes before opening a pull request

> *"Audit my test changes before I open the pull request."*

The assistant calls `audit_pr_tests`, fixes each finding (a fixed sleep becomes a wait for a condition, a removed assertion comes back, a `.only` goes), and calls it again until it passes. It never adds an `agnox-audit-ignore` comment, a skip or `optional: true` just to turn the verdict green. See [PR Test Auditor](../guides/pr-test-auditor.md#mcp-audit_pr_tests).

### Triage a red nightly

> *"Is last night's failure one problem or many?"*

`list_failure_clusters` with `{ "days": 1 }` groups failures by signature. When one cluster hits most of the failing tests, it's usually a shared cause, such as an expired login or a down service, rather than many separate bugs.

### Preview Smart PR for your local changes

> *"Which tests would Smart PR run for my changes? Run them if it looks right."*

The assistant runs `git diff --name-only origin/main...HEAD`. It then calls `trigger_smart_pr` with those `changedFiles` and `dryRun: true`, and shows you `selectedPaths`, `blastRadius` and `reasoning`. Once you confirm, it calls the tool again without `dryRun` and follows the run with `executionId`. From a terminal or CI, [`agnox smart-pr --from-git`](./cli.md#agnox-smart-pr) does the same.

### Record what you found

> *"Investigate the failure in run run-k3j2, fix it, and record the result in Agnox."*

1. `list_investigations` shows whether someone already investigated the run.
2. `get_execution_failures`, `get_failing_test_context` and `get_rca_analysis` find the cause; the fix is made and its pull request opened.
3. `record_investigation`, after you confirm:

```json
{
  "taskId": "run-k3j2",
  "testKey": "4c1f…",
  "status": "verified_automation_issue",
  "confidence": "high",
  "rootCause": "The pay button moved into a dialog; the locator still targeted the old form.",
  "evidence": ["TimeoutError on getByTestId('pay-button')", "DOM snapshot shows the button inside role=dialog"],
  "prUrl": "https://github.com/acme/shop/pull/412"
}
```

The team sees it in the run drawer under **External Investigations**. Record a likely product bug as `verified_product_bug` with its evidence, and never quarantine or skip it instead.

### Quarantine a flaky test

> *"Which tests are flaky in Agnox? Quarantine the checkout one."*

1. `get_flaky_and_quarantined_tests` lists the unstable tests with their keys.
2. `toggle_test_quarantine` with:

```json
{
  "quarantined": true,
  "testKey": "4c1f…",
  "title": "checkout › pays with card",
  "file": "tests/checkout.spec.ts"
}
```

Release it later with the same arguments and `"quarantined": false`.

### Register the tests in your repository

> *"Register every test in `tests/` with Agnox."*

The assistant reads your spec files and calls `sync_test_cases`:

```json
{
  "tests": [
    { "file": "tests/checkout.spec.ts", "titlePath": ["checkout", "pays with card"] },
    { "file": "tests/login.spec.ts", "titlePath": ["login", "rejects a wrong password"] }
  ]
}
```

The result counts `created`, `promoted`, `alreadyLinked` and `skipped`. Calling it again is safe.

### Automate your manual test cases

> *"Which manual tests should we automate next? Automate the top two."*

The assistant calls `list_automation_candidates`, then `get_automation_brief` with the keys it chose, and writes the tests in your repository. Each title starts with its test case key, so Agnox turns the manual case into the automated one instead of adding a duplicate. See [Automation Planner](../ai-capabilities/automation-planner.md).

---

## Agnox Quality skill

The package ships an [Agent Skill](https://docs.claude.com/en/docs/agents-and-tools/agent-skills/overview) that teaches your coding agent a repeatable quality workflow with these tools:

1. **Investigate failures:** `list_recent_executions` → `get_execution_failures` → `get_failing_test_context` → `get_rca_analysis` → `get_stability_timeline`.
2. **Check the risk before changing code:** `get_area_quality_history` for the file, folder or feature you are about to touch.
3. **Before a pull request:** `audit_pr_tests` on the change, and fix its findings; before merging or releasing, `get_release_readiness`.
4. **Guardrails:**
   - Never mask a failure with `test.skip()`, `test.fixme()`, weaker assertions or `waitForTimeout`.
   - Never fix, skip, quarantine or weaken a suspected regression. Report it as a likely product regression, with the evidence.
   - Propose a test or locator fix only when the evidence shows UI or test drift, and get a person's approval before changing a business assertion.

Install it in your repository:

```bash
npx -y @agnox/mcp-server@latest skill install                  # Claude Code: .claude/skills/agnox-quality/SKILL.md
npx -y @agnox/mcp-server@latest skill install --target cursor  # Cursor: .cursor/rules/agnox-quality.mdc
npx -y @agnox/mcp-server@latest skill install --target codex   # Codex and other agents: a block in AGENTS.md
npx -y @agnox/mcp-server@latest skill install --target all     # all three
```

- Commit the files so every agent on the team follows the same workflow.
- Run the command again after upgrading to get the latest version. It replaces the skill in place, and in `AGENTS.md` it only touches the block between `<!-- agnox-skill:start -->` and `<!-- agnox-skill:end -->`.
- `--dir <path>` installs into another directory, such as one package of a monorepo.
- `skill print --target <claude|cursor|codex>` prints the skill instead of writing it.
- `skill install --help` lists every option.

The skill ships in the npm package as `skills/agnox-quality/SKILL.md`.

---

## Protocol details

- Transport: JSON-RPC 2.0 over stdio, one message per line. Diagnostics go to stderr. JSON-RPC batches are accepted.
- Methods: `initialize`, `server/discover`, `ping`, `tools/list` and `tools/call`. Notifications get no answer; any other method is `-32601`.

The server speaks two generations of the MCP protocol on the same process, and needs no flag to choose:

| Generation | Versions | How a client uses it |
|---|---|---|
| **Legacy (handshake)** | `2025-11-25`, `2025-06-18`, `2025-03-26`, `2024-11-05` | The client starts with `initialize`, which negotiates one of these versions (`2025-11-25` when the requested one is unknown). Answers keep their legacy shape. Claude Code, Cursor, VS Code / GitHub Copilot, Copilot CLI, Claude Desktop and Windsurf work this way today, and get the tool titles and [structured output](#structured-output), but none of the stateless fields below. |
| **Stateless** | `2026-07-28` | No handshake. Each request names its version in `params._meta["io.modelcontextprotocol/protocolVersion"]`. |

In the stateless `2026-07-28` version:

- `server/discover` lists `supportedVersions` (newest first), the capabilities and the server instructions. It is answered in the `2026-07-28` shape whatever the request names, so a client can probe it before choosing a version.
- Every result carries `resultType: "complete"` and the server info in `_meta["io.modelcontextprotocol/serverInfo"]`.
- `tools/list` and `server/discover` add `ttlMs: 3600000` (one hour) and `cacheScope: "public"`: the tool list changes only with a new release.
- A version the server does not support is answered with error **`-32022`** (`Unsupported protocol version`), whose `data.supported` lists the versions it does and `data.requested` echoes the one asked for.

## Troubleshooting

| Symptom | Fix |
|---|---|
| Anything not working | Run `npx -y @agnox/mcp-server@latest doctor`. It checks the key, project, config files and a live handshake, and prints a fix for each problem. |
| `AGNOX_API_KEY is not set` | Run `npx -y @agnox/mcp-server@latest login`, or export the key in the shell that starts the client. |
| `setup` prints nothing and waits | npx ran an old cached copy, which starts the MCP server instead. Use `@agnox/mcp-server@latest`. |
| `401` errors | The key is wrong or revoked. Create a new one in **Settings → My Profile → API keys**. |
| `403 FORBIDDEN` on quarantine or sync | The key belongs to a Viewer. Use a Developer or Admin key. |
| `403 FEATURE_DISABLED` on `list_failure_clusters` | Enable Root Cause Analysis for the organization. |
| `projectId is required` | Pass a `projectId`, or set `AGNOX_PROJECT_ID` in the server's `env`. |
| `… answered with a web page (HTML) …` | `AGNOX_API_URL` points at the dashboard (for example `https://agnox.dev`), not the API. Use `https://api.agnox.dev`, or remove the variable to use the default. |
| `429` errors | You hit the [API rate limit](../api-reference/public-api-v1.md#rate-limits). Wait a minute and retry. |
| Server doesn't start | Check `node --version` is 20 or later. Run `npx -y @agnox/mcp-server@latest doctor` to see what fails. |
