---
id: external-run-links
title: External Run Links (Maestro Cloud & more)
sidebar_position: 1.3
---

# External Run Links (Maestro Cloud & more)

A run in Agnox can link to **the same run on another platform**: its Maestro Cloud upload, its BrowserStack or Sauce Labs session, the GitHub Actions job that produced it, or any other HTTPS page. The links appear as buttons in the run's drawer, next to the run's title, and are returned by the Public API and the Agnox MCP server, so you and your coding agents can jump from a failure in Agnox to the device recording or CI log behind it.

External run links work with every way of sending results to Agnox: the [Playwright reporter](./playwright-reporter.md), the [`agnox report upload` CLI](./report-ingestion.md) (JUnit XML and Allure, so also Maestro, Pytest, Jest, Cypress…) and the REST API.

---

## The link model

A link is framework-agnostic: three fields, nothing specific to any vendor.

```json
{ "url": "https://app.maestro.dev/…", "label": "Maestro Cloud", "provider": "maestro-cloud" }
```

| Field | Required | Description |
|---|---|---|
| `url` | Yes | An `https://` URL without credentials. Anything else is dropped. |
| `label` | Yes in `externalLinks` | The button text, up to 100 characters. With the single-link shortcut (`externalRunUrl`), the label is optional: Agnox uses the platform name when it knows the host, otherwise the host name. |
| `provider` | No | A short id such as `maestro-cloud` (lower-case letters, digits, `.`, `_`, `-`). Agnox fills it in for the platforms it knows. |

Agnox recognizes these platforms by host:

| Provider id | Label | Hosts |
|---|---|---|
| `maestro-cloud` | Maestro Cloud | `app.maestro.dev`, `console.mobile.dev`, `cloud.mobile.dev` |
| `github-actions` | GitHub Actions | `github.com/<owner>/<repo>/actions/runs/<id>` |
| `browserstack` | BrowserStack | `automate.browserstack.com`, `app-automate.browserstack.com` |
| `sauce-labs` | Sauce Labs | `app.saucelabs.com` |

Any other HTTPS URL works too, with the label you give it.

**Rules.** At most **10 links per run**, one per URL (the first wins). An invalid, duplicate or excess link is **dropped, never a reason to refuse the run**: the reporter and the CLI print a warning and the run is recorded as usual. Secrets in URLs and labels (tokens in query strings, for example) are redacted before they are stored, like the rest of the run's data, and personal data too when the run [redacts personal data](../getting-started/security-and-data-storage.md#personal-data).

**Automatic Maestro Cloud links.** When a run's output contains a Maestro Cloud console URL, as `maestro cloud` prints it, Agnox adds the link by itself. This covers Agnox Hosted runs and the logs the Playwright reporter sends. In other pipelines, pass the URL explicitly as shown below.

---

## Send links from the Playwright reporter

Set the links in `playwright.config.ts`, or through environment variables in CI. The reporter sends them when the run starts.

```ts
// playwright.config.ts
reporter: [
  ['@agnox/playwright-reporter', {
    apiKey: process.env.AGNOX_API_KEY!,
    projectId: process.env.AGNOX_PROJECT_ID!,
    externalLinks: [
      { url: 'https://app-automate.browserstack.com/builds/abc123', label: 'BrowserStack build', provider: 'browserstack' },
    ],
  }],
],
```

| Environment variable | Description |
|---|---|
| `AGNOX_EXTERNAL_RUN_URL` | One link to this run (https). |
| `AGNOX_EXTERNAL_RUN_LABEL` | Optional label for `AGNOX_EXTERNAL_RUN_URL`. Default: the platform name when known, else the host. |
| `AGNOX_EXTERNAL_LINKS` | More links, as a JSON array of `{ "url", "label", "provider"? }`. |

The option and both variables are combined. A value of `AGNOX_EXTERNAL_LINKS` that is not a JSON array is ignored with a warning.

```yaml
- name: Run Playwright tests
  run: npx playwright test
  env:
    AGNOX_API_KEY: ${{ secrets.AGNOX_API_KEY }}
    AGNOX_PROJECT_ID: ${{ vars.AGNOX_PROJECT_ID }}
    AGNOX_EXTERNAL_RUN_URL: ${{ github.server_url }}/${{ github.repository }}/actions/runs/${{ github.run_id }}
    AGNOX_EXTERNAL_LINKS: '[{"url":"https://app-automate.browserstack.com/builds/abc123","label":"BrowserStack build"}]'
```

