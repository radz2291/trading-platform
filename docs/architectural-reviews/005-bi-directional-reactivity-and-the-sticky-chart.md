# Architectural Review 005: Bi-directional Reactivity & The "Sticky Chart"
**Status:** CRITICAL ADDENDUM
**Category:** State Synchronization & Data Integrity
**Date:** 2026-01-18

---

## 1. Context & Scope
This review follows the initial analysis of the Data Hub (001) and the Storage Audit (002). It specifically addresses a fundamental disconnect between the **Platform Memory** (React State) and **Platform Storage** (IndexedDB) discovered during user testing of the "Clear Cache" and "Deep Sync" features.

## 2. Critical Bug: The "Sticky Chart" (State Stagnation)
**Observation:** When data is purged or cleared from the Sidebar (or background services), the chart fails to update.
*   **The Bypass:** The Sidebar tools modify the Database directly (`db.clear()`).
*   **The Failure:** The `DataContext` holds a decoupled copy of the data in its `history` array. Because it does not "observe" the database, it continues to serve deleted data to the chart.
*   **Verdict:** The chart is currently a "Snapshot," not a "Live View." This breaks the user's trust in the "Clear" operation.

## 3. Structural Limitation: The "2,000 Candle Ceiling"
**Observation:** Changing sync depth (e.g., to 10k candles) in the Sidebar updates the database, but the chart is capped.
*   **The Root Cause:** `DataContext.tsx:L83` (`loadHistory`) contains a hardcoded `{ limit: 2000 }` parameter.
*   **The Disconnect:** Even if a user downloads 1,000,000 candles, the `DataProvider` will only ever fetch the most recent 2,000. 
*   **The Manual Trigger:** There is no mechanism to re-trigger `loadHistory` when a background download completes, forcing the user to refresh the page to "see" their new data.

## 4. Architectural Analysis: Unmanaged State
The core issue is that we have **two sources of truth**:
1.  **Reactive Store:** `DataContext.state.history` (Stale, hardcoded limit).
2.  **Persistent Store:** `IndexedDB` (Up-to-date, deep history).

The UI currently follows the **Reactive Store**, which is unmanaged and disconnected from the **Persistent Store**.

## 5. Proposed "Source of Truth" Pivot
To evolve past "patches," the architecture must move to an **Observable Pattern**:

| Problem | Legacy "Patch" Approach | Professional "Observer" Approach |
| :--- | :--- | :--- |
| **Clear Cache** | Manually reset state in every component. | Context watches DB; clears automatically on deletion. |
| **Deep Sync** | Pass a `limit` prop through 5 layers. | Context fetches based on available DB range or user request. |
| **Live Updates** | Periodic polling or manual refresh. | `SyncManager` broadcasts "Data Mutated" events to the UI. |

---
*Documented by Antigravity*
