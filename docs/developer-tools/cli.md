---
id: cli
title: Agnox CLI
sidebar_position: 2
---

# Agnox CLI

`agnox` brings Agnox to your terminal and CI pipelines. Use it to list runs, print the failures of a run, trigger a run and wait for its result, upload JUnit XML or Allure results from any test framework, gate a release on the [Release Readiness Gate](../guides/release-readiness-gate.md), audit the tests in a pull request with the [PR Test Auditor](../guides/pr-test-auditor.md), and export manual test cases as Playwright spec skeletons.

It ships in the same npm package as the [MCP server](./mcp-server.md), talks only to the [Public API v1](../api-reference/public-api-v1.md), and needs **Node.js 20 or later**.

> **Two packages, two jobs.** [`@agnox/agnox-cli`](https://www.npmjs.com/package/@agnox/agnox-cli) (`npx @agnox/agnox-cli@latest init` / `push`) only scaffolds and pushes the Docker image for **Hosted** test runs. Everything on this page, the `agnox` command for the API and the MCP server, comes from **`@agnox/mcp-server`**. If you report runs from your own CI with the Playwright reporter, you don't need `@agnox/agnox-cli` at all.

---

## Installation

Run it with `npx`, without installing. Every command runs straight from the package:

```bash
npx -y @agnox/mcp-server@latest --help
```

Or install it globally:

```bash
npm install -g @agnox/mcp-server
agnox --help
```

Or add it to a project, so CI uses a pinned version:

```bash
npm install -D @agnox/mcp-server
npx agnox --help
```

> The package name is `@agnox/mcp-server` and the installed command is `agnox`. With `npx`, a CLI command such as `setup`, `runs` or `login` after the package name runs the CLI; with no command, the package starts the MCP server.

### Help for one command

Every command, command group and subcommand takes `--help` or `-h`:

```bash
agnox audit pr --help
agnox gate check -h
agnox report upload --help
npx -y @agnox/mcp-server@latest skill install --help
```

It prints the usage line, every option with its default and the environment variable it falls back to, the exit codes and a few examples, then exits `0`. It needs no API key. A group such as `agnox report --help` lists its subcommands, and `agnox help <command>` prints the same text. When an option is not recognised, the error names the command's help, for example `Run agnox gate check --help.` Help needs `@agnox/mcp-server` 2.4.1 or later; earlier versions answered subcommand help with `Unknown option '--help'`.

## Configuration

The CLI uses three settings:

| Variable | Required | Default | Purpose |
|---|---|---|---|
| `AGNOX_API_KEY` | **Yes** | | API key from **Settings → My Profile → API keys** |
| `AGNOX_API_URL` | No | `https://api.agnox.dev` | The Agnox **API** host, for a self-hosted install (`https://` only, except for localhost). Not the dashboard URL. A trailing `/api`, `/api/v1` or `/api/executions/ingest` is removed. |
| `AGNOX_PROJECT_ID` | No | | Default project, used when `--project` is omitted |

They are read from these places, in this order:

1. **Environment variables**, which always win.
2. **A `.env` file in the current directory.** Only the three names above are read, and nothing in your environment is overridden.
3. **Credentials saved by `agnox login`.**

### Log in once

```bash
npx -y @agnox/mcp-server@latest login
# Agnox API key: ********************
# Logged in to api.agnox.dev (3 projects). Saved to /home/you/.agnox/config.json
```

In a terminal, `login` prompts for the key without echoing it. In a script, or in a terminal that can't prompt (Git Bash / mintty), pass it with `--api-key "<your key>"`. `agnox login` checks the key against the API first and saves nothing if the key is rejected. For a self-hosted install, add `--api-url https://agnox.example.com`. The file is created readable by your user only (mode `0600` on macOS and Linux). Delete `~/.agnox/config.json` to log out.

### Or use a `.env` file

```bash
# .env in your project (keep it out of git)
AGNOX_API_KEY=<your key>
AGNOX_PROJECT_ID=<project id>
```

> **Key and URL stay together.** An `AGNOX_API_URL` from `.env` is used only together with the `AGNOX_API_KEY` from the same file. A key from your environment or from `agnox login` is never sent to a URL that a `.env` file supplies. This way, a `.env` in a repository you cloned can't redirect your key to another server. The CLI prints a notice when it ignores such a URL.

Results go to stdout and diagnostics to stderr, so you can pipe `--json` output into `jq` safely.

---

## Commands

| Command | Description |
|---|---|
| `agnox runs list` | Table of recent runs |
| `agnox runs failures <taskId>` | Failed tests of one run |
| `agnox trigger` | Start a hosted run, and optionally wait for it to finish |
| `agnox smart-pr` | Smart PR with the API key: the AI selects the tests for your changed files (from `git diff` or a list) and Agnox runs only those, or previews the selection with `--dry-run` |
| `agnox digest` | Send the Slack Pipeline Digest of a CI pipeline run: the Release Gate verdict, the pass rate against the previous run and new failures, in one message (`--dry-run` to preview) |
| `agnox report upload` | Upload JUnit XML or Allure results as a run |
| `agnox gate check` | Release Readiness Gate: `READY`, `REVIEW_REQUIRED` or `BLOCKED` for CI |
| `agnox audit pr` | PR Test Auditor: flags focused or skipped tests, hard waits, forced clicks and weakened assertions in a pull request diff (no API key needed) |
| `agnox export-specs` | Write Playwright skeletons for manual test cases |
| `agnox setup` | Log in, pick a project, and configure Claude Code, VS Code, Copilot CLI and Cursor for this repository |
| `agnox doctor` | Check the key, project, MCP config files and a live MCP handshake |
| `agnox login` | Check an API key and save it in `~/.agnox/config.json` |
| `agnox skill install`, `agnox skill print` | Install (or print) the Agnox Quality skill for Claude Code, Cursor or Codex |
| `agnox mcp` | Run the MCP server on stdio |
| `agnox --help`, `agnox --version` | Every command, and the version |
| `agnox <command> [<subcommand>] --help` | Options, defaults, environment variables, exit codes and examples of one command (`-h` works too). See [Help for one command](#help-for-one-command) |

Every command also runs through npx without installing, for example `npx -y @agnox/mcp-server@latest report upload junit.xml` or `npx -y @agnox/mcp-server@latest skill install`: the command runs and exits. Run without a command, the package starts the MCP server instead (that is how MCP clients launch it).

### `agnox setup`

Connects the current repository and your AI coding assistants to Agnox in one step: logs in, picks a project, writes the MCP config for Claude Code, VS Code Copilot, Copilot CLI and Cursor, optionally adds an Agnox section to `.github/copilot-instructions.md` and `CLAUDE.md`, then runs `doctor`.

```bash
npx -y @agnox/mcp-server@latest setup [--project <id>] [--api-key <key>] [--api-url <url>]
                                      [--clients mcp-json,cursor,vscode,copilot-cli]
                                      [--instructions copilot,claude|none] [--non-interactive]
```

| Option | Description |
|---|---|
| `--project <id>` | Project to connect. Without it, the projects your key can see are listed (the only one is picked automatically). |
| `--api-key <key>` | Use and save this key. Without it, a working key from the environment, `.env` or `agnox login` is reused, or you're prompted (masked). |
| `--api-url <url>` | A self-hosted Agnox API |
| `--clients <list>` | Files to write: `mcp-json` (`.mcp.json`, alias `claude`), `cursor` (`.cursor/mcp.json`), `vscode` (`.vscode/mcp.json`), `copilot-cli` (`~/.copilot/mcp-config.json`). Interactive default: `.mcp.json`, plus Cursor when `.cursor/` exists. |
| `--instructions <list>` | Add the Agnox section to `copilot` (`.github/copilot-instructions.md`), `claude` (`CLAUDE.md`), or `none` |
| `--non-interactive` | Never prompt. Writes only `.mcp.json` unless `--clients` says otherwise. |

Only the `agnox` entry of each file is added or replaced; other servers and settings are kept. API keys are never written to repository files. A file with comments or trailing commas, or invalid JSON, is left untouched and the entry to paste is printed instead. Exit code `1` if any check fails or a file was left untouched. See the [MCP Quickstart](./mcp-server.md#quickstart) for the full walkthrough.

### `agnox doctor`

```bash
npx -y @agnox/mcp-server@latest doctor [--project <id>]
```

Checks, in order:

| Check | Passes when |
|---|---|
| API key | A key is found (environment, `.env` or `agnox login`) and the API accepts it |
| Project | `--project`, `AGNOX_PROJECT_ID` or the project in `.mcp.json` is visible to the key |
| Config files | Each of `.mcp.json`, `.cursor/mcp.json`, `.vscode/mcp.json` and `~/.copilot/mcp-config.json` that exists parses (JSONC is fine), has a valid `agnox` entry for that client's schema, and no repository file holds an API key |
| MCP handshake | The server answers `initialize` and lists all 20 tools over stdio |

Each problem prints a one-line fix. Exit code `0` when nothing fails, `1` otherwise.

### `agnox runs list`

```bash
agnox runs list [--project <id>] [--status <s>] [--source <s>] [--group <name>] [--limit <n>] [--json]
```

Prints recent runs, newest first, with task id, name (the CI job or shard, when the run has one), status, source, start time, duration and passed/failed counts.

| Option | Description |
|---|---|
| `--project <id>` | Project to list (default `AGNOX_PROJECT_ID`, else every project) |
| `--status <s>` | Comma-separated filter: `PENDING`, `RUNNING`, `PASSED`, `FAILED`, `ERROR`, `UNSTABLE` |
| `--group <name>` | Only runs of this run group, e.g. every job of one CI workflow run (`"E2E #42"`) |
| `--limit <n>` | How many runs to show (default 25; the API caps this at 100) |
| `--json` | Print the API data as JSON |

```bash
agnox runs list --status FAILED --limit 5
agnox runs list --group "E2E #42" --status FAILED
```

### `agnox runs failures`

```bash
agnox runs failures <taskId> [--json]
```

Prints one block per failed test: name, spec file, failure signature and the first lines of the error. With `--json`, it prints the full failure data, including the page context captured at the moment of failure.

```bash
agnox runs failures run-k3j2
```

### `agnox trigger`

```bash
agnox trigger --image <img> --command <cmd> --env <environment>
              [--project <id>] [--base-url <url>] [--folder <path>]
              [--wait] [--timeout <sec>] [--json]
```

Starts a run on Agnox's hosted runners.

| Option | Description |
|---|---|
| `--image <img>` | **Required.** Docker image that contains your tests |
| `--command <cmd>` | **Required.** Command that runs them, for example `npx playwright test` |
| `--env <environment>` | **Required.** Name of the [environment](../core-features/environments), e.g. `staging` or `qa` |
| `--project <id>` | Project to run in (default `AGNOX_PROJECT_ID`) |
| `--base-url <url>` | Base URL of the application under test |
| `--folder <path>` | Test folder to run (default: all tests) |
| `--wait` | Poll every 5 seconds until the run finishes, then exit with its result |
| `--timeout <sec>` | Give up waiting after this many seconds (default 1800) |
| `--json` | Print the started run, or with `--wait` the finished run, as JSON |

```bash
agnox trigger --image ghcr.io/acme/e2e:latest \
  --command "npx playwright test" --env staging --wait
# Started run run-k3j2; waiting for it to finish…
# Run run-k3j2 PASSED — 120 passed, 0 failed in 4m 10s
```

### `agnox smart-pr`

```bash
agnox smart-pr (--files <a,b,...> | --from-git [base]) [--project-id <id>] [--env <environment>]
               [--group <name>] [--branch <name>] [--repository <name>] [--commit-sha <sha>]
               [--dry-run] [--json]
```

Runs [Smart PR](../ai-capabilities/pr-routing.md) with your API key and calls [`POST /api/v1/smart-pr`](../api-reference/public-api-v1.md#smart-pr). It needs no webhook secret. The AI selects the tests that cover the changed files, and Agnox queues an Agnox Hosted run of only those tests.

| Option | Description |
|---|---|
| `--files <a,b,...>` | Comma-separated changed files, relative to the repository root |
| `--from-git [base]` | Read the changed files from `git diff --name-only <base>...HEAD` (default base `origin/main`), with the current branch and the `HEAD` commit. Accepts `--from-git <base>` or `--from-git=<base>` |
| `--project-id <id>` | Project whose run settings and tests to use (default `AGNOX_PROJECT_ID`, else the organization's first project). `--project` works too |
| `--env <environment>` | [Environment](../core-features/environments) to test: `prod`, `staging`, `dev` or any other one with a base URL. Default: the project's default environment, else staging, else dev, else prod |
| `--group <name>` | Run group (default `Smart-PR-Run`) |
| `--branch <name>` | Branch of the change. It is checked against the project's Smart PR branch filter. With `--from-git`, the default is the current branch. A detached CI checkout uses the CI's branch variable (`GITHUB_HEAD_REF`, `CI_COMMIT_REF_NAME`…), or sends no branch |
| `--repository <name>` | Repository, e.g. `acme/shop` (default `GITHUB_REPOSITORY` or `CI_PROJECT_PATH`) |
| `--commit-sha <sha>` | Commit of the change (with `--from-git`, the default is `HEAD`) |
| `--dry-run` | Preview the selection. Nothing is queued and the run quota is not used. The AI selection still runs |
| `--json` | Print the API answer as JSON |

Use exactly one of `--files` or `--from-git`. `--from-git` compares commits, so uncommitted edits are not included: commit them first, or list them with `--files`. When the git range has no changed files, the command prints that and exits 0 without calling Agnox.

```bash
agnox smart-pr --from-git --dry-run
# Smart PR preview (dry run): nothing was queued.
# Changed files:  2
# Selected tests: 1 path
#   tests/checkout
# Routing:        ai_selected
# Reasoning:      checkout.ts is covered by the checkout specs
# Environment:    staging

agnox smart-pr --from-git origin/develop --env staging
# Smart PR run pr-1764… queued.
# …
# Run:            https://agnox.dev/dashboard?drawerId=pr-1764…
```

When the branch is outside the project's branch filter, the command prints `Not dispatched: …` and exits 0. In GitHub Actions, check out with `fetch-depth: 0` so that `origin/main` exists for `--from-git`.

### `agnox digest`

```bash
agnox digest [--run-id <id>] [--group <name>] [--project-id <id>] [--env <environment>] [--dry-run] [--json]
```

Sends the Slack [Pipeline Digest](../integrations/slack.md#pipeline-digest) of a CI pipeline run and calls [`POST /api/v1/digest`](../api-reference/public-api-v1.md#pipeline-digest). It is one message for every job and shard of the pipeline run. It is deterministic and spends no AI tokens.

The jobs of the pipeline run are found by their CI run id first. `@agnox/playwright-reporter` and `agnox report upload` record that id on every job (`GITHUB_RUN_ID`, GitLab `CI_PIPELINE_ID`, Azure DevOps `BUILD_BUILDID`, Bitbucket `BITBUCKET_PIPELINE_UUID`, CircleCI `CIRCLE_WORKFLOW_ID`, Jenkins `BUILD_TAG`), so jobs with a custom `AGNOX_GROUP_NAME` are found too. Runs recorded without a run id, by older reporters, are found by the run group.

Run it as the last step of the pipeline, after every job has reported its results. It works in any CI. In GitHub Actions, the [Workflow runs webhook](../api-reference/ci-and-webhooks.md#post-apiwebhooksciworkflow-run) sends the same digest without this step.

| Option | Description |
|---|---|
| `--run-id <id>` | CI run id of the pipeline run. Default: the run id of the CI platform the command runs in (see above), unless `--group` is given. `--run-id ""` sends none |
| `--group <name>` | Run group of the pipeline run, used for runs recorded without a run id. Default `AGNOX_GROUP_NAME`, else in GitHub Actions `<workflow> #<run number>` (the group the reporter and `report upload` give the runs). An explicit `--group` may name another pipeline's run, so the CI run id is not added to it. One of `--run-id` and `--group` is required outside a detected CI run |
| `--project-id <id>` | Project of the pipeline run. Default `AGNOX_PROJECT_ID`, else the project whose runs carry the run id or the group. `--project` works too |
| `--env <environment>` | Only runs of this environment. Default: the one of the pipeline run's newest run. A digest covers one environment, so a pipeline that tests several sends one for each |
| `--dry-run` | Print the digest and send nothing. No Slack webhook or Generic Webhook is needed |
| `--json` | Print the API answer as JSON |

The organization's Pipeline Digest setting applies. When the digest is off, or the verdict is not one the organization selected, the command prints why and exits 0. In GitHub Actions it sends `GITHUB_RUN_ATTEMPT`, so the webhook and this command never post the same attempt twice, whether each found the jobs by run id or by group. The digest goes to Slack and, when subscribed to `pipeline.digest.ready`, to the [Generic Webhook](../integrations/webhooks.md). With neither configured, the API answers `422` and the command exits 1.

```bash
agnox digest --group "Nightly #42" --dry-run
# Pipeline Digest preview for Nightly #42 (dry run): nothing was posted.
# Release Gate:  BLOCKED
# Pass rate:     97.6% (▼ 1.8 pts vs Nightly #41)
# Blocking:      4 (2 new, 1 suspected regression)
# Not blocking:  1 quarantined, 2 flaky
# Jobs:          3
# New today (2):
#   checkout › pays with a saved card
#   checkout › pays with a new card
# Suspected regressions (1):
#   login › rejects an expired session
# Open:          https://agnox.dev/dashboard?projectId=64f…&groupName=Nightly+%2342
```

In GitHub Actions, run it in a final job that needs every test job:

```yaml
digest:
  needs: [e2e]
  if: always()
  runs-on: ubuntu-latest
  steps:
    - run: npx -y @agnox/mcp-server@latest digest
      env:
        AGNOX_API_KEY: ${{ secrets.AGNOX_API_KEY }}
```

### `agnox report upload`

```bash
agnox report upload <file|dir|archive.zip>... [--format junit|allure|auto] [--project <id>]
                    [--branch <name>] [--commit-sha <sha>] [--repository <owner/repo>] [--pr <n>]
                    [--run-url <url>] [--ci github|gitlab|azure|bitbucket|jenkins] [--no-ci-detect]
                    [--tool <name>] [--env <environment>] [--group <name>] [--local] [--run-name <name>]
                    [--create-cycle | --cycle <id>] [--metadata-file <path>] [--redact-pii]
                    [--flows-dir <path>] [--fail-on-failure] [--json]
```

Records the results of any test framework (Maestro, Pytest, Selenium, WebdriverIO, Jest, JUnit/TestNG and more) as one finished run, from the JUnit XML or Allure results it writes. Each path is a file, a directory (searched recursively) or a `.zip` archive. The format is detected unless you pass `--format`. Git details (branch, commit, repository, pull request, job link) are read from GitHub Actions, GitLab CI, Azure Pipelines, Bitbucket Pipelines and Jenkins variables; flags override them. In GitHub Actions the run is grouped with the other jobs of the same workflow run (`--group`, else `AGNOX_GROUP_NAME`, overrides it), and `--env` (default `AGNOX_ENVIRONMENT`, else `production`) names the [environment](../core-features/environments). An invalid name stops the upload with exit code `1`.

Upload each device or platform as its own run, so Android and iOS results are counted separately and still appear as one group:

```bash
agnox report upload android/report.xml --tool maestro --run-name Android --env qa
agnox report upload ios/report.xml --tool maestro --run-name iOS --env qa
```

```bash
agnox report upload target/surefire-reports --tool junit5 --branch main --commit-sha "$GIT_COMMIT"
# Uploading 12 report files (84 KB)…
# Run report-1764496800000-1a2b3c4d FAILED — JUnit XML: 148 tests, 145 passed, 2 failed, 1 skipped, 3 flaky in 4m 12s
```

`--metadata-file deploy-manifest.json` (default `AGNOX_METADATA_JSON`) stores a JSON object of run context with the run, such as the deployment or service versions tested: at most 3 levels of nesting and 16 KB, larger metadata is cut, never refused. A file that cannot be read or is not a JSON object stops the command before anything is uploaded. `--redact-pii` (or `AGNOX_REDACT_PII=true`) also redacts personal data from the run; see [Security & Data Storage](../getting-started/security-and-data-storage.md#personal-data).

`--flows-dir .maestro` (default `AGNOX_MAESTRO_FLOWS_DIR`) reads the Maestro flows in that directory and sends their steps with the run, so the automated test case of each flow lists its steps, as `test.step()` titles do for Playwright tests. Each flow is matched to its test by its `name:` or its file name. A command's `label:` is its step; key commands without one get a short title (`Run flow: login`, `Tap on: "Save"`, `Assert visible: "Dashboard"`), and waits, scrolls and scripts are left out unless labelled. `inputText` never shows the text typed, only a `${VARIABLE}` it uses. A flow that cannot be read is skipped with a warning.

```bash
agnox report upload build/report.xml --tool maestro --run-name Android --flows-dir .maestro
# Uploading 1 report file (6 KB) with the steps of 14 Maestro flows…
```

From an `allure-results` directory only `*-result.json` and `*-container.json` are sent, never attachments. Every option, the supported report fields and CI examples are on [JUnit XML & Allure Report Ingestion](../integrations/report-ingestion.md).

### `agnox export-specs`

```bash
agnox export-specs --out <dir> [--project <id>] [--folder <path>] [--force]
```

Exports the project's **manual** test cases as Playwright spec skeletons, one file per top-level folder (for example, a `Checkout` folder becomes `checkout.spec.ts`). Cases outside any folder go to `root.spec.ts`. Automated test cases are skipped, because they already have a spec.

| Option | Description |
|---|---|
| `--out <dir>` | **Required.** Directory to write into. It is created if missing. |
| `--project <id>` | Project to export (default `AGNOX_PROJECT_ID`) |
| `--folder <path>` | Export only this folder, for example `/Checkout` |
| `--force` | Overwrite existing files. Without it, nothing is written if any target file exists. |

Safety rules: only flat, lower-case `*.spec.ts` names are written (at most 500 files, 5 MB each), nothing is written outside `--out`, and symbolic links are never written through.

See [Migrate & export test cases](../core-features/migrate-test-cases.md#export-manual-cases-as-playwright-skeletons) for what a generated file looks like.

### `agnox gate check`

The [Release Readiness Gate](../guides/release-readiness-gate.md) for a pipeline: it prints the project's verdict (`READY`, `REVIEW_REQUIRED` or `BLOCKED`), each check, and the blocking failures, then exits with a code your CI can act on. Local runs never count.

```bash
agnox gate check --group "E2E #42" --env staging
agnox gate check --commit "$GITHUB_SHA" --fail-on-review --format markdown >> "$GITHUB_STEP_SUMMARY"
```

| Option | Description |
|---|---|
| `--project <id>` | Project (default `AGNOX_PROJECT_ID`) |
| `--branch <name>`, `--commit <sha>`, `--env <environment>`, `--group <name>` | Scope: only runs of this branch, commit (SHA or a prefix of at least 4 characters), environment or run group. Without `--commit` or `--group`, the latest run's group (or commit) is evaluated. Without `--env`, only the environment of the newest matching run is judged: pass it when the pipeline tests several |
| `--fail-on-review` | Exit `1` on `REVIEW_REQUIRED` too |
| `--format text\|json\|markdown` | `text` (default), the full API response as `json`, or a `markdown` summary table for `$GITHUB_STEP_SUMMARY` or a pull request comment |

Exit codes: `0` `READY` (and `REVIEW_REQUIRED` without `--fail-on-review`), `1` `BLOCKED` (or `REVIEW_REQUIRED` with `--fail-on-review`), `2` a usage, configuration or network error. Only the verdict goes to stdout.

### `agnox audit pr`

The [PR Test Auditor](../guides/pr-test-auditor.md): it reads the diff of a pull request and reports what weakens the tests: `.only`, new skips, hard waits, `{ force: true }`, removed assertions and empty `catch` blocks in Playwright/JS/TS tests and Maestro flows, plus source changes without test changes. It's deterministic and needs no API key.

```bash
agnox audit pr                                        # origin/main to the working tree, untracked files included
agnox audit pr --base "origin/$BASE_REF" --head HEAD --format github
agnox audit pr --staged --fail-on warn
agnox audit pr --diff-file pr.diff --format json
```

| Option | Description |
|---|---|
| `--base <ref>` | Branch the pull request targets (default `origin/main`) |
| `--head <ref>` | Audit `base...head`. Without it, the merge base is compared with the working tree |
| `--staged` | Audit only the staged changes |
| `--diff-file <path>` | Audit a unified diff file instead of reading git |
| `--fail-on error\|warn\|never` | Lowest severity that exits `1` (default `error`) |
| `--format text\|json\|markdown\|github` | `text` (default), the report as `json`, a `markdown` table for `$GITHUB_STEP_SUMMARY`, or `github` workflow commands for inline pull request annotations |
| `--ignore-missing-tests` | Turn off the `missing-test-updates` rule, for example in a repository that holds only tests |
| `--error-on-skips` | Report new skips as errors |
| `--project <id>` | With `AGNOX_API_KEY`: note changed test files whose tests are quarantined or unstable in Agnox (default `AGNOX_PROJECT_ID`). Informational; an unreachable Agnox never fails the audit |

Exit codes: `0` pass, `1` a finding at or above `--fail-on`, `2` a git, usage or configuration error (for example a shallow clone without the base branch). Suppress a reviewed finding in the code with `// agnox-audit-ignore <ruleId>: <reason>`; the reason is required. See [PR Test Auditor](../guides/pr-test-auditor.md) for every rule.

### `agnox skill`

Installs the [Agnox Quality skill](./mcp-server.md#agnox-quality-skill): the failure investigation workflow and guardrails for your coding agent.

```bash
agnox skill install                         # .claude/skills/agnox-quality/SKILL.md (Claude Code)
agnox skill install --target cursor,codex   # .cursor/rules/agnox-quality.mdc and a block in AGENTS.md
agnox skill print --target cursor           # print instead of writing
```

| Option | Description |
|---|---|
| `--target <list>` | `claude` (default), `cursor`, `codex`, or `all`, comma-separated |
| `--dir <path>` | Install below this directory instead of the current one |

Running it again replaces the skill in place. In `AGENTS.md`, only the block between `<!-- agnox-skill:start -->` and `<!-- agnox-skill:end -->` changes. Symbolic links are never written through.

### `agnox mcp`

Runs the [MCP server](./mcp-server.md) on stdio. It takes no arguments and is configured through the same environment variables.

---

## Exit codes

| Code | Meaning |
|---|---|
| `0` | Success. With `trigger --wait`, the run finished as `PASSED`. A `report upload` was recorded (whatever its result, unless `--fail-on-failure`). |
| `1` | API error, usage error, missing configuration, an invalid report, or a `trigger --wait` timeout |
| `2` | `trigger --wait`: the run finished but didn't pass (`FAILED`, `ERROR` or `UNSTABLE`). `report upload --fail-on-failure`: the uploaded run failed. |

Code `2` lets a pipeline tell "the tests failed" apart from "the pipeline couldn't reach Agnox".

`agnox gate check` has its own codes: `0` ready, `1` blocked, `2` any error (see [`agnox gate check`](#agnox-gate-check)), so a gate that can't reach Agnox never reads as a blocked release. `agnox audit pr` likewise: `0` pass, `1` findings, `2` any error (see [`agnox audit pr`](#agnox-audit-pr)).

## Use in CI

### GitHub Actions

```yaml
- name: Run E2E suite on Agnox
  run: npx -y @agnox/mcp-server@latest trigger --image ghcr.io/acme/e2e:latest --command "npx playwright test" --env staging --wait
  env:
    AGNOX_API_KEY: ${{ secrets.AGNOX_API_KEY }}
    AGNOX_PROJECT_ID: ${{ vars.AGNOX_PROJECT_ID }}
```

The job fails when the run fails, because `agnox` exits with code `2`.

### GitLab CI

```yaml
e2e:
  image: node:22
  script:
    - npx -y @agnox/mcp-server@latest trigger --image $E2E_IMAGE --command "npx playwright test" --env staging --wait --timeout 3600
  variables:
    AGNOX_PROJECT_ID: "665f…"
  # AGNOX_API_KEY comes from a masked CI/CD variable
```

### Upload JUnit XML or Allure results

```yaml
- name: Upload test results to Agnox
  if: always()
  run: npx -y @agnox/mcp-server@latest report upload build/test-results --tool pytest
  env:
    AGNOX_API_KEY: ${{ secrets.AGNOX_API_KEY }}
    AGNOX_PROJECT_ID: ${{ vars.AGNOX_PROJECT_ID }}
```

### Gate a release

```yaml
- name: Release readiness gate
  run: npx -y @agnox/mcp-server@latest gate check --group "${{ github.workflow }} #${{ github.run_number }}" --format markdown >> "$GITHUB_STEP_SUMMARY"
  env:
    AGNOX_API_KEY: ${{ secrets.AGNOX_API_KEY }}
    AGNOX_PROJECT_ID: ${{ vars.AGNOX_PROJECT_ID }}
```

The step fails when the release is `BLOCKED`, and the job summary shows the checks and blocking failures. See [Release Readiness Gate](../guides/release-readiness-gate.md).

### Run Smart PR on a pull request

```yaml
- uses: actions/checkout@v4
  with:
    fetch-depth: 0
- name: Smart PR
  run: npx -y @agnox/mcp-server@latest smart-pr --from-git "origin/$BASE_REF"
  env:
    BASE_REF: ${{ github.base_ref }}
    AGNOX_API_KEY: ${{ secrets.AGNOX_API_KEY }}
    AGNOX_PROJECT_ID: ${{ vars.AGNOX_PROJECT_ID }}
```

Agnox queues a hosted run of only the tests that cover the pull request's committed changes. Add `--dry-run` to only print the selection. See [Smart PR Routing](../ai-capabilities/pr-routing.md#api-key-cli-and-mcp-no-webhook).

### Audit the tests in a pull request

```yaml
- uses: actions/checkout@v4
  with:
    fetch-depth: 0
- name: PR test audit
  run: npx -y @agnox/mcp-server@latest audit pr --base "origin/$BASE_REF" --head HEAD --format github
  env:
    BASE_REF: ${{ github.base_ref }}
```

Errors and warnings appear as annotations on the changed lines, and the step fails on errors. See [PR Test Auditor](../guides/pr-test-auditor.md#github-actions) for the full workflow with a job summary.

### Treat a failed run differently from an outage

```bash
set +e
agnox trigger --image "$IMAGE" --command "npx playwright test" --env staging --wait
code=$?
set -e
if [ "$code" -eq 2 ]; then echo "Tests failed"; exit 1; fi
if [ "$code" -ne 0 ]; then echo "Could not reach Agnox, skipping the gate"; exit 0; fi
```
