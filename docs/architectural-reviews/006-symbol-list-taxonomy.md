# Architectural Review 006: Symbol List Taxonomy
**Status:** DESIGN PROPOSAL
**Category:** Data Organization & User Experience
**Date:** 2026-01-18

---

## 1. Context & Critique
The current design has a single **Watchlist** as the only user-facing symbol container. Data that exists in the database but is *not* in the Watchlist is labeled "Orphaned" or "Hidden."

**The Problem with "Orphaned":**
*   **Negative Connotation:** "Orphaned" implies data that is *unwanted* or *lost*. In reality, a user might have intentionally downloaded `BTCUSD` for backtesting a year ago. It's not lost; it's **archived**.
*   **Binary View:** The current model forces a symbol into one of two states: "Actively Watched" or "Abandoned." There is no middle ground for symbols that are useful but not part of the current trading session.

## 2. Proposed Multi-List Taxonomy

| List Name | Purpose | Behavior |
| :--- | :--- | :--- |
| **Watchlist** | The user's active trading session. Symbols here are **actively synced** and displayed in the chart switcher. | Real-time sync priority. |
| **Library** | A catalog of all symbols that have **any data** in the local database. This is a "Read-Only" reflection of what's on disk. | No sync. Display-only. |
| **Favorites** | (Optional) A user's long-term bookmarks, regardless of whether data is downloaded. | No sync. Persisted preference. |

## 3. Architectural Benefits

### A. The "Library" as a Data Inventory
Instead of calling symbols "Orphaned," we present them in a **Library** view. This changes the user's mental model from "I have garbage in my database" to "I have an inventory of historical data."

*   **Visibility:** Users can browse their local data library without affecting their active Watchlist.
*   **Action:** From the Library, a user can "Add to Watchlist" (promotes a symbol to active sync) or "Delete from Library" (purges the data).

### B. Watchlist as a "Session"
The Watchlist becomes a lightweight pointer to what the user is *currently* focused on. It doesn't need to represent everything the user has ever downloaded. This reduces sync overhead and keeps the UI clean.

### C. Derived State
*   **Orphaned (Removed):** No longer a concept. All data is either in the **Library** (has data) or not.
*   **Watchlist:** A subset of the Library that represents active focus.

## 4. Technical Implementation Notes
*   **Library Source:** `db.getAllSymbols()` already provides this. It's a direct reflection of IndexedDB.
*   **Watchlist Source:** `localStorage` (as currently implemented).
*   **UI:** A new "Library" tab in the Sidebar, perhaps next to the current Watchlist, or a filter toggle.

## 5. Recommendation
Adopt the **Watchlist + Library** model. This:
1.  Removes the negative "Orphaned" label.
2.  Gives users a "Data Inventory" view.
3.  Separates "Focus" (Watchlist) from "Storage" (Library).

---
*Documented by Antigravity*
