---
id: test-optimizer
title: Smart Test Optimizer
sidebar_position: 4
---
 
# Smart Test Optimizer

Convert selected test cases into clean, standardized **BDD (Behavior-Driven Development)** steps — with duplicate detection and edge-case suggestions.

> **Requires:** `testOptimizer` feature flag enabled in **Settings → Features**.

---

## BDD Conversion Flow

1. Navigate to **Test Cases**.
2. Select one or more test cases using the checkboxes (up to **20 per batch**).
3. Click **Optimize with AI** in the floating Bulk Actions bar.
4. The optimizer makes **one AI call** for the whole batch. For each test case it:
   - Rewrites the existing steps in `Given / When / Then` BDD format
   - Counts the duplicate steps it removed
   - Proposes additional edge-case scenarios, with a short rationale

   Agnox then checks the answer in code: results for IDs that were not in your selection, and repeated IDs, are dropped, so only the cases you selected can change.

5. Results are presented in the **Optimized Test Cases** modal:
   - **Left pane:** Original steps
   - **Right pane:** Proposed BDD steps with rationale annotations
   - **Edge Cases panel:** New scenarios the optimizer recommends

---

## Accepting Optimizations

| Action | Effect |
|--------|--------|
| **Apply Optimization** | Saves a single case's changes via `PUT /api/test-cases/:id` |
| **Apply All** | Saves all approved optimizations in one action |

You can accept or reject changes on a per-case basis before saving.

---

## Related

- [Test Cases →](../core-features/test-cases)
- [AI Configuration & BYOK →](./configuration)
