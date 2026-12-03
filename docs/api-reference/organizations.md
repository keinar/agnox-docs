---
id: organizations
title: Organizations API
sidebar_position: 3
---

# Organizations API

Base URL: `/api/organization`

All organization endpoints require authentication via `Authorization: Bearer <token>`.

---

## GET `/api/organization`

Get current organization details.

**Auth:** All roles

### Response (200 OK)

```json
{
  "success": true,
  "organization": {
    "id": "507f191e810c19729de860ea",
    "name": "Acme Corp",
    "slug": "acme-corp",
    "plan": "free",
    "limits": {
      "maxProjects": 1,
      "maxHostedRuns": 15,
      "maxExternalRuns": 250,
      "maxTestRuns": 15,
      "retentionDays": 7,
      "maxUsers": 3,
      "maxConcurrentRuns": 1,
      "maxStorageBytes": 1073741824,
      "currentStorageUsedBytes": 0
    },
    "userCount": 2,
    "userLimit": 3,
    "aiAnalysisEnabled": true,
    "createdAt": "2026-01-15T10:00:00.000Z"
  }
}
```

> **Limits:** `maxHostedRuns` is the monthly **Agnox Hosted Runs** quota and `maxExternalRuns` the monthly **External CI Runs** quota (both reset on the 1st of each calendar month). `retentionDays` is your plan's history retention (7 / 14 / 30 / 90). `maxTestRuns` is a **deprecated** alias of `maxHostedRuns`, kept for backward compatibility — don't use it in new integrations.

---

## PATCH `/api/organization`

Update organization settings.

**Auth:** Admin only

### Request Body

```json
{
  "name": "New Organization Name",
  "aiAnalysisEnabled": false
}
```

| Field | Type | Description |
|-------|------|-------------|
| `name` | string | Organization name (2–100 characters) |
| `aiAnalysisEnabled` | boolean | Enable/disable AI failure analysis |

### Response (200 OK)

```json
{
  "success": true,
  "message": "Organization settings updated successfully",
  "organization": { "id": "...", "name": "New Name", "aiAnalysisEnabled": false }
}
```

All settings changes are logged to the `audit_logs` collection.

---

## GET `/api/organization/usage`

Get usage statistics for the current billing period.

**Auth:** All roles

### Response (200 OK)

```json
{
  "success": true,
  "usage": {
    "currentPeriod": {
      "startDate": "2026-02-01T00:00:00.000Z",
      "endDate": "2026-02-28T23:59:59.999Z"
    },
    "hostedRuns": { "used": 6, "limit": 15, "percentUsed": 40 },
    "externalRuns": { "used": 45, "limit": 250, "percentUsed": 18 },
    "testRuns": { "used": 6, "limit": 15, "percentUsed": 40 },
    "users": { "active": 2, "limit": 3 },
    "storage": { "usedBytes": 524288000, "limitBytes": 10737418240 }
  },
  "alerts": [
    {
      "type": "warning",
      "resource": "hostedRuns",
      "message": "You've used 80% of your monthly hosted runs",
      "percentUsed": 80
    }
  ]
}
```

`hostedRuns` counts runs executed in an Agnox container, `externalRuns` runs reported by `@agnox/playwright-reporter`; each has its own monthly limit. `testRuns` is a deprecated alias of `hostedRuns`. A `limit` of `-1` means unlimited.

### Alert Types

| Type | Trigger |
|------|---------|
| `info` | 50–79% of limit used |
| `warning` | 80–99% of limit used |
| `critical` | 100% reached |

---

## GET `/api/organization/ai-config`

Get AI configuration (model selection and BYOK status).

**Auth:** All roles

---

## PATCH `/api/organization/ai-config`

Update AI configuration (default model, BYOK keys).

**Auth:** Admin only

---

## GET `/api/organization/webhook-secret`

Reports whether a PR webhook secret is configured. The secret itself is never returned.

**Auth:** Admin only

### Response (200 OK)

```json
{
  "success": true,
  "data": { "configured": true, "rotatedAt": "2026-11-09T12:00:00.000Z" }
}
```

---

## POST `/api/organization/webhook-secret`

Generates or rotates the PR webhook secret. The plaintext is returned only in this response, and the previous secret stops working immediately.

**Auth:** Admin only

### Response (200 OK)

```json
{
  "success": true,
  "data": { "secret": "<64 hex characters>", "rotatedAt": "2026-11-09T12:00:00.000Z" }
}
```

---

## GET `/api/integrations/linear`

Get current Linear integration status for the organization.

**Auth:** All roles