All reporter options: [Native Playwright Reporter](./playwright-reporter.md#options).

---

## Send links with `agnox report upload`

The CLI takes one link through flags, and reads the same environment variables as the reporter:

| Flag | Environment variable | Description |
|---|---|---|
| `--external-run-url <url>` | `AGNOX_EXTERNAL_RUN_URL` | One link to this run (https). |
| `--external-run-label <label>` | `AGNOX_EXTERNAL_RUN_LABEL` | Optional label for that link. |
| | `AGNOX_EXTERNAL_LINKS` | More links, as a JSON array of `{ "url", "label", "provider"? }`. |

```bash
npx -y @agnox/mcp-server@latest report upload report.xml --tool maestro \
  --external-run-url "$MAESTRO_CONSOLE_URL"   # the console URL Maestro printed
```

Every option of the command: [JUnit XML & Allure Report Ingestion](./report-ingestion.md#upload-with-the-cli).

---

## GitHub Actions + Maestro Cloud

Two ways to get the Maestro Cloud console URL of a run into Agnox: from Maestro's official GitHub Action (recommended), or from the Maestro CLI's output.

### With the official Maestro action (recommended)

[`mobile-dev-inc/action-maestro-cloud`](https://docs.maestro.dev/maestro-cloud/ci-cd-integration/github-actions/outputs-and-triggers) exposes the console URL as the step output `MAESTRO_CLOUD_CONSOLE_URL` (give the step an `id` to read it). Pass it to Agnox as `AGNOX_EXTERNAL_RUN_URL`:

```yaml
name: Mobile E2E

on: [push]

jobs:
  maestro:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4

      # Build your app here (app/build/outputs/apk/release/app-release.apk below)

      - name: Run flows on Maestro Cloud
        id: maestro
        uses: mobile-dev-inc/action-maestro-cloud@v4
        with:
          api-key: ${{ secrets.MAESTRO_CLOUD_API_KEY }}
          project-id: ${{ vars.MAESTRO_PROJECT_ID }}
          app-file: app/build/outputs/apk/release/app-release.apk

      - name: Record the run in Agnox
        if: always()   # failed runs too
        run: |
          # The flow results of the cloud run, as a JUnit report Agnox can read
          node -e '
            const results = JSON.parse(process.env.FLOW_RESULTS || "[]");
            const esc = (s) => String(s).replace(/[<>&"]/g, (c) => ({ "<": "&lt;", ">": "&gt;", "&": "&amp;", "\"": "&quot;" }[c]));
            const cases = results.map((f) => {
              const failed = !["SUCCESS", "PASSED"].includes(String(f.status).toUpperCase());
              const errors = (f.errors || []).map(esc).join("; ");
              return `<testcase classname="maestro" name="${esc(f.name)}">${failed ? `<failure message="${esc(f.status)}">${errors}</failure>` : ""}</testcase>`;
            });
            require("fs").writeFileSync("report.xml", `<testsuite name="Maestro Cloud" tests="${cases.length}">${cases.join("")}</testsuite>`);
          '
          npx -y @agnox/mcp-server@latest report upload report.xml --tool maestro --run-name Android --env qa
        env:
          FLOW_RESULTS: ${{ steps.maestro.outputs.MAESTRO_CLOUD_FLOW_RESULTS }}
          AGNOX_API_KEY: ${{ secrets.AGNOX_API_KEY }}
          AGNOX_PROJECT_ID: ${{ vars.AGNOX_PROJECT_ID }}
          # The run's "Maestro Cloud" button (empty: the run is recorded without it)
          AGNOX_EXTERNAL_RUN_URL: ${{ steps.maestro.outputs.MAESTRO_CLOUD_CONSOLE_URL }}
          AGNOX_EXTERNAL_RUN_LABEL: Maestro Cloud
          # The GitHub Actions job as a second button
          AGNOX_EXTERNAL_LINKS: >-
            [{"url": "${{ github.server_url }}/${{ github.repository }}/actions/runs/${{ github.run_id }}", "label": "GitHub Actions job"}]
```

`MAESTRO_CLOUD_FLOW_RESULTS` (a JSON array of `{ name, status, errors }`) and the console URL are not available when the action runs in async mode. If your pipeline already writes a JUnit report of the flows, upload that instead of building one from the flow results.

### With the Maestro CLI

`maestro cloud` prints a link to the Maestro Console when it uploads the flows, and writes a report with `--format=JUNIT --output=<file>`. Keep the output in a file, read the first console URL from it, and pass it to Agnox:

```yaml
      - name: Install the Maestro CLI
        run: |
          curl -fsSL "https://get.maestro.mobile.dev" | bash
          echo "$HOME/.maestro/bin" >> "$GITHUB_PATH"

      - name: Run flows on Maestro Cloud
        run: |
          # tee keeps the output in the job log and in a file to read the URL from
          maestro cloud --api-key "$MAESTRO_CLOUD_API_KEY" --project-id "$MAESTRO_PROJECT_ID" \
            --format=JUNIT --output=report.xml \
            --app-file app/build/outputs/apk/release/app-release.apk --flows .maestro/ 2>&1 | tee maestro-cloud.log
        env:
          MAESTRO_CLOUD_API_KEY: ${{ secrets.MAESTRO_CLOUD_API_KEY }}
          MAESTRO_PROJECT_ID: ${{ vars.MAESTRO_PROJECT_ID }}

      - name: Read the Maestro Cloud URL
        id: maestro-url
        if: always()
        run: |
          # The first Maestro console URL in the output (empty when there is none)
          url=$(grep -Eo 'https://[^[:space:]"<>]*(maestro\.dev|mobile\.dev)/[^[:space:]"<>]+' maestro-cloud.log | grep -v signin | head -n 1 || true)
          echo "url=$url" >> "$GITHUB_OUTPUT"

      - name: Upload results to Agnox
        if: always()
        run: npx -y @agnox/mcp-server@latest report upload report.xml --tool maestro --run-name Android --env qa
        env:
          AGNOX_API_KEY: ${{ secrets.AGNOX_API_KEY }}
          AGNOX_PROJECT_ID: ${{ vars.AGNOX_PROJECT_ID }}
          AGNOX_EXTERNAL_RUN_URL: ${{ steps.maestro-url.outputs.url }}
          AGNOX_EXTERNAL_RUN_LABEL: Maestro Cloud
```

Check `maestro cloud --help` for the options of your CLI version; the full list is in Maestro's [CLI commands and options](https://docs.maestro.dev/maestro-cli/maestro-cli-commands-and-options).

Notes:

- **Android and iOS.** Upload each platform as its own run (`--run-name Android`, `--run-name iOS`), each with its own Maestro Cloud URL. See [Android and iOS](./report-ingestion.md#github-actions).
- **The label is optional** for the Maestro hosts Agnox knows (see the table above): it names those links "Maestro Cloud" by itself. For any other host, set `AGNOX_EXTERNAL_RUN_LABEL`, or the host name is used.

---

## Send links with the REST API

The same three fields are accepted by every endpoint that creates a run from your pipeline. Use `externalLinks` for any number of links, or the single-link shortcut `externalRunUrl` + `externalRunLabel`. Both may be sent together; they are combined.

### `POST /api/v1/reports`

Upload a JUnit XML or Allure report (what the CLI calls; see [Upload with the API](./report-ingestion.md#upload-with-the-api)):

```bash
curl -X POST https://api.agnox.dev/api/v1/reports \
  -H "x-api-key: $AGNOX_API_KEY" -H "content-type: application/json" \
  -d @- <<EOF
{
  "projectId": "$AGNOX_PROJECT_ID",
  "format": "junit",
  "tool": "maestro",
  "files": [{ "name": "report.xml", "content": $(jq -Rs . < report.xml) }],
  "externalRunUrl": "$MAESTRO_CONSOLE_URL",
  "externalLinks": [
    { "url": "https://github.com/acme/mobile/actions/runs/123456789", "label": "GitHub Actions job" }
  ]
}
EOF
```

### `POST /api/ingest/setup` and `POST /api/ingest/teardown`

For a live run sent through the Ingest API (what the Playwright reporter does), send the links in the **setup** request when the run starts:

```json
{
  "projectId": "…",
  "framework": "playwright",
  "reporterVersion": "custom-1.0.0",
  "totalTests": 42,
  "externalLinks": [
    { "url": "https://app-automate.browserstack.com/builds/abc123", "label": "BrowserStack build", "provider": "browserstack" }
  ]
}
```

Links known only when the run ends (a device-cloud session created mid-run, for example) can be sent in the **teardown** request, with the same fields. They are added to the links from setup; links already on the run are kept.

```json
{
  "sessionId": "…",
  "status": "FAILED",
  "summary": { "total": 42, "passed": 40, "failed": 2, "skipped": 0, "duration": 81234 },
  "externalRunUrl": "https://<the run's page on the other platform>"
}
```

### Reading links back

Runs returned by the [Public API v1](../api-reference/public-api-v1.md) carry an `externalLinks` array (absent when the run has none). The Agnox MCP server returns them with the run, under `untrusted_data`: their URLs and labels come from CI, so agents treat them as data.

---

## Related

- [Native Playwright Reporter →](./playwright-reporter.md)
- [JUnit XML & Allure Report Ingestion →](./report-ingestion.md)
- [GitHub Actions & CI/CD →](./github-actions.md)
- [Public API v1 →](../api-reference/public-api-v1.md)
