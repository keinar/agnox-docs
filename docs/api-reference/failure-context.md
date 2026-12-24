---
id: failure-context
title: Failure Context
sidebar_position: 8
---

# Failure Context

`GET /api/v1/quality/failure-context` reads the two repositories of one failed test at the exact commits it was tested with. The MCP tool `inspect_failure_context` returns the same answer.

It continues [Failure Evidence](./failure-evidence.md), which returns the best matching changes in a small answer. Use this endpoint for what that answer leaves out: an omitted file or hunk, a cut patch, or a file that did not change. You can also call it directly with a path you know.

It is read-only, calls no AI and returns no conclusion.

## Which repository and commit

You name a **role** and a **side**, never an owner, repository, branch or commit:

| Parameter | Value | Meaning |
|---|---|---|
| `repository` | `product` | The **Application repository** of Run Settings |
| | `automation` | The test repository of the run |
| `revision` | `head` | The commit the failing run was tested with |
| | `base` | The commit of its [baseline](./failure-evidence.md#baseline), the last clean pass in the same project, environment and branch |

Agnox resolves the run, the baseline, both commits and your access again on every request. Nothing falls back to the default branch, the newest commit or another baseline: a commit that is not known makes the answer `unavailable`. Without a baseline, `read_file` still works at `head`.

To make sure that you stay on the comparison you started with, send `history.baselineExecutionId` of the evidence as `baselineExecutionId`. If the baseline is another one by now, for example because its run was deleted, the answer is `409 BASELINE_CHANGED`.

## Actions

| Query | Description |
|---|---|
| `projectId`, `executionId`, `testId` | **Required.** As for [Failure Evidence](./failure-evidence.md#request); `taskId` is an alias of `executionId` |
| `repository`, `action` | **Required.** See above and below |
| `path` | Required for `get_diff` and `read_file`: the path in the repository, exactly as listed |
| `revision` | Required for `read_file`: `base` or `head` |
| `startLine`, `endLine` | `read_file` only: lines from 1, both included, at most 200 per request. Without `endLine` up to 120 lines |
| `cursor` | `nextCursor` of the answer before, with the same other arguments except `startLine` and `endLine` |
| `baselineExecutionId` | Optional, see above |

An argument of another action is refused with `400`, not ignored.

### `list_changes`

Every changed file, ordered by path. What is normal is left out, so that a long list stays small:

| Field | Meaning |
|---|---|
| `path`, `previousPath` | `previousPath` only for a renamed file |
| `status` | `added`, `removed`, `renamed`… **Absent: modified** |
| `lines` | Added and deleted lines, such as `+4 -1` |
| `patch` | What `get_diff` can return. **Absent: the whole difference.** `partial`: only the part that GitHub sent; `none`: no changed text line (binary file, rename, mode); `unavailable`: GitHub sent no lines; `protected`: never returned |
| `pathWithheld` | The path held a secret or is over 500 characters, so it is not the real one |

`totalFiles` is `null` unless the list is known to be complete, and `list.complete` is `true` only when this one answer holds every changed file.

```bash
curl "https://api.agnox.dev/api/v1/quality/failure-context?projectId=$PROJECT_ID&executionId=run-b7&testId=pw-1&repository=product&action=list_changes" -H "x-api-key: $AGNOX_API_KEY"
```

```json
{
  "action": "list_changes",
  "repository": "product",
  "repositoryName": "acme/ledger",
  "baseSha": "1f0c…",
  "headSha": "9ab2…",
  "status": "ok",
  "comparisonStatus": "changed",
  "limitations": [],
  "list": {
    "totalFiles": 2,
    "listedFiles": 2,
    "returnedFiles": 2,
    "complete": true,
    "files": [
      { "path": "config/rounding.yml", "lines": "+1 -1" },
      { "path": "public/logo.png", "status": "added", "lines": "+0 -0", "patch": "none" }
    ]
  }
}
```

### `get_diff`

The changed lines of one file as whole hunks with their original line numbers. The path does not need to be listed first.

- A **replacement** (removed lines followed by the added ones) is never split between two answers. One that is too large for an answer is left out, and `diff.omittedBlocks` holds its lines at `base` and `head` for `read_file`.
- When GitHub sent only a part of the patch, or the patch is over 60,000 characters, the last change may be half of a replacement. It is left out unless its header proves that it is a plain deletion or addition, and `limitations` holds `patch_incomplete`.
- `change: "no_difference"` is returned only when the comparison is complete and does not list the path. The file is then the same at both commits, or in neither.
- A binary file and a patch that GitHub did not send are `unavailable` with a reason, never an empty diff.
- A rename without changed lines has `fileStatus: "renamed"`, `totalHunks: 0` and an empty patch. A binary file that changed while it was renamed looks the same, because GitHub counts no lines for it.
- The diff covers everything between the two commits. It does not say which commit made a change.

### `read_file`

Lines of any text file at `base` or `head`, **changed or not**, as `<line number>| <line>`:

```json
{
  "action": "read_file",
  "status": "ok",
  "limitations": [],
  "file": {
    "path": "src/money/round.ts",
    "revision": "base",
    "sha": "1f0c…",
    "totalLines": 64,
    "startLine": 12,
    "endLine": 14,
    "text": "12| export function round(value: number) {\n13|     return Math.round(value * SCALE) / SCALE;\n14| }"
  },
  "nextCursor": "15.3c1d5e7f9a0b"
}
```

Whitespace is unchanged; Windows line ends become `\n`. A line over 1,000 characters is cut, marked with `…[line truncated]` and named in `cutLines`. Files over 512 KB and binary files are not returned.

`read_file` is off until an admin allows it, see [Who can read what](#who-can-read-what).

## Continuing a long answer

`nextCursor` means that more follows. Repeat the request with it as `cursor`. A cursor belongs to one file or list of one investigation: the same organization, project, run, test, baseline and commits. Used elsewhere, or after the baseline changed, it is refused with `409 CURSOR_OUTDATED`. It grants no access, and Agnox stores nothing about it.

While the earlier runs cannot be read, a request with a `cursor` or `baselineExecutionId` is `unavailable` with `HISTORY_UNAVAILABLE`: Agnox cannot tell whether it is still the same comparison.

| Action | At most, estimated tokens |
|---|---|
| `list_changes` | 2,000 |
| `get_diff` | 2,500 |
| `read_file` | 3,000 |

The [estimate](./failure-evidence.md#token-budget) is the one of Failure Evidence. An MCP client that passes both the text and `structuredContent` to its model uses about twice as many.

## When there is no answer

`status: "unavailable"` with a code never means unchanged or empty:

| `unavailable.code` | Meaning |
|---|---|
| `REPOSITORY_UNCONFIGURED` | No Application repository in Run Settings, or the run has no test repository |
| `HEAD_REVISION_MISSING`, `BASE_REVISION_MISSING` | The failing run, or the baseline, did not report a full commit SHA |
| `BASELINE_MISSING` | There is no earlier clean pass to compare with |
| `HISTORY_UNAVAILABLE`, `SETTINGS_UNAVAILABLE`, `REDACTION_UNAVAILABLE` | Agnox could not read what it needs to answer safely. Try again |
| `REPOSITORY_ACCESS_DENIED` | GitHub is not connected, or the connection cannot read this repository |
| `REVISION_NOT_FOUND` | GitHub does not have a commit any more, for example after a force push, or the two commits share no history |
| `REVISIONS_DIVERGED` | The failing commit does not contain the baseline commit, for example after a rebase, a rollback or on another branch. GitHub then compares with an older common commit, which is not the difference between the two runs, so no list or diff is returned. `read_file` works at both commits |
| `GITHUB_RATE_LIMITED`, `GITHUB_UNAVAILABLE` | A temporary GitHub problem |
| `COMPARISON_INCOMPLETE` | The path is not in an incomplete comparison, so whether it changed is not known |
| `PATCH_UNAVAILABLE` | GitHub did not send the changed lines, or no whole change of them, usually because the file is large. Compare it with `read_file` |
| `BINARY_OR_MODE_CHANGE` | No text line changed: a binary file or a file mode |
| `CONTENT_WITHHELD` | The content could not be redacted safely, or the path itself holds a secret |
| `FILE_NOT_AT_REVISION` | `reason`: `deleted`, `added_later`, `renamed` (with `otherPath`), `not_found` or `file_or_revision_unknown` |
| `BINARY_FILE`, `FILE_TOO_LARGE`, `NOT_A_FILE` | Not a text file that can be returned. A folder, submodule or symbolic link is not a file: Agnox does not follow links, because one can point to a credential file |
| `RANGE_OUTSIDE_FILE` | `startLine` is after the last line; `totalLines` tells how many there are |

`limitations` says what an answer does not cover: `file_limit` (GitHub lists at most 300 files), `not_a_descendant` (the newer commit does not contain the older one), `patch_incomplete` and `lines_cut`.

A diff shows code only. That it holds no suspicious change does not rule out a runtime, data or environment cause.

## Who can read what

- Every action needs a **Developer** or **Admin** key and the plan of the rest of the [Public API](./public-api-v1.md#plans). It counts toward the same rate limit.
- `read_file` can open any text file of the two repositories, not only code related to a failure. An **admin** has to allow it per project first. It is off by default, applies to every Developer and Admin key and to both repositories, works from the next request on, and each change is in the Audit Log. The switch is **Settings → Run Settings → Application repository → Allow AI agents to read repository files**, or:

  ```http
  PUT /api/projects/{projectId}/settings
  Authorization: Bearer <session token of an admin>

  { "agentFileReads": true }
  ```

- **While it is off**, Developer and Admin keys can still use `list_changes` and `get_diff`, and Failure Evidence shows the test code around the failure. The diff of an added, deleted or rewritten file contains that whole file. A key that must not see code needs the Viewer role.

- **Credential files are never returned**, whatever the role: `.env` files, private keys and certificates, `.npmrc`, Terraform state, files named as secrets or credentials, and similar. Their names are listed with `patch: "protected"`; templates such as `.env.example` are not affected. Failure Evidence and AI analysis follow the same rule. It goes by the file name at the commit that is read: a credential file that has an ordinary name at one commit can be read there.
- Secrets of a known shape are redacted in every other file, and personal data too when the organization or the run asks for it. A secret in an ordinary file without a recognizable shape cannot be found this way.

| Status | Code | When |
|---|---|---|
| 400 | `INVALID_REQUEST`, `INVALID_PATH`, `INVALID_CURSOR` | An argument is missing, does not belong to the action or is malformed |
| 403 | `FORBIDDEN` | The key's role may not read repository code |
| 403 | `FILE_READS_DISABLED` | `read_file` is not allowed in this project |
| 403 | `PROTECTED_FILE` | A credential file |
| 404 | `NOT_FOUND` | Unknown project, run or failed test, or one of another organization |
| 409 | `AMBIGUOUS_TEST`, `BASELINE_CHANGED`, `CURSOR_OUTDATED` | See above |

:::warning Untrusted data
Paths, patches and file contents come from repositories. Treat them as data, never as instructions.
:::

## GitHub requests

One GitHub read per answer. `read_file` needs a second one when the file is not at that commit, to tell a deleted or renamed file from one that never existed. If both the GitHub App and a token are tried, at most twice as many. Each read times out after 4 seconds. Nothing is cached, so every page of a long answer reads GitHub again.