### Response (200 OK)

```json
{
  "success": true,
  "data": {
    "enabled": true,
    "teamId": "TEAM-abc123"
  }
}
```

The stored API key is never returned in plaintext. `enabled` is `true` once a valid key has been saved.

---

## PUT `/api/integrations/linear`

Store or update the Linear API key and team ID.

**Auth:** Admin only

### Request Body

```json
{
  "apiKey": "lin_api_...",
  "teamId": "TEAM-abc123"
}
```

The `apiKey` is encrypted at rest using AES-256-GCM before being stored. Setting `enabled: false` explicitly disables the integration without removing the stored credentials.

### Response (200 OK)

```json
{
  "success": true,
  "message": "Linear integration saved successfully"
}
```

---

## GET `/api/integrations/monday`

Get current Monday.com integration status.

**Auth:** All roles

### Response (200 OK)

```json
{
  "success": true,
  "data": {
    "enabled": true,
    "boardId": "12345678",
    "groupId": "topics"
  }
}
```

---

## PUT `/api/integrations/monday`

Store or update the Monday.com API token, board ID, and optional group ID.

**Auth:** Admin only

### Request Body

```json
{
  "apiKey": "eyJhbGciOiJIUzI1NiJ9...",
  "boardId": "12345678",
  "groupId": "topics"
}
```

---

## GET `/api/integrations/monday/form-metadata`

Fields for the per-item form of the Create Item modal: the writable columns and groups of the organization's **saved** board, plus the saved defaults. Always uses the saved board ID and encrypted token; nothing in the request can change them.

**Auth:** Admin, Developer (the roles that may create items)

### Response (200 OK)

```json
{
  "success": true,
  "data": {
    "boardId": "12345678",
    "boardName": "QA Board",
    "columns": [
      { "id": "status", "title": "Status", "type": "status", "writable": true, "labels": [{ "id": "1", "label": "Bug" }] },
      { "id": "text_env", "title": "Environment", "type": "text", "writable": true }
    ],
    "groups": [{ "id": "topics", "title": "Bugs" }],
    "assignees": [{ "id": 123, "name": "Dana Levi", "kind": "person", "email": "dana@example.com" }],
    "defaultGroupId": "topics",
    "defaultColumnValues": { "status": { "label": "Bug" } }
  }
}
```

`assignees` are the people and teams for `people` columns; empty when the board has no such column or the token may not list them.

`404` when the integration is not configured or disabled. Admins can preview any board (including read-only columns) with `POST /api/integrations/monday/board-metadata`.

---

## POST `/api/monday/items`

Create a Monday.com board item from an execution.

**Auth:** Admin, Developer

### Request Body

```json
{
  "executionId": "execution-task-id",
  "title": "Login test fails on staging",
  "description": "Markdown description, posted as an update",
  "groupId": "new_group12345",
  "columnValues": { "status": { "label": "Regression" }, "text_env": null }
}
```

`groupId` and `columnValues` are optional. `columnValues` is merged over the saved default column values (its keys win; `null` drops a default for this item) and follows the same rules (JSON object keyed by column ID, 16 KB at most after merging).

### Response (201 Created)

```json
{
  "success": true,
  "data": {
    "id": "987654321",
    "url": "https://myteam.monday.com/boards/12345678/pulses/987654321"
  }
}
```

`url` is the workspace link to the item; it is omitted when Monday.com returns none and the account slug cannot be read. `warning` is added when the item was created but its description could not be posted. The item ID and URL are linked to the execution and shown in its details.

---

## DELETE `/api/integrations/:provider`

Unlink an integration by removing its stored credentials from the organization.

**Auth:** Admin only

**Supported providers:** `github`, `gitlab`, `azuredevops`, `bitbucket`, `jira`, `linear`, `monday`, `slack`

### Response (200 OK)

```json
{
  "success": true,
  "message": "Integration unlinked successfully"
}
```

---

## POST `/api/linear/issues`

Create a Linear issue from an execution and record the link bidirectionally.

**Auth:** All roles (JWT required)

### Request Body

```json
{
  "taskId": "execution-task-id",
  "title": "Login test fails on staging",
  "description": "## Root Cause\n..."
}
```

### Response (201 Created)

```json
{
  "success": true,
  "data": {
    "issueId": "ABC-123",
    "issueUrl": "https://linear.app/myteam/issue/ABC-123"
  }
}
```

The `issueId` and `issueUrl` are linked to the execution for bidirectional traceability.

---

## Related

- [Authentication API →](./authentication)
- [Users API →](./users)
- [Invitations API →](./invitations)
