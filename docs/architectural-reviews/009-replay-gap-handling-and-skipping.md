# Architectural Review 009: Replay Gap Handling & Auto-Skip Strategy
**Status:** DRAFT PROPOSAL
**Category:** UX | Time Management | Data Integrity
**Date:** 2026-01-21

---

## 1. Problem: The "Ghost Candle" & Gap Stall
During backtesting replay, the engine encounters "Data Gaps" (e.g., weekends, holidays, or missing historical data).

### A. The Visual Artifact (Ghosting)
*   **Current Behavior**: The `Virtual Tick Interpolation` logic in `ReplayEngine` attempts to render a "forming" candle if it finds a data entry at exactly `periodStart`. 
*   **The Glitch**: During a long gap, it finds the "first" candle of the gap, renders it as a forming candle for one step, but then erases it in the next step because the clock has moved beyond that specific candle's timestamp. This creates an "appears then disappears" flicker.

### B. The Performance Bottleneck
*   **Observation**: Natural time winding (60s increments) through a 2-day weekend gap requires 2,880 "ticks". Even at 100x speed, this results in nearly 30 seconds of "dead air" where the chart is frozen and nothing happens.

## 2. Recommendation: "Auto-Skip" Strategy
To maintain a professional and efficient backtesting experience, the system should treat time as a **discontinuous sequence of available data** rather than a strict linear clock during gaps.

### A. State Management (`ReplayContext.tsx`)
*   Introduce `skipGaps: boolean` to the `ReplayState`.
*   Defaults to `true` for a high-efficiency "professional" feel, but toggleable for strict strategy testing.

### B. Logic Extension (`ReplayEngine.ts`)
*   Implement a `findNextValidTime(currentTime: number): number` helper.
*   The `step()` function should invoke this helper if `skipGaps` is enabled and no data exists for the current `currentTime`.

### C. UX & Transparency
*   **Control**: Add a "Skip Data Gaps" toggle in the **Data Tab** (`DataReadinessHub.tsx`) under a "Replay Settings" section.
*   **Feedback**: Update `ChartOverlay.tsx` to display a transient indicator: `[⚠ Skipping Gap: 2d 4h]` when a major time jump occurs during playback.

---

## 3. Critical Analysis: The "Flat Candle" Regression

### A. Observation
As seen in the provided [screenshot_0](file:///C:/Users/RZ1/.gemini/antigravity/brain/22a05190-8a3c-4354-9b9c-910c15a6f8a0/uploaded_image_0_1768942590155.png) and [screenshot_1](file:///C:/Users/RZ1/.gemini/antigravity/brain/22a05190-8a3c-4354-9b9c-910c15a6f8a0/uploaded_image_1_1768942590155.png), when replaying through a range where **no sub-timeframe data (M1-M30)** is available, the H1 candlesticks lose their body and wicks, appearing as flat horizontal lines.

### B. Root Cause: Data Truncation in Fallback
*   **The Logic Error**: In `ReplayEngine.getVisibleHistory`, the "Virtual Tick" fallback (Segment 3) builds a forming candle based only on the current `currentTime`.
*   **The Structural Flaw**: When the aggregator fails to find sub-TF ticks, it attempts to "invent" a candle. However, it only looks at the *current* `periodStart`. It ignores the rich OHLC data already present in the source `history[timeframe]` for that specific timestamp.
*   **The Result**: The engine creates a candle where `Open = High = Low = Close`, effectively collapsing the candlestick into a single price point. The "Normal Look" only returns when the user switches TFs because that triggers a full `setData()` refresh from the raw database, bypassing the broken "live building" logic.

### C. Recommendation: "Preservation of Path"
The `Virtual Tick` logic should not "invent" a price from scratch. Instead, it must **inherit** the OHLC bounds from the existing historical candle for that period, only using the "interpolated price" to update the `Close` and potentially expand the `High/Low` bounds.

---

## 4. Final Recommendation: The Case for Simplicity

### A. The "Virtual Tick" Verdict
The user has correctly identified that the **Virtual Tick simulation is the root cause** of both the "Flat Candle" visual regression and a loss of "market feel". By mocking price movement via linear interpolation (Open -> High -> Low -> Close), the engine creates a "too smooth" interaction that feels artificial and deceptive.

### B. Impact of Removal
Removing the segment identified in [ReplayContext.tsx:L94-L126](file:///c:/Users/RZ1/Documents/Development/260118-Trading-Platform/context/ReplayContext.tsx#L94-L126) will result in the following behavior:
1.  **Preservation of "Universal Sync"**: If ANY lower timeframe data (M1, M5, M15) exists, the Cascading Aggregator will still build the HTF candle tick-by-tick. **This remains perfectly smooth**.
2.  **Truthful Stuttering (Scarcity Only)**: If NO sub-timeframe data exists (e.g., replaying a historical range where only H1 was downloaded), the chart will remain static at the last closed candle.
3.  **Sudden Realization**: In the scarcity scenario, the new H1 candle will only "pop" into existence once its period is complete (when it becomes a "closed" candle).
4.  **Removal of the "Flat Line"**: Since the engine stops trying to "invent" a forming candle from zero data, the collapsed OHLC artifacts (flat lines) are eliminated entirely.

### C. Strategic Shift
We will pivot from "Visual Smoothing" to **"Temporal Transparency"**. Instead of faking ticks, we will:
1.  **Purge all Virtual Tick logic**.
2.  **Lean on the "Skip Gaps" toggle**: If the user wants to avoid the "Static Chart" feel, they can enable Auto-Skip.
3.  **Status over Simulation**: Use the `ChartOverlay` to tell the user *why* nothing is moving (e.g., "Market Static: No granular data available").

---
*Documented by Antigravity*
