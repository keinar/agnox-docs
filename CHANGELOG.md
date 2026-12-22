# Changelog

Customer-facing release notes for the Agnox platform and the `@agnox/playwright-reporter` package.
This project adheres to [Semantic Versioning](https://semver.org/).

## [Unreleased]

### Added
- **See which repositories the GitHub App can access.** The connected **GitHub App** card under **Settings → Connectors** now lists the repositories approved on GitHub (`3 selected repositories` with their names, collapsed past 10), or **All repositories**. **Refresh** re-reads access live from GitHub and **Configure on GitHub** opens the installation's settings page, where you add or remove repositories. API: `GET /api/integrations/github-app/repositories` (admins; `{ repositorySelection, repositories, totalCount, truncated, settingsUrl }`).
- **GitHub-side App changes in the Audit Log.** Repositories added to or removed from the GitHub App, and the App being suspended, unsuspended or uninstalled on GitHub, are recorded as `GITHUB_APP_REPOS_CHANGED`, `GITHUB_APP_SUSPENDED`, `GITHUB_APP_UNSUSPENDED` and `GITHUB_APP_UNINSTALLED_EXTERNALLY`. These rows show **GitHub App Webhook** in **By** and the added and removed repository names in the new **Details** column. Audit log entries now carry `actorType` (`user`, `webhook` or `system`) and `actorLabel`.
- **Automation Planner Project Context: several repositories, specs and hardware rules, with 0 AI tokens.** **Project Context** in the Planner header links up to 10 repositories per project (automation, frontend, backend, mobile, firmware or docs), up to 20 specs (pasted or uploaded Markdown / text, 50 KB each) and a list of hardware / non-automatable keywords.
  - **Repository digest:** **Sync Digest** reads the GitHub tree and the small `package.json` / `playwright.config` files, never large files, and keeps frameworks, test folders, helper files and feature words. The GitHub token is never stored with it. A project's CI-detected repository is shown until you link one.
  - **Deterministic ranking:** a case that names a keyword such as `NFC` loses 35 points with a `Constraint: NFC` chip; a case that matches a repository's helpers gains 10 with a `Helpers: controller-settings.page.ts` chip. No LLM is called.
  - **Lean briefs:** the Automation Brief, its prompt and the MCP `get_automation_brief` tool add only the matching helpers, spec sections and constraints, capped at about 1,250 tokens, shown under **Matched Project Context**. API responses add `projectContext`, `estimatedContextTokens`, `scoringMode` and `contextHints`.
  - API: `GET` / `PUT /api/automation-planner/context`, `/context/repos` (add, delete, `/:repoId/sync`) and `/context/specs` (add, edit, delete). **Self-hosted:** run `migrations/062-project-planner-contexts.ts` (the producer creates the same index at startup).
- **Automation Planner feasibility and cost for review meetings (0 AI tokens).** Project Context adds **High cost / heavy setup** keywords (`long wait`, `manual setup`, `third-party approval`…): a matching case loses 15 points with a yellow `High setup: long wait` chip, while hardware keywords keep their −35 and now show red. The Automation Brief opens each case with its key, full title, score, folder path and metadata, then a **Feasibility** card (**Good Candidate**, **High Effort / Cost** or **Likely Not Automatable**, with reasons) where Test Managers can **Mark Not Automatable** or **Keep**; description, preconditions and steps are separate cards, and the prompt, MCP help and matched context fold into a bottom bar. API and MCP briefs add `feasibility`, `exclusion` and `costSignals`; `PUT /api/automation-planner/context` accepts `highCostRules`.
  - **Searchable folder tree:** the Planner **Folder** filter is a tree with search; a parent selects all its sub-folders. **Exclude a suite or folder** is wider and no longer clips medium paths.
  - **Already automated list:** the **N already automated** pill opens a searchable list of the project's automated cases with their test file and an **Open Test Case** link. API: `GET /api/ai/automation-planner/automated`.
  - **One repository control:** the old repository chip is gone from the Planner header; a repository saved in Run Settings is shown in **Project Context → Repositories** (**From Run Settings**). **Team Coding Conventions** in Run Settings are now marked optional and link to Project Context.
- **Import test runs from Qase.** On **Test Cycles**, **Import from Qase** lists the runs of a Qase project (project code + API token) and imports the selected ones as completed, read-only cycles with their title, dates, environment and results. Results are matched to test cases imported from Qase by their Qase ID; results without a matching case are counted in the summary. Qase statuses map to Passed, Failed, Blocked, Skipped (`skipped`, `invalid`) and Pending (`untested`); failure comments and defect links are kept. A run is imported once per project, and the API token is never saved or logged. The imported runs count as manual history in the Automation Planner. API: `POST /api/test-cycles/import/qase/preview` and `POST /api/test-cycles/import/qase`. **Self-hosted:** run `migrations/060-test-cycle-import-source.ts` (the producer creates the same index at startup).
- **Maestro steps on test cases (`@agnox/mcp-server` v2.13.0).** `agnox report upload --flows-dir <dir>` (or `AGNOX_MAESTRO_FLOWS_DIR`) reads the Maestro flow files in that directory and sends their steps with the run (`flowSteps` on `POST /api/v1/reports`). Each flow is matched to its test by its `name:` or file name, and its steps become the steps of the synced test case, as `test.step()` titles do for Playwright.
  - **Step titles:** a command's `label:` first; key commands without one get a short title (`Launch app`, `Run flow: login`, `Tap on: "Save"`, `Assert visible: "Dashboard"`); waits, scrolls and scripts are left out unless labelled.
  - **Privacy:** `inputText` never sends the text typed, only a `${VARIABLE}` it uses. Step titles are redacted like the rest of the report.
  - **Robust:** the workspace `config.yaml` is ignored, symbolic links are not followed, and a flow that cannot be read is skipped with a warning; the upload goes ahead.
- **Possible duplicates between manual and automated test cases.** The Test Cases page shows a banner when a manual case looks like a case synced from an automated run (the automated test names its ID, has the same title, or a very similar one). **Review duplicates** lists the pairs: **Link & Merge** keeps the manual case (ID, folder, cycle history, comments and bugs), makes it Automated with the test's link, steps and stability, and removes the synced case; **Not a duplicate** stops offering the pair. API: `GET /api/test-cases/duplicates`, `POST /api/test-cases/duplicates/merge` and `POST /api/test-cases/duplicates/dismiss`. **Self-hosted:** run `migrations/056-test-case-duplicate-dismissals.ts` (the producer creates the same indexes at startup).
- **Compare possible duplicates side by side.** Each pair in **Review duplicates** now compares the steps too (**Steps match**, **Steps differ (4 vs 6)**, **No automated steps**); a similar title whose steps all match is a likely pair. **Compare** (or a click on the pair) opens the manual and automated cases side by side, with titles, keys, paths, severity, tags, description, preconditions and the steps aligned row by row, differences highlighted. **Previous** / **Next** (or ← →) walk the pairs, and **Not a duplicate** / **Link & Merge** move on to the next one. API: `GET /api/test-cases/duplicates/compare`.
- **Merge all "Steps match" duplicates in one click.** **Review duplicates** shows **Merge all "Steps match" (N)** to test managers when pairs have matching steps. A confirmation lists every pair (`AG-TC-2 → AG-TC-12` with titles); on confirm each pair is linked & merged like a single **Link & Merge**. The server checks every pair again: both cases must still be in the project, the manual case unlinked, the automated case synced, the pair not dismissed and its steps all matching. A pair that shares a case with one already merged in the batch, or that changed meanwhile, is skipped, never merged over it. The summary says how many were merged and skipped. API: `POST /api/test-cases/duplicates/bulk-merge` (`{ projectId, pairs: [{ manualId, automatedId }] }` → `{ mergedCount, skippedCount, merged, skippedReasons }`).
- **External run links (`@agnox/playwright-reporter` v2.11.0, `@agnox/mcp-server` v2.12.0).** A run can link to the same run on other platforms, such as its Maestro Cloud run or CI job; the links show as buttons on the run.
  - **Reporter:** the new `externalLinks` option (`{ url, label, provider? }[]`), or `AGNOX_EXTERNAL_LINKS` (JSON array) plus `AGNOX_EXTERNAL_RUN_URL` / `AGNOX_EXTERNAL_RUN_LABEL` for a single link.
  - **CLI:** `agnox report upload --external-run-url <url> --external-run-label <label>` (defaults `AGNOX_EXTERNAL_RUN_URL` / `AGNOX_EXTERNAL_RUN_LABEL`; the label defaults to the platform name or host); more links with `AGNOX_EXTERNAL_LINKS`.
  - **Rules:** `https://` only, a non-empty label, at most 10 links, one per URL. An invalid link is dropped with a warning and never fails the run.
  - **MCP:** `list_recent_executions` returns each run's `externalLinks`.
- **Test cycle bugs on the test case Bugs tab, with live tracker status.** A bug linked on a test cycle item (**Link Bug**, **Create Bug** or a Qase run import) now also shows on its test case's **Bugs** tab, once per bug (same URL or same tracker issue), with an **in cycle** badge linking to that cycle. Bugs already linked in existing cycles appear the first time the tab is opened, no re-linking needed. Each bug shows its cached Monday.com / Jira / Linear status pill. Unlinking a bug from a cycle removes only that cycle's open entry: resolved history and bugs linked on the test case stay, and a bug removed on the test case is not added back. API: `GET /api/test-cases/:id/bug-links` adds `source: 'cycle'`, `cycleId`, `cycleName`, `statusLabel`, `statusColor`, `statusCategory` and `lastSyncedAt`. **Self-hosted:** optionally run `migrations/063-test-case-cycle-bug-links.ts` to mirror existing cycle bugs ahead of time (the producer creates the same index at startup).
- **Open bugs in MCP failure tools (`@agnox/mcp-server` v2.12.0).** `get_execution_failures`, `get_flaky_and_quarantined_tests` and `get_area_quality_history` include `openBugLinks` (bugs still open on the test case), and `get_failing_test_context` includes `bugLinks` and `hasOpenBug`, so an agent can tell a failure is already a tracked bug.

### Changed
- **AI Models catalog refreshed for December 2026.** **Settings → AI Models** now recommends Claude Sonnet 5.6 and Claude Opus 5.6 (Anthropic), GPT-6.2 Sol and GPT-6.3 Astra (OpenAI) and Gemini 4 Carbon (Gemini Deep reasoning, replacing Gemini 4 Argon, which Google retired on 2026-12-15); Gemini 4 Neon is new. Previous-generation and retired models are no longer offered for new selections. Organizations on the recommended defaults move to the new models automatically; saved choices are kept: a saved previous-generation model (Claude Sonnet 5.5 / Opus 5.5 / Sonnet 4.6 / Haiku 4.5, GPT-6.1 Sol, GPT-6 Astra) is still used, and a saved retired or unknown model runs on its replacement or the default. Either way the dropdown keeps showing it with a **Legacy** badge (and, for a retired model, the model its calls run on) so admins can switch. Prices and output limits follow the providers' current pricing pages.
- **Test case drawer opens on Steps.** **Steps** is now the first tab and the default, with **Details** second.
- **Automation Planner leaves automated folders out.** The **Folder**, **Suite** and **Tag** filters list only values of manual test cases the Planner can rank, so folders that hold only synced automated cases (such as `Automated / Maestro Android`) are no longer offered. A case synced from a run stays out of the ranking even if its type was changed to Manual.
- **One report action for Agnox Hosted and External CI runs.** A run's external links (an Allure server, its Maestro Cloud run…) now show as report buttons beside the hosted report button, in the runs table's **Actions** column and in the run drawer's actions. The table shows the first link (with a `+N` badge when there are more); the drawer shows all of them. External links open in a new tab as is, never with an Agnox report token; the hosted report keeps its signed-token flow and stays first.

### Fixed
- **Ask AI works on tests with long titles.** Failure analysis on a Playwright test whose full title (suites › file › test) is longer than 100 characters failed with `414 URI Too Long`, because the title was sent in the URL path and the API router limits path parameters to 100 characters. The dashboard now sends it in the JSON body to the new `POST /api/executions/:executionId/analyze` (`{ testName, forceRefresh? }`), exactly as stored, including a leading empty suite segment, `/` and `%`. **Suggest locator fix** does the same with the new `POST /api/executions/:executionId/locator-suggestions` (`{ testName, refresh? }`). The path forms `.../tests/:testName/analyze` and `.../tests/:testName/locator-suggestions` still work, now for path parameters up to 512 characters (was 100), which also covers long image references with a digest on `GET /api/metrics/:image`.
- **RCA reads the application repository with the GitHub App.** The pinned application change (project **App Repo** + `applicationRevision`) was read only with the GitHub token saved under **Settings → Connectors**, so an expired or missing token dropped it even when the GitHub App was connected. It now uses a short-lived GitHub App installation token (`Contents: Read`, that repository only) when the App is installed on the repository's owner, and falls back to the saved token, and back again, when one of them cannot read it. A "not found" seen with one credential is no longer remembered for the other.
- **No more "Synced in 1 minute".** A timestamp written by the server a moment ago could read *in 1 minute* when the browser's clock was slightly behind, for example right after **Sync Digest** in **Project Context**. Timestamps up to five minutes in the future now read **just now**; run times in the runs list, cards and group headers no longer show a future time either.
- **Automation Planner Sync Digest works with the GitHub App.** **Sync Digest** used only the GitHub token saved under **Settings → Connectors**, so an expired or revoked token failed with *The GitHub token was rejected* even when the GitHub App was connected. It now reads the repository with a short-lived GitHub App installation token (`Contents: Read`, that repository only) when the App is installed on the repository's owner, and falls back to the saved token, and back again, when one of them cannot read it. Errors now say what to fix under **Settings → Connectors**: an invalid or expired token (`401`) versus a repository missing from the App's **Selected repositories** or a missing **Contents: Read** permission (`403` / `404`). A token pasted with a `Bearer ` prefix now works.
- **Settings → Connectors wording.** Error messages, links and docs that still said *Settings → Integrations* now say **Settings → Connectors**, the name in the sidebar. Project Context examples no longer use customer-specific names.
- **Maestro results link to test cases.** A Maestro JUnit report names a flow's test, class and file the same, which left those results without a test key, so they never created or updated test cases. They now do; keys of other tests are unchanged.
- **No empty runs from shards that matched no tests (`@agnox/playwright-reporter` v2.11.1).** With sharding and `--grep` plus `--pass-with-no-tests`, a shard with 0 matching tests no longer creates a `0s` Passed run in Agnox: the reporter prints `[agnox] 0 tests matched — skipping Agnox run` and sends nothing for that shard.

### Security
- **SSO email domains must be verified.** A domain in the SSO configuration is used for sign-in only once the organization proves it owns it: discovery, starting a sign-in and accepting an ID token all ignore a pending domain. Publish the TXT record `_agnox-sso.<domain>` with the value `agnox-sso-verify=<token>` shown in **Settings → Organization → Security & compliance** and press **Verify** (`POST /api/organizations/{orgId}/sso/verify-domain`, admin). A platform operator can verify a domain manually for setups that cannot change DNS quickly (`POST /api/super-admin/orgs/{orgId}/sso/verify-domain`, with a reason, audited). A verified domain belongs to one organization; an unverified claim never blocks its real owner. **Enforce SSO** needs at least one verified domain. Domains configured before this release are marked verified, so existing setups keep working.
- **SSO identities are linked per organization.** The identity provider subject is stored on the membership of the organization whose SSO linked it, not on the user. An identity provider of one organization can no longer resolve or link an account through another organization, and an SSO session cannot switch to another organization (`403 SSO_SESSION_ORG_LOCKED`; sign in to that organization instead).
- **Enforce SSO covers invitations and existing sessions.** When an organization enforces SSO, signing up with its invitation, `POST /api/invitations/accept` and `POST /api/invitations/accept-existing` answer `403 SSO_REQUIRED` with `ssoStartPath` unless the caller is signed in through that organization's SSO; the invitation stays pending and the invite page sends the person to the identity provider, where the pending invitation is used. Password sessions issued earlier stop working in the organization (`401 SSO_REQUIRED`); API keys and platform operators are unaffected.
- **Self-hosted:** run `migrations/051-sso-domain-verification.ts` (`--dry-run` first). It marks existing SSO domains verified, moves `users.ssoIdentities` onto the memberships and updates the indexes. The producer applies the data part at startup too.

## [3.31.0] — 2026-12-10

### Added
- **Enterprise single sign-on (OIDC).** Enterprise organizations can sign in through their own OpenID Connect identity provider. Admins set it up in **Settings → Organization → Security & compliance**: issuer URL, client ID and secret, and the email domains that use it, with a copyable callback URL to register with the provider and **Test connection** to check the provider before saving.
  - **Sign-in:** **Sign in with SSO** on the login page finds the organization from the email domain. The authorization code flow uses PKCE; the ID token's signature, issuer, audience, expiry and nonce are checked, and the email must be verified. No token ever appears in a URL.
  - **Accounts:** with just-in-time provisioning on, a new person gets an account with the default role, within the plan's seats. An existing account is linked only when it is already a member of the organization. Platform operator accounts never sign in through organization SSO.
  - **Enforce SSO:** members can no longer sign in to the organization with a password, and switching into it needs an SSO sign-in of that organization. Accounts created through SSO have no password: a password sign-in answers `SSO_REQUIRED` and the login page switches to SSO.
  - **Security:** the client secret is stored encrypted (AES-256-GCM) and never returned. An email domain belongs to one organization only. Provider URLs must be public `https://` addresses.
  - **API:** `GET`, `PUT` and `DELETE /api/organizations/{orgId}/sso`, and `POST /api/organizations/{orgId}/sso/test` (admins of that organization).
  - **Self-hosted:** set `PUBLIC_API_URL` on the producer (the redirect URI is `${PUBLIC_API_URL}/api/auth/sso/callback`) and run `migrations/050-organization-sso.ts`.
- **Show or hide the password.** The Login, Sign up and invitation sign-in forms have an eye button that shows the password as you type. It never submits the form and works with the keyboard and screen readers.
- **Update an investigation in place (`@agnox/mcp-server` v2.11.0).** `PATCH /api/v1/executions/{taskId}/investigations/{investigationId}` (Developer or Admin key) changes the `status`, `rootCause`, `confidence`, `evidence`, `prUrl` or `ticketUrl` of a recorded investigation, with the same redaction and `https://` rule as recording one; `testKey` and `source` cannot change. In MCP, `record_investigation` with an `investigationId` updates only the fields it is given.
- **Why a run with no test results failed (`@agnox/mcp-server` v2.11.0).** A run that ended in `ERROR`, or `FAILED` with 0 tests, now has a `runError` in `GET /api/v1/executions/{taskId}`, `GET /api/v1/executions/{taskId}/failures` and the MCP `get_execution_failures` tool: the reason, the container's exit code and the end of the run's output (up to 4,000 characters, colour codes removed, secrets redacted, and personal data when that is on). Agnox Hosted runs now store the container's `exitCode`; runs that finished earlier answer `exitCode: null`.
- **Link an existing bug to a failed run.** Paste the URL of a bug that is already open (monday.com, Jira, Linear, GitHub or any other `https://` link) with **Link Bug** in the run drawer. No issue tracker integration is needed. Linked bugs show as badges on the run and in the test case's run history; the provider and key (`SHOP-7`, `#42`, a monday.com item id) are detected from the URL. API: `POST /api/executions/{executionId}/external-issues` (`url`, optional `key`, `title`, `testName`) and `DELETE /api/executions/{executionId}/external-issues/{linkId}`. At most 20 links per run, deduplicated by URL; viewers cannot link. No migration: links are stored on the run.
- **Draft with AI in the Jira, Linear and monday.com ticket modals.** When AI bug reports are enabled for the organization, **Draft with AI** replaces the template with a structured AI bug report (Summary, Steps to Reproduce, Expected vs. Actual, Root Cause, Agnox link). Both fields stay editable; without AI, the template is unchanged.
- **What's New.** Clicking the version in the sidebar opens the release notes, read from this changelog at build time.
- **External investigations: write back what an investigation found (`@agnox/mcp-server` v2.10.0).** Agents, CI jobs and people can now record their conclusion about a failed run or test in Agnox, so the team sees it and the next agent does not start over.
  - **API:** `POST /api/v1/executions/{taskId}/investigations` (Developer or Admin key) with `source`, `status` (`investigating`, `verified_product_bug`, `verified_automation_issue`, `flaky`, `inconclusive`), `rootCause`, `confidence` (`low`, `medium`, `high`), `evidence`, and optional `testKey`, `prUrl` and `ticketUrl` (`https://` only). Strict body with size limits; at most 100 per run (`409`). `GET /api/v1/executions/{taskId}/investigations` lists them, newest first, filtered by `testKey`. Text is redacted for secrets, and for personal data when enabled.
  - **MCP:** new `record_investigation` (write: ask first) and `list_investigations` tools, 18 tools in all. `get_execution_failures` now includes the run's `investigations`, and leaves them out against an older Agnox. The Agnox Quality skill and setup instructions cover both tools.
  - **Dashboard:** the run drawer has a read-only **External Investigations** section: status and confidence badges, source, root cause, evidence and the PR and ticket links.
  - See [Public API v1 → External investigations](docs/api-reference/public-api-v1.md#external-investigations).
- **Run and test metadata (`@agnox/playwright-reporter` v2.10.0, `@agnox/mcp-server` v2.10.0).** A run can carry its context, such as the deployment manifest, feature flags or service versions.
  - **Reporter:** the new `metadata` option and `AGNOX_METADATA_JSON`. `runtimeVersions` (`node`, `playwright`) is added to every run. Each test's Playwright `tags` and `annotations` are sent as its metadata; test case keys are read as before.
  - **CLI:** `agnox report upload --metadata-file <path>` (default `AGNOX_METADATA_JSON`).
  - **Limits:** run metadata at most 3 levels deep and 16 KB, test metadata 2 KB. Larger metadata is cut, largest top-level keys first, or dropped: it never fails or rejects a run. Values are redacted like the rest of the run.
  - **Stored as** `ingestMeta.metadata` on the run and `metadata` on each test result. `metadata` and `redactPii` are new optional fields of `POST /api/ingest/setup` and `POST /api/v1/reports`; older Agnox versions ignore them.
  - See [Playwright reporter → Run and test metadata](docs/integrations/playwright-reporter.md#run-and-test-metadata).
- **Personal data redaction, opt-in (`@agnox/playwright-reporter` v2.10.0, `@agnox/mcp-server` v2.10.0).** Email addresses, phone numbers, payment card numbers (Luhn-checked) and national IDs (US SSN, UK National Insurance number) can be replaced with `[REDACTED:email]`, `[REDACTED:phone]`, `[REDACTED:card]` and `[REDACTED:national-id]`, on top of secret redaction. Off by default.
  - **For the organization:** `redactPii: true` on `PATCH /api/organization` (admin), returned as `privacySettings.redactPii`. Applies to every External CI and uploaded run received from then on, and to every AI prompt. Agnox Hosted run output is still redacted for secrets only.
  - **For one run:** the reporter's `redactPii` option or `AGNOX_REDACT_PII=true` (redacted on the CI runner and again on receipt), or `agnox report upload --redact-pii`. A run can turn it on, never off. The run keeps the setting, so Root Cause Analysis and bug reports about it are redacted too.
  - **Not changed:** test titles and spec file names (run history depends on them; Allure parameter values in a test name stay too), runs stored earlier, and binary artifacts. Pattern-based: other formats are not found, and look-alikes such as `123.456.7890` can be replaced.
  - See [Security & Data Storage → Personal data](docs/getting-started/security-and-data-storage.md#personal-data).
- **Migration 049:** run `migrations/049-external-investigations.ts` (`--dry-run` first). It creates the `external_investigations` indexes (by organization and run, project, and project and test key). The producer also creates them at startup. Run and test metadata and the privacy setting need no migration.
- **Release Gate: shard completeness and test count drop.** Two new checks, after the existing five. No migration: projects without the new policy fields use the defaults.
  - **`shard_completeness`:** run names ending in ` <k>/<N>` (`e2e 1/4`) are grouped by job and shard count, and every shard from 1 to N must have a run. A shard still in progress counts as present, and a re-run shard counts once. The summary and `evidence.missing` name the missing shards (`e2e 2/4`). Severity: `missingShardSeverity`, default `fail`.
  - **`test_count_drop`:** compares the number of tests in the evaluated pipeline with the previous finished pipeline of the same CI workflow and branch. It fails when the count dropped by more than `maxTestCountDropPercent` (default `20`) and the previous pipeline ran at least `testCountDropMinBaseline` tests (default `10`). Severity: `testCountDropSeverity`, default `fail`. `100` turns the check off. Runs without a CI workflow name have no baseline, and the check waits while runs of the pipeline are still in progress.
  - **Heads-up:** both checks default to Blocked, so a project with a missing shard or a large drop now gets `BLOCKED` without a policy change, in `agnox gate check`, the dashboard card and the Pipeline Digest. Set the severity to `warn` in **Settings → Run Settings → Release Gate Policy**, or with `PATCH /api/v1/projects/{projectId}/release-readiness/policy`.
  - See [Release Readiness Gate → Checks](docs/guides/release-readiness-gate.md#checks).
- **`pipeline.digest.ready` Generic Webhook event.** The Pipeline Digest can now go to the Generic Webhook as a signed event (same `x-agnox-signature` HMAC as `execution.finished`), with or without Slack.
  - **Subscription:** **Settings → Connectors → Generic Webhook** has event checkboxes. Ticking **Pipeline Digest ready** shows the Pipeline Digest presets in the same drawer, so the digest can be turned on without connecting Slack; the API field is `integrations.webhook.events` (`execution.finished`, `pipeline.digest.ready`) on `PUT /api/integrations/webhook`. Webhooks saved before this change keep receiving `execution.finished` only, so no receiver gets a new payload unannounced.
  - **When:** the organization's Pipeline Digest setting and verdict selection (shared by the Slack and Generic Webhook drawers) apply to both channels. The GitHub Workflow runs webhook and `POST /api/v1/digest` / `agnox digest` / `send_run_digest` send it once per pipeline run attempt, deduplicated across both channels.
  - **Delivery:** Slack and the webhook are sent in parallel. `dispatched` is `true` when at least one accepted it, and the answer now includes `channels` with the result per channel. `422 SLACK_NOT_CONFIGURED` now means neither Slack nor a subscribed webhook is configured (the code is unchanged); `502 SLACK_DELIVERY_FAILED` means every configured channel refused it. A skipped GitHub webhook delivery reports `no_channel_configured` instead of `slack_not_configured`.
  - See [Webhooks](docs/integrations/webhooks.md).
- **Full run results: `GET /api/v1/executions/{taskId}/results`.** Every test result of a run, not only failures: status, normalized status, duration, attempts, error (8,192 characters at most), error location, failure signature, quarantine flag, steps and linked test case.
  - **Paging:** `limit` (default 100, at most 500), with `offset` or 1-based `page`. Results keep their stored order.
  - **Filter:** `status=PASSED,FAILED,SKIPPED,FLAKY`. `FAILED` covers `failed`, `timedOut` and `interrupted`. `FLAKY` is a pass that needed a retry; the failed attempts before it stay `FAILED` rows with `passedOnRetry: true`.
  - **Counts:** `counts` covers every result of the run, whatever the filter or page.
  - See [Public API v1 → Results](docs/api-reference/public-api-v1.md#results).
- **CI run identity for the Pipeline Digest (`@agnox/playwright-reporter` v2.9.0, `@agnox/mcp-server` v2.9.0).** `@agnox/playwright-reporter` and `agnox report upload` now record the CI pipeline run on every job: its run id (`GITHUB_RUN_ID`, GitLab `CI_PIPELINE_ID`, Azure DevOps `BUILD_BUILDID`, Jenkins `BUILD_TAG`, Bitbucket `BITBUCKET_PIPELINE_UUID`, CircleCI `CIRCLE_WORKFLOW_ID`), its re-run attempt and its workflow name (`ingestMeta.ciContext.runId`, `runAttempt`, `workflowName`). Run groups are unchanged.
  - **Custom group names work with the GitHub webhook:** the Workflow runs webhook finds a run's jobs by `workflow_run.id`, so jobs with a custom `AGNOX_GROUP_NAME` or `--group` get their digest. Runs recorded without a run id are found by their group, as before.
  - **API, CLI and MCP:** `POST /api/v1/digest` takes `runId` (then `groupName` is optional) and accepts `runAttempt` as a numeric string. `agnox digest` takes `--run-id` and sends the CI's run id by default. `send_run_digest` takes `runId`. Answers include the `runId` the digest covers.
  - **One post per pipeline run:** the webhook and `agnox digest` share the same pipeline-run key (the run id, else the group), whichever of the two they used, so the same attempt is never posted twice. A fixed custom group no longer blocks the digests of later pipeline runs.
  - **Previous run:** the pass-rate change and "New today" compare with the previous run of the same CI workflow name, then fall back to the group name before `#`.
  - **No double alerts:** while the digest is on, an External CI run that recorded a CI run id skips its per-run Slack alert, like runs grouped as `<workflow> #<run number>`, so a custom `AGNOX_GROUP_NAME` gets only the digest.
  - **Environment:** with `environment` (`agnox digest --env`), the pipeline run is chosen among runs of that environment only.
  - Test names in the digest no longer start with a stray ` › ` separator.
  - **Migration:** run `migrations/048-ci-run-id-grouping.ts` (`--dry-run` first). It indexes `ingestMeta.ciContext.runId` on executions and moves the `pipeline_digest_deliveries` dedupe index to the pipeline-run key.
- **Slack Pipeline Digest (`@agnox/mcp-server` v2.8.0).** A sharded CI pipeline no longer floods Slack with one alert per job: Agnox sends one message per pipeline run. It is deterministic and uses no AI tokens.
  - **Content:** the Release Gate verdict (`READY`, `REVIEW_REQUIRED`, `BLOCKED`) and its reason, and the pass rate with its change against the previous run of the same workflow. It also lists tests newly failing, suspected product regressions, the failures still blocking (grouped by shared error), and quarantined or flaky failures that do not block. Re-run jobs replace earlier failures.
  - **Setup:** **Settings → Connectors → Slack → Pipeline Digest** (`slackDigestEvents`) sends it on every pipeline run, when the gate is not ready, or only when it is blocked. **Send Test Digest** posts a sample. While the digest is on, External CI runs grouped as `<workflow> #<run number>` skip their per-run Slack alert. Other runs, Microsoft Teams and the generic webhook are unchanged.
  - **GitHub Actions webhook:** `POST /api/webhooks/ci/workflow-run?token=<organization id>`, subscribed to **Workflow runs** and signed with the organization's webhook secret, sends the digest when the workflow completes. No GitHub token is needed.
  - **API:** `POST /api/v1/digest` takes `groupName` and optional `projectId`, `environment`, `runAttempt` and `dryRun`. It needs a Developer or Admin key and is limited to 10 requests per minute per organization. Without a Slack webhook it answers `422 SLACK_NOT_CONFIGURED`, unless it is a dry run.
  - **CLI and MCP:** `agnox digest` (any CI; in GitHub Actions the group and run attempt are found automatically) and the new `send_run_digest` tool (16 tools in all).
  - **No duplicates:** the same pipeline run attempt is posted once, even when GitHub redelivers the webhook or both the webhook and `agnox digest` are set up. A re-run of failed jobs is a new attempt and gets its own digest.
  - **Deep links:** the dashboard opens a run group directly from `?projectId=` and `?groupName=`.
  - **Migration:** run `migrations/047-slack-pipeline-digest.ts`. It removes malformed `slackDigestEvents` values and creates the `pipeline_digest_deliveries` indexes.
  - See [Slack Notifications → Pipeline Digest](docs/integrations/slack.md#pipeline-digest).
- **Tokenless Smart PR: Public API, CLI and MCP (`@agnox/mcp-server` v2.7.0).** Smart PR Routing now runs with an API key, with no webhook secret and no GitHub personal access token.
  - **API:** `POST /api/v1/smart-pr` takes `changedFiles` (trimmed, deduplicated, first 500 used) and optional `projectId`, `env`, `groupName`, `branch`, `repository` and `commitSha`. It makes the same selection as the PR webhook, including the blast-radius safety net, and queues an Agnox Hosted run of only the selected tests. It needs a Developer or Admin key and is limited to 10 requests per minute per organization.
  - **Dry run:** `dryRun: true` returns the selected paths and reasoning. It queues nothing and does not count against the run quota, but the AI selection still runs and may spend your AI tokens.
  - **Branch filter:** applies when a `branch` is sent.
  - **CLI:** `agnox smart-pr` sends `--files a,b`, or with `--from-git [base]` the committed changes of `git diff --name-only <base>...HEAD` (default `origin/main`), the current branch and the `HEAD` commit. A detached pull request checkout uses the CI's branch variable. It also takes `--project-id`, `--env`, `--group`, `--branch`, `--dry-run` and `--json`.
  - **MCP:** the new `trigger_smart_pr` tool (15 tools in all) gives coding agents `dispatched`, `executionId`, `selectedPaths`, `blastRadius` and `reasoning`.
  - **Errors:** `403 ENTITLEMENT_REQUIRED` without the Starter plan, `403 FEATURE_DISABLED` while Smart PR Routing is off, and `422 RUN_SETTINGS_MISSING` for a project without run settings.
  - See [Smart PR Routing](docs/ai-capabilities/pr-routing.md).
- **Smart PR branch filter.** **Settings → Run Settings → Smart PR Routing → Allowed branches** (`smartPrBranches`, per project) limits which branches start a Smart PR run. It takes exact names, `*` within one path segment (`release/*`) and `**` across segments (`release/**`). A push from another branch answers `200` with `dispatched: false`, reason `branch_filtered`. An empty list allows every branch.
- **Automation Planner: exclude test cases that cannot be automated.** Select test cases and click **Mark as Not Automatable**, with an optional reason such as `Hardware / Manual-only`. Or exclude a whole suite or folder, sub-folders included, from **Filters**. Excluded cases leave the candidate list and count, `GET /api/v1/automation-planner/candidates` and the MCP `list_automation_candidates` tool. **Show excluded** lists them again with **Restore to Planner**, and excluded suites appear as chips you can remove in one click. The Test Cases page shows a **Not automatable** badge, and importing again with **Update existing** keeps the mark. `includeExcluded=true` returns excluded cases from the API and MCP with the reason they were excluded. Run migration `045-automation-planner-exclusions`.
- **Audit log (Business).** Admins see the latest administrative actions in **Settings → Organization → Security & compliance**, or at `GET /api/organization/audit-logs`.
- **Import: Update existing.** Import an updated export from Qase, TestRail, Xray, Zephyr Scale, CSV or Agnox again without creating duplicates. Test cases are matched by their original ID, so renames and moves are followed. `AG-TC` keys, `AUTOMATED` status, quarantine, comments and run history are kept, and the preview lists what will be created, updated, skipped or is no longer in the file.
- **Automation Planner v2: no AI key needed.** The planner ranks manual test cases from your own data (severity, manual runs and failures in test cycles, type, written steps) and shows the score and the reasons. Select test cases to get an **Automation Brief** with a prompt to copy into Claude Code, Cursor or Codex. The test repository is detected from your CI runs. The AI strategy document is now optional.
- **MCP: automate manual test cases (`@agnox/mcp-server` v2.5.0).** `list_automation_candidates` ranks the manual test cases of a project, and `get_automation_brief` returns what an agent needs to automate them. The same data is at `/api/v1/automation-planner`.
- **Quarantine soft-fail in CI (`@agnox/playwright-reporter` v2.8.0).** When every failed test of a run is actively quarantined and Agnox marks the run PASSED, the reporter now makes the CI job exit green too, and says so in one line. On by default; `softFailQuarantined: false` or `AGNOX_SOFT_FAIL_QUARANTINED=false` turns it off. A timed-out or interrupted run, a run that stopped early (`maxFailures`), an error outside of tests, or an Agnox that can't be reached always keeps the job failing. `POST /api/ingest/teardown` now returns `data: { status, quarantineBypassed, quarantinedFailuresCount }`.
- **Test case keys in Playwright tags and annotations (`@agnox/playwright-reporter` v2.8.0).** `{ tag: '@AG-TC-12' }` links a test to its test case, like the key in its title.
- **Inspect drawer on the Stability page.** **Inspect** on a quarantined, flaky or failing test now opens a drawer on the same page, instead of the test case form: the test's last 20 runs with retries, its latest error, the issues linked to those runs, and its quarantine state with the owner, reason, ticket and TTL. Admins and Developers can change the quarantine there.
- **Base Branches.** A project whose primary branch is not `main` or `master` can name its own in **Settings → Run Settings → Base Branches** (for example `next`). Flaky tests on those branches can then be auto-quarantined instead of being treated as pull request regressions.
- **Readable runs in sharded CI pipelines (`@agnox/playwright-reporter` v2.7.1, `@agnox/mcp-server` v2.4.2).** In GitHub Actions, a run without a `runName` is named after its job (`GITHUB_JOB`), with the shard when Playwright is sharded (`sanity-web 1/3`); `agnox report upload` does the same unless `--run-name` is given. The Executions table (flat and grouped) and the run drawer lead with that name and keep the raw `ingest-…` / `report-…` id below it, copyable in the drawer. A Release Gate required run name is met by a shard of that job (`e2e 2/3` satisfies `e2e`). With `createCycle`, the Test Cycle of such a run is now named after the job too, instead of "External CI — <time>"; set `runName` (or `--run-name`) to name it yourself.
- **"Seen in N runs" opens the runs.** The chip on a failed test lists the most recent runs with the same failure (name or id, status, time), each opening in the drawer; the current run is marked. With nothing to open it is a plain badge.
- **MCP: failures found across a pipeline (`@agnox/mcp-server` v2.4.2).** `get_failing_test_context` without a run id searches the project's last 30 failed runs that hold the test, so a test that failed in an earlier shard or job is found, not only in the newest failed run. New `testKey`, `specFile` and `groupName` arguments (`taskId` and `testName` are accepted as aliases), and the answer names the run (`runName`, `groupName`). `list_recent_executions` lists 25 runs by default (up to 100), filters by `groupName`, and shows each run's `runName` and `groupName`; `agnox runs list` gains a NAME column and `--group`. The Public API's `GET /api/v1/executions` and `GET /api/v1/quality/failing-test-context` take the same filters.
- **PR Test Auditor (`@agnox/mcp-server` v2.4.0).** `npx -y @agnox/mcp-server@latest audit pr` reads the diff of a pull request and reports the changes that make tests weaker: a focused test (`test.only`, `describe.only`, `fit`, `fdescribe`; an error), a new skip (`test.skip`, `test.fixme`, `xit`, `xdescribe`), a hard wait (`waitForTimeout`, `new Promise` with `setTimeout`, `networkidle`), a forced Playwright action (`{ force: true }`), and weakened assertions: `expect()` calls or Maestro asserts removed without a replacement, empty `catch` blocks, and Maestro steps made `optional: true`. It also warns when source files change and no test does. Playwright/JS/TS tests and Maestro flows are covered; only added and removed lines are judged, and comments and strings are ignored. The audit is deterministic and needs no API key. It compares `origin/main` with the working tree by default (untracked files included), or `--base`/`--head`, `--staged` or a `--diff-file`. `--format github` turns findings into inline pull request annotations and `--format markdown` writes a table for `$GITHUB_STEP_SUMMARY`. Exit code `0` means pass, `1` a finding at or above `--fail-on` (`error` by default) and `2` a git or usage error. A reviewed exception is suppressed in the code with `// agnox-audit-ignore <ruleId>: <reason>`; the reason is required, and every suppression is listed with it. With an API key and a project, the audit also notes changed test files whose tests Agnox has quarantined, graded D/F or flagged as suspected regressions, without changing the verdict. Coding agents get the same audit from the new `audit_pr_tests` MCP tool, and the Agnox Quality skill tells them to run it and fix the findings before opening a pull request. See the [PR Test Auditor guide](docs/guides/pr-test-auditor.md).
- **Release Readiness Gate (`@agnox/mcp-server` v2.3.0).** Agnox now answers "can this project ship?" with a deterministic verdict, **Ready**, **Review Required** or **Blocked**, built from the latest CI and hosted runs. Local runs from developer machines never count. Five checks explain the verdict, each with its evidence (run ids, test keys, counts): CI evidence present and recent, no unquarantined failures, effective pass rate, quarantine and flake debt, and required suites. Without filters, the gate evaluates the latest run's whole run group (every tool and shard of one CI workflow run), else every run of its commit. Each test counts with its latest outcome. Quarantined failures don't block; a quarantined test that is a suspected regression still does. Each project has a **Release Gate Policy** under **Settings → Run Settings**: max run age (24 h), minimum pass rate (100%), quarantine and flake limits (5 tests, 10% graded D/F), required tools or run names, and whether each rule blocks or asks for a review. Projects without a policy use these defaults. The verdict appears in a **Release readiness** card on the Executions page, which follows the environment and group filters. It is also available from `agnox gate check`, where exit code `0` means ready, `1` blocked and `2` an error, and `--format markdown` writes a table for `$GITHUB_STEP_SUMMARY`. The Public API serves it at `GET /api/v1/projects/{projectId}/release-readiness` with `GET`/`PATCH …/policy`, and coding agents get it through the new `get_release_readiness` MCP tool. Reporter and report-upload runs now store their run name, so `requiredRunNames` can match them.
- **Run groups for CI runs and a QA environment (`@agnox/playwright-reporter` v2.7.0, `@agnox/mcp-server` v2.2.0).** The reporter takes a `groupName` option (or `AGNOX_GROUP_NAME`), and `agnox report upload` a `--group` flag; `POST /api/ingest/setup` and `POST /api/v1/reports` store it on the run, so it appears in the Dashboard's **Grouped** view and **Search groups**. In GitHub Actions both default to `<workflow name> #<run number>`, so every job and shard of one workflow run, and a re-run of its failed jobs, is grouped together without configuration. `qa` is now an environment alongside `development`, `staging` and `production`: in the reporter (`environment`, or `AGNOX_ENVIRONMENT`), `agnox report upload --env` and `agnox trigger --env`, the Ingest and Public APIs, schedules, and the Dashboard's environment filter (**All envs \| Dev \| QA \| Staging \| Prod**). Existing runs are unchanged.
- **The reporter no longer needs a wrapper to stay safe in CI (`@agnox/playwright-reporter` v2.7.0).** `apiKey` and `projectId` default to `AGNOX_API_KEY` and `AGNOX_PROJECT_ID`. When either is missing, the reporter prints one warning (`[agnox] Reporting disabled: missing AGNOX_API_KEY`) and the tests run as usual, for example on a pull request from a fork; `strict: true` makes a missing credential an error instead.
- **JUnit XML and Allure report ingestion (`@agnox/mcp-server` v2.1.0).** Results from any framework that writes JUnit XML or Allure results (Maestro, Pytest, Selenium, WebdriverIO, Jest, JUnit/TestNG, Cypress and more) can now be sent to Agnox as a finished External CI or Local run: `npx -y @agnox/mcp-server@latest report upload <file|dir|archive.zip>` (or `POST /api/v1/reports`). The format is detected; `--format junit|allure` overrides it. Git details are read from GitHub Actions, GitLab CI, Azure Pipelines, Bitbucket Pipelines and Jenkins, or set with `--branch`, `--commit-sha` and related options. Failures, stack traces, output, durations, skips, retries (Surefire reruns, repeated test cases, Allure `historyId`), Allure labels, parameters and steps, and JUnit properties are kept; a test that failed and then passed is flaky and does not fail the run. Uploaded runs get the same stable test keys, failure signatures, quarantine quality gate, Test Cycle opt-in and secret redaction as reporter runs, count against the external run quota, and are refused while External CI is off. Invalid reports are answered with an error naming the file and line, and nothing is recorded. From an `allure-results` directory, attachments are never sent.
- **`@agnox/mcp-server` v2.0.0: root cause analysis, stability timeline, area risk history and the Agnox Quality skill.** Three new MCP tools: `get_rca_analysis` returns a failed test's diagnosis with a classification (likely product regression, broken test, flaky, environment, test data or unknown) and the evidence behind it, plus the repository, file and commits it read (never code or secrets); a cached diagnosis costs no AI tokens. `get_stability_timeline` returns the daily pass rate with the GitHub commits around each drop. `get_area_quality_history` returns the risk of a spec file, folder or feature before you change it: recent failures, flaky and quarantined tests, suspected regressions and their failure clusters. `get_flaky_and_quarantined_tests` now labels suspected regressions apart from flaky tests and returns the Safe Auto-Quarantine details (reason, protected tags, passes toward auto-release). `npx -y @agnox/mcp-server@latest skill install` adds the Agnox Quality skill for Claude Code, Cursor (`.cursor/rules`) or Codex (`AGENTS.md`): a fixed investigation order, a risk check before changes, and guardrails that stop an agent from skipping tests, weakening assertions, adding fixed waits or "fixing" a likely product regression. The Public API v1 gains `POST /api/v1/executions/{taskId}/analysis`, `GET /api/v1/quality/stability-timeline` and `GET /api/v1/quality/area-history`, and `GET /api/v1/quality/unstable-tests` now includes suspected regressions.
- **`@agnox/playwright-reporter` v2.6.1: failing line for root cause analysis.** The reporter now sends the file and line where a failing test stopped (`errorLocation`): Playwright's error location when it is in the test's spec file, otherwise the first frame of the stack in that file. The path is relative to the Playwright root directory and is redacted like the rest of the payload. AI root cause analysis uses the line to centre the test snippet it reads from GitHub on the failing line instead of searching for it; a line in a helper file is not used for this. Older reporters send no location and keep the previous behaviour.
- **`@agnox/playwright-reporter` v2.6.0: privacy and secret redaction.** The reporter now removes secrets on your machine before anything is sent: Bearer tokens, JWTs, `Authorization` / `Cookie` / `x-api-key` header values, secret URL parameters (`token`, `key`, `api_key`, `password`, `secret`, `auth`, signatures), credentials in URLs and common provider keys, plus your own `redactPatterns`. It covers log output, test errors, step titles, the failure context (page and console errors, page and request URLs, the DOM snapshot), the run name, CI URLs, text artifacts and `debug` output, and is on by default (`redactSecrets`). New options choose what is sent at all: `enabled: false` turns the reporter off with no request; `skipLocalRuns` skips runs outside CI (same as `ciOnly`); `artifacts: false | { traces, screenshots, videos }` picks the kinds of attachment uploaded; `context: { domSnapshot, console, network, pageErrors, logs }` drops parts of the failure context and output. `dryRun: true` writes the exact payload the reporter would send to `agnox-dry-run.json` and sends nothing, for a security review before reporting is turned on. **Traces, videos and screenshots are binary and cannot be redacted**: a trace records request headers and cookies, so use `artifacts: { traces: false }` if your tests use real credentials. Page and console errors are now kept up to 500 characters (console errors were cut at 200), and text attachments (`.md`, `.txt`, `.json`) over 5 MB are no longer uploaded. Everything else defaults to the 2.5 behaviour.
- **Execution modes: External CI and Agnox Hosted.** Each organization now has the two ways of running tests as separate switches. A new organization picks one on first sign-in (admins only): **External CI** (your own CI with `@agnox/playwright-reporter`), **Agnox Hosted** (Dockerized suites on Agnox workers with Run Now, cron schedules and API triggers) or **Both**. The dashboard then shows only what that choice needs: without Agnox Hosted there is no Run button, Schedules, Env Variables, Docker image / target URL settings, PR routing, automated cycle runs or hosted run quota; without External CI there is no reporter quickstart or External CI quota. The API enforces the same: hosted runs, schedules and the Trigger API answer `403 HOSTED_EXECUTION_DISABLED`, and reporter runs answer `403 EXTERNAL_CI_DISABLED`; scheduled runs are skipped. Run history and analytics stay readable. Existing organizations keep both modes. Only the Agnox team can change the modes after the first choice. `@agnox/playwright-reporter` v2.5.1 prints the reason when Agnox refuses a run.
- **Local runs are kept apart from CI runs.** `@agnox/playwright-reporter` v2.5.0 reports a run from a developer machine as **Local** and a run in CI (`CI`, `GITHUB_ACTIONS`, `GITLAB_CI`, `JENKINS_URL`, `TF_BUILD`, `CIRCLECI`, `BITBUCKET_BUILD_NUMBER`, `BUILDKITE`, `TEAMCITY_VERSION` or `TRAVIS` set) as **External CI**. Local runs never count in Pass Rate, Stability Score, trends, flaky-test detection, auto-quarantine or failure clusters. On the Executions page they carry a **Local** badge and appear under the new **Local** source filter; a new project whose only runs are local shows them with a banner, so the first run from a laptop appears right away. Local runs count toward External CI Runs, never toward Agnox Hosted Runs. New reporter options: `ciOnly: true` (or `AGNOX_CI_ONLY=true`) reports only from CI, and `AGNOX_REPORT=true` forces reporting of one local run; `source` overrides the detection. Older reporters keep reporting External CI runs. The public API (`GET /api/v1/executions`), the MCP tool `list_recent_executions` and `agnox runs list` return each run's source and accept a `source` filter.
- **Sample project (1-click demo).** A project with no runs shows a quickstart card: load sample data (12 runs, a failure cluster with its root cause, a quarantined flaky test and 12 test cases), copy the Playwright reporter setup with your project ID and a freshly generated API key, or import test cases / connect MCP. Sample runs are marked **Demo**, never count against run quotas and can be removed in one click. Loading the sample data also turns on the **Stability** page for the organization, so its failure clusters and quarantined test can be opened straight away.
- **Product video on the landing page.** A 72-second product film plays in the hero of `agnox.dev`, built from the real dashboard: connecting the reporter and MCP server, importing test cases, Smart PR, stability grades with auto-quarantine, grouped artifacts with AI root cause, and a coding agent fixing a failure over MCP. It plays as a silent, captioned preview; **Watch the full film with sound** restarts it with audio and player controls. Visitors who prefer reduced motion see a still until they press that button. If the video cannot be loaded, the interactive preview is shown instead.
- **Public landing page** at `agnox.dev` for signed-out visitors, with the MCP server and CLI workflows, supported migration sources and plan pricing. Signed-in users still land on the dashboard.
- **`@agnox/playwright-reporter` v2.4.0: test steps.** The titles of a test's top-level `test.step()` blocks are reported with its result and become the **Steps** of its automated test case. The steps follow the code: when a later passing run reports different steps, the test case is updated. Hooks, fixtures and Playwright API calls are not reported, so typed values never reach the catalog. Tests run on Agnox infrastructure get the same steps. A test without `test.step()` keeps an empty step list.
- **`@agnox/mcp-server` v1.1.0: `get_failing_test_context`.** A new MCP tool returns the context of one failing test, by test id or title, instead of the whole run: its error, a short stack snippet, the last `test.step()` reached, spec file, a link to the report and its stability context (grade, pass rate on `main` vs the current branch, and whether the failure looks like a branch regression or a known flake). It defaults to the project's latest failed run, so a coding agent can ask about a single test with far less context.
- **Start Cycle.** A test cycle that has not started shows a **Start Cycle** button. Recording the first result also starts it, so a manual cycle no longer refuses results with "cycle is not in a RUNNING state".
- **Stability page: Test health.** Stability grades (A–F) across the project, a **Quarantined Tests** list with one-click un-quarantine and a link to each test case, and a **Flaky Tests** list (grade C, D or F, worst first), above Recurring Failures and the AI group analysis. These lists need no AI key.
- **Ask AI and Automation Planner previews.** Without an AI key, both pages stay in the sidebar and show how to connect your key (BYOK) with a link to Settings → AI Models, plus sample questions with answers and a sample automation plan. The samples make no AI call.
- **A project from the first minute.** A new organization starts with a project named **My First Project**, so the quickstart (sample data, reporter setup, test case import) is the first thing a new account sees. An organization that has no project gets the same quickstart with a **Create project** step.
- **Test Cases: resizable panes.** Drag the edge of the Folders sidebar or of the test case drawer to resize it, or focus the edge and use the arrow keys; double-click returns to the default. Agnox remembers both widths in your browser. The full-screen view is unchanged.
- **Test Cycles follow your folders.** The cycle builder shows test cases in their folder tree, and a folder's checkbox selects everything under it, sub-folders included. An opened cycle lists its tests under the same folders. Test cases imported from Qase, TestRail, Xray, Zephyr Scale or CSV keep their folders here instead of appearing under Uncategorized.
- **Automation Planner: folders and spec scaffolds.** The planner groups and filters manual test cases by folder, so imported cases can be scanned folder by folder. The generated plan has a **Spec Scaffolds** section: one spec file per folder with a test per manual case, its preconditions as setup, every step as a named step and every expected result as an assertion. Where a manual case does not say enough to write code, the scaffold has a TODO instead of a guess.
- **Ask AI: project scope.** Questions are answered for the project selected in the sidebar, and the page says which one.

### Changed
- **Deleting a project now deletes everything it owns.** **Settings → Run Settings → Danger Zone** asks you to type the project's name, then removes its executions and reports, test cases, folders, test cycles and comments, schedules, settings, environment variables, automation plans and external investigations. Other projects are not touched. A project with pending or running runs cannot be deleted (`409`), nor the organization's only project. The `removed` counts in the `DELETE /api/projects/{projectId}` response are now keyed by collection name.
- **Single-project organizations** no longer see the **All Projects** choice in the project selectors; the one project is selected.
- **Cleaner Slack Pipeline Digest.** A color bar shows the verdict (red Blocked, yellow Review required, green Ready). The pass rate reads `98.2% (▲ 0.9 pts vs #493)`. Test names show their last two parts (`Describe › Test`), job names drop the repeated pipeline-run suffix (`sanity-epsilon 3/3`), and **Not blocking** lists quarantined and flaky tests on separate lines with `+N more`. The generic webhook payload is unchanged.
- **Settings → Connectors redesigned as a catalog.** The long stack of connector forms is replaced by two sections.
  - **Connected:** one card per active connector with a one-line summary (for example `Pipeline Digest: Every run`, `Board 1234567890`, or a masked webhook URL) and **Manage**.
  - **Available integrations:** a grid of tiles with **Connect**, filtered by `All`, `Notifications`, `Issue Trackers`, `CI & Git` and `Webhooks`.
  - **Drawer:** Manage and Connect open the connector's settings, test actions and webhook secret in a slide-over. A saved connector moves to Connected.
  - **Disconnect:** admins can now also disconnect Slack, Microsoft Teams, GitHub, GitLab, Azure DevOps and Bitbucket, using the existing endpoints.
  - **Plans:** on plans without issue trackers, the upgrade card replaces Jira, Linear and Monday.com.
  - **Unchanged:** API calls, validations and admin-only controls work as before. Save buttons use the Agnox accent colour.
- **Smart PR: pull request webhooks are acknowledged clearly.** A GitHub `pull_request` or GitLab `merge_request` delivery lists no changed files. It now answers `200` with `dispatched: false`, reason `pr_webhook_has_no_files` and a `hint`, instead of a generic message. For pull requests, use `agnox smart-pr --from-git`, `POST /api/v1/smart-pr`, or post `changedFiles` to the webhook from CI.
- **MCP: ready for the MCP `2026-07-28` specification (`@agnox/mcp-server` v2.6.0).** The MCP server now also serves stateless `2026-07-28` clients: no `initialize` handshake, the version is named in each request's `_meta`, `server/discover` lists the supported versions and capabilities, results carry `resultType` and the server info, `tools/list` can be cached for an hour, and an unsupported version is answered with error `-32022` listing the supported ones. Clients that start with `initialize` (Claude Code, Cursor, VS Code / GitHub Copilot, Claude Desktop, Windsurf) keep negotiating `2025-11-25` or earlier and get none of the `2026-07-28` fields; they do get the titles and structured output below. The 12 tools that only read now return **structured output**: an `outputSchema` and `structuredContent` holding the same `{ "untrusted_data": … }` object as the text, so the boundary that keeps test data from being read as instructions is unchanged. Every tool has a `title` and an `openWorldHint` (`false` only for `audit_pr_tests`, which reads the local repository). `agnox doctor` now reports the stateless versions too.
- **Plan features are now enforced, and locked ones stay visible.** Each plan's capabilities are checked by the API, not only hidden in the dashboard: **Free** includes External CI, Stability, Test Cases and Cycles with import/export, and AI features with your own key; **Starter** adds Agnox Hosted execution, Jira / Linear / Monday.com, Quarantine and the Release Readiness Gate, Smart PR Routing, and the Public API & MCP server; **Team** adds the Automation Planner; **Business** adds audit logs; **Enterprise** adds SSO. A locked page or control shows *Available on Starter* (or the plan it needs) with a link to Billing & Plans, and the API answers `403 ENTITLEMENT_REQUIRED` with the `feature` and `requiredPlan`. API keys on Free keep working for the Playwright reporter and `agnox report upload`. Free no longer includes hosted runs.
- **Test Cases and Test Cycles switches are enforced by the API.** When an admin turns a module off in Settings → Features, its API routes answer `403 FEATURE_DISABLED` too.
- **Project limits follow your plan.** Creating a project now always uses your current plan's limit (Starter: 3).
- **`/api/v1/automation-planner/*` and the MCP planner tools follow the Automation Planner switch.** Like the dashboard page, they now need the Automation Planner turned on in **Settings → Features** (Team plan and above); otherwise they answer `403 FEATURE_DISABLED`.
- **Artifacts tab.** A run's screenshots, videos and traces are grouped by test, each group showing the test's status and file counts, with a **Run-Level Artifacts** group for the rest. Search by test or file name and filter by type (All, Screenshots, Videos, Traces). Groups collapse, and a large run opens with only the first group expanded.
- **Dashboard layout.** Execution source (All, Agnox Hosted, External CI) sits under the KPI cards; status, environment, date and group filters share one toolbar row with the run count, the view toggle and the Columns menu. Trigger and CI badges are neutral, so a row's status stands out.
- **Test cycle report.** The report follows the light or dark theme (with a toggle on the page) and shows the cycle's details, a progress bar by outcome (Passed, Failed, Blocked, Untested), summary cards and a test breakdown table. A skipped test is reported as Blocked. Printing always uses the light theme.
- **Long text.** Test titles in drawers and lists wrap to two lines, and any title, path or error that is still cut off shows in full on hover, without delay.
- **In-app explanations.** An info icon explains Agnox Hosted, External CI, Smart PR, manual and CI test cycles, recurring failures, the stability score (A–F) and quarantine where they appear.
- **Artifacts of a run in progress.** The Artifacts tab is available while a run is still going: it says the run is in progress, refreshes on its own and has a Refresh button. A file that is not complete yet is shown as still being written instead of a broken image.
- **Automation Planner** uses the same dark theme colours as the rest of the app and selects the active project when it opens.
- **Settings → Features without an AI key.** AI features that call your AI provider are marked **LLM-powered** and their switches are locked until the organization adds an AI API key; **Open AI Models** takes you to the tab where the key is added. **Flakiness & Stability Detective** is marked **Statistical + LLM** and can be turned on without a key: stability grades, the flaky test list and quarantine need none, only the written group analysis does.
- **Docker image notice.** The dashboard no longer asks every project to configure a Docker image. The notice appears in the Run dialog, where an Agnox Hosted run is started, and the image can be entered there for a single run. Projects that report from their own CI or hold manual test cases never see it.
- **Test case editor.** Description and Preconditions grow with their content and can be dragged taller. Every step shows **Action** and **Expected Result** labels above its fields.
- **Automation Planner** scans manual test cases only and reports how many cases are already automated. A test case the AI leaves out of its ranking is still listed, with a default risk level.
- **Ask AI** answers questions about test cycles (pass rates, items by status or folder), test case folders, severity, tags, stability grades and individual test results. When a question finds no data, the answer says what was searched instead of reporting zero.

### Fixed
- **Deleting an organization removes all of its data.** External investigations, Pipeline Digest delivery records, test cycle comments and the SSO configuration were left behind. They are now deleted with the organization, and SSO identities linked through it are removed from accounts that belong to other organizations. Other organizations are not touched.
- The sidebar version always matches the release: it comes from the build, and from the changelog when that names a newer release.
- **AI docs describe the AI as it works today.** Root Cause Analysis, Auto Bug and the Test Optimizer no longer claim a second "Critic" pass: each makes one model call. The RCA docs now cover both layers: the rule-based classification (`likely_product_regression`, `likely_broken_test`, `likely_environment`, `likely_test_data`, `likely_flaky`, `unknown`, with the signals behind it) and the on-demand diagnosis (`rootCause`, `suggestedFix`), its cache and its secret redaction. Spec-to-Test keeps its real Critic stage.
- **Automation Planner: the candidate list scrolls, and "Show 100 more" loads the next 100.** In long projects the list was cut off at the bottom of the window, so the button seemed to do nothing. Candidates now load from the server 100 at a time, and the button disappears once all of them are shown. `GET /api/v1/automation-planner/candidates` and the MCP `list_automation_candidates` tool now take `offset`, so a client can reach cases after the first 100.
- **Automating a manual test case no longer creates a duplicate.** A test that names a manual test case (`AG-TC-12: …`), or has exactly its title, turns it into the automated one. Its key, steps, history and test cycles are kept, and it leaves the Automation Planner.
- **Release Readiness Gate: a failure in one browser always blocks.** When a test ran in several browsers, the last result reported decided, so a Chromium failure followed by a Firefox pass could read as **Ready**. Hosted runs also kept only the first browser's result; they now keep the worst.
- **Quarantine applies consistently.** A reported run whose only failures are quarantined now passes even when it also has skipped tests or tests that passed on retry, and hosted runs follow the same rule. A quarantine past its TTL no longer hides failures, in runs or in the Release Readiness Gate: extend it to keep it active. Only passes on the first attempt count toward auto-release.
- **Pull request regressions in reported runs are no longer auto-quarantined as flaky.** The branch of External CI runs was not read.
- **The Stability page is always available.** It no longer needs the Flakiness & Stability Detective feature, which now only adds the AI analysis.
- **"Get started in 60 seconds" flashed on refresh** of the Executions page while the session and the runs were still loading. It now shows only once loading has settled on a project with no runs.
- **Terminal tab clipped and did not scroll.** The first log lines could sit under the **Terminal | Tests** tab bar and long logs were cut off. The terminal now fills the drawer below the tab bar and scrolls both ways; auto-scroll moves only the terminal.
- **Garbled `[2m` / `[31m` codes in test errors.** Playwright's ANSI colour codes are removed from error messages and call logs by the reporter (v2.7.1), on ingestion and report upload, in MCP answers and in the dashboard, so runs stored earlier read cleanly too. Failure signatures are unchanged.
- **Terminal lines named tests by an id hash.** `PASSED` / `FAILED` lines of reporter runs show the test's title path (`tests/login.spec.ts › login › works`) instead of Playwright's internal id, for every reporter version.
- **`config.baseUrl` fallback for API-triggered hosted runs.** The CI and webhooks docs said an omitted `config.baseUrl` falls back to the project's Run Settings, but no fallback existed. `POST /api/ci/trigger` and `POST /api/v1/executions` now use the Run Settings URL of the run's own environment (development, staging or production). They never use another environment's URL, and `qa` has none.
- **`--help` on CLI subcommands (`@agnox/mcp-server` v2.4.1).** `agnox audit pr --help`, `agnox gate check --help`, `agnox report upload --help`, `agnox skill install --help` and the other subcommands failed with "Unknown option '--help'"; only `agnox --help` worked. Every command, command group and subcommand now takes `--help` or `-h`, also through `npx -y @agnox/mcp-server@latest <command> --help`. The help lists the usage, every option with its default and environment variable, the exit codes and examples, and exits `0` without needing an API key. `agnox help <command>` prints the same text, and an unknown option now points to the help of the command it was given to.
- **First test of a run shown as a bare id.** Playwright does not wait for the reporter to create the run, so a test that started before the run existed in Agnox lost its title and appeared as an id. `@agnox/playwright-reporter` v2.7.0 holds results until the run exists and then sends them in order, with their original timing and artifacts; if the run cannot be created, they are dropped and the test run is not delayed.
- **`npx @agnox/mcp-server skill install` and `npx @agnox/mcp-server report upload` hung.** The package's default command started the MCP server for these commands and waited for input. From v2.2.0 every CLI command runs and exits when called through the package; without a command it still starts the MCP server.
- The Stability timeline no longer counts deleted runs in its daily pass rate.
- Test cases imported into folders were all listed under **Uncategorized** when building a test cycle.
- A test cycle could not be created from imported test cases whose steps have an action and no expected result.
- Ask AI could not answer questions about test cycle results: it looked for fields that test cycles do not have.
- Results could not be recorded in a manual test cycle, because nothing moved the cycle from PENDING to RUNNING.
- Saving an automated test case no longer removes steps that have no expected result.

### Security
- **Server-side redaction of reporter data.** The Ingest API now removes the same kinds of secrets from everything a reporter sends (log lines, errors, failure context, step titles, run names, CI URLs and text artifacts) before it is shown live or stored, so runs from reporter versions before 2.6.0 are protected too. Text artifacts over 5 MB are refused, and page and request URLs are kept up to 8,192 characters. Hosted runs apply the same rules to their test errors and failure context, in addition to removing the run's own secret values.

## [3.30.0] — 2026-11-12

### Added
- **`@agnox/playwright-reporter` v2.3.0: automatic artifact uploads.** Screenshots, videos and traces from External CI runs are uploaded to Agnox automatically and appear on the run in the dashboard. Control it with the `uploadArtifacts` option: `'failed-only'` (default), `'all'` or `'none'`. Limits: 25 MB per file and 150 MB per run; larger files are skipped and never fail your test run.
- **Data retention by plan.** Runs and their artifacts are kept for 7 days (Free), 14 days (Starter), 30 days (Team) or 90 days (Business); Enterprise retention is configurable. Expired and deleted runs are cleaned up automatically every day, and the freed space is reflected in your storage usage.
- **Concurrent run limits.** Agnox Hosted Runs respect your plan's concurrency limit; additional runs wait in the queue instead of failing.
- **CI & Webhooks API reference.** New documentation for `POST /api/ci/trigger`, `POST /api/webhooks/ci/pr` and API key creation, with GitHub Actions, GitLab CI, Azure DevOps and Bitbucket examples.

### Changed
- **Separate run quotas.** Monthly usage is now tracked separately for **Agnox Hosted Runs** (executed on Agnox infrastructure) and **External CI Runs** (reported from your own CI with the Playwright reporter). Both reset on the first day of each calendar month. Plans: Free, Starter ($39/mo), Team ($99/mo), Business ($249/mo) and Enterprise.
- **Hosted runs on multiple architectures.** The Docker setup guide now recommends multi-arch images (`docker buildx build --platform linux/amd64,linux/arm64`), and a clear error is shown when an image does not match the runner's architecture.
- **Reporter reliability.** The reporter caps end-of-run reporting at 15 seconds and stops retrying when Agnox is unreachable, so it never slows down or breaks your pipeline.
- **Documentation overhaul.** Quick Start, Playwright Reporter, GitHub Actions, Docker Setup, AI configuration (BYOK), billing and API pages were rewritten to match the current product.

### Fixed
- High-volume CI reporting is no longer throttled by the general per-IP rate limit.
- Secret values passed to a single run are redacted from that run's logs.

## [3.29.0] — 2026-11-11

### Added
- **Bring Your Own Key (BYOK) AI.** All AI features run on your organization's own provider key (stored encrypted with AES-256-GCM, billed by your provider with no Agnox markup). Adding a key unlocks every capability tier (Fast, Balanced, Deep reasoning) on every plan. Without a key, AI entry points are hidden and Smart PR Routing runs all tests.
- **AI model tiers and fallback**, cross-run failure correlation, locator self-healing suggestions and history-aware Smart PR Routing.
- **Stability grades and quarantine.** Tests get a stability grade; flaky tests can be quarantined automatically or manually.
- **Opt-in CI test cycles.** The reporter (v2.2.0) can create a test cycle per CI run (`createCycle`) or report into an existing one (`cycleId`).
- **Project deletion**, schedule editing, pausing and "Run Now".

### Changed
- Paginated test case and test cycle lists for large projects.
- A unified "Create issue" dialog for all issue trackers.
- In-app toast notifications replace browser alerts.
- Security hardening across the platform.

## [3.28.0]

### Added
- **Test Cases upgrade:** folder tree, readable `AG-TC-` IDs, severity and type fields, tags, a full-page editor, quick-add, deep links and drag-and-drop reordering.

## [3.27.0]

### Added
- Search and filters for test cycles and test cases.

## [3.26.0]

### Added
- Separate **Manual** and **CI** tabs on the Test Cycles page.

## [3.25.0]

### Added
- **`@agnox/playwright-reporter` v2.0.0: runtime context capture.** An automatic fixture records console output, network failures and page context for every test. Import `test` and `expect` from the reporter to enable it.

## [3.24.0]

### Added
- **Automation Planner** — AI-assisted planning that turns manual test cases into a prioritized automation backlog.

## [3.22.0]

### Added
- **Global project selector** across the dashboard.
- **Five plan tiers** with storage usage tracking.
- **Spec-to-Test** — generate test cases from a requirements document.
- Bulk and suite-level deletion of test cases, test cycle deletion and integration unlinking.
- **AI Models** settings tab.

## [3.21.0]

### Added
- **Monday.com** integration.
- **Generic outbound webhook** with HMAC signature (`x-agnox-signature`) for verifying deliveries.

## [3.20.0]

### Added
- **Linear** integration.

## [3.19.0]

### Added
- AI root-cause comments on **Bitbucket** pull requests.

## [3.18.0]

### Added
- **Microsoft Teams** notifications.

## [3.17.0]

### Added
- Smart PR Routing badge and AI reasoning on runs; routed runs are grouped under `Smart-PR-Run` by default.

## [3.15.0]

### Added
- Smart PR Routing uses push and pull-request context and a test manifest; target environment can be set with `?env=`.

## [3.14.0]

### Added
- The AI model used is recorded on every analysis.

## [3.13.0]

### Added
- Test stability scores, automatic quarantine of flaky tests and failure clustering.

## [3.12.0]

### Added
- New documentation site at `docs.agnox.dev`.
- HMAC signature verification for incoming webhooks.
- Prompt-injection protection for the quality chatbot.

## [3.10.0]

### Added
- **AI Quality Orchestrator:** Auto-Bug Generation, Flakiness Detective, Test Optimizer, Smart PR Routing and the Quality Chatbot, all powered by your own AI key (BYOK).

## [3.9.0]

### Added
- **Getting Started checklist** with guided tours for configuring a project, launching your first run and exploring the platform. Re-open it any time from the sidebar.

## [3.8.0]

### Added
- **`@agnox/playwright-reporter`** — the official Playwright reporter that streams results from your own CI to Agnox in real time. Reporter failures never affect your test suite.
- **Source filter** on the dashboard to separate Agnox Hosted runs from External CI runs.

## [3.7.0]

### Added
- `POST /api/ci/trigger` accepts API key authentication (`x-api-key`).
- Project ID shown with a copy button in Run Settings.

## [3.6.0]

### Changed
- More accurate AI Root Cause Analysis: a second validation pass checks every finding against the logs, and more log context is analyzed.

## [3.4.0]

### Added
- **Environment variables and secrets** per project. Secrets are encrypted (AES-256-GCM), always masked in the dashboard and API, and redacted from run logs.

## [3.3.0]

### Added
- **Slack notifications** with configurable statuses (Passed, Failed, Error, Unstable).
- "Connected" badges on integration cards.

### Changed
- Rebranded to **Agnox**.

### Fixed
- Slack links open the correct run.
- Accurate test counts in CI pull-request comments.
- Logout now revokes the session on the server.

## [3.2.0]

### Added
- **Native CI/CD integrations:** AI root-cause comments on GitHub, GitLab and Azure DevOps pull requests.
- `POST /api/ci/trigger` to start test cycles from your pipeline.

### Changed
- Integration tokens are encrypted at rest (AES-256-GCM).

## [3.1.0]

### Added
- **Printable test cycle reports.**
- Organization-level feature toggles for the Manual Test Repository and Hybrid Cycles.
- The current version is shown in the dashboard.

## [1.1.0]

### Added
- **Quality Hub:** test case repository with AI-generated steps, hybrid manual + automated test cycles and an interactive manual execution player.
