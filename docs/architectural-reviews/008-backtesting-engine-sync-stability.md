# Architectural Review 008: Backtesting Engine Sync & TF Stability
**Status:** FINALIZED ANALYSIS
**Category:** State Management | Data Flow | UI/UX
**Date:** 2026-01-21

---

## 1. Executive Summary
The Backtesting Engine suffers from a critical race condition during timeframe switching that corrupts its MTF (Multi-Timeframe) cache. Furthermore, the "Universal Price Sync" property depends on M1 data resolution; in its absence, the engine reverts to a "jumpy" update cycle tied to the most granular available timeframe, degrading the professional "live building" experience.

## 2. Root Cause Analysis

### A. The "TF Switch Cache Corruption" (Race Condition)
*   **Observation:** In [ReplayContext.tsx](file:///c:/Users/RZ1/Documents/Development/260118-Trading-Platform/context/ReplayContext.tsx#150-161), the `allHistories` cache is updated by an effect that depends on both `dataState.history` and `dataState.currentTimeframe`.
*   **The Gap:** Timeframe switching causes an immediate update to `state.currentTimeframe`, but `dataState.history` lags. This results in "M1" data being cached under the "H1" timeframe key, or a period of empty cache during the switch.
*   **Impact:** Massive visual "pops" and candle distortion during TF switching.

### B. The "Granularity Wall" Bottleneck (Data Scarcity)
*   **Observation:** The "Universal Price Sync" property depends on the most granular available sub-timeframe.
*   **The Gap:** The engine increments `currentTime` in 60s steps. If M1 is missing and the engine falls back to M5, the forming HTF candle only updates every 5 minutes.
*   **Impact:** The user experiences "stuttering" progress. While the clock shows 10:01, 10:02, 10:03... the H1 candle remains frozen until 10:05. This is mathematically correct but visually "glitchy" as the chart stops feeling "live".

### C. The "Taxonomy of Sync Issues"
| Scenario | Behavior | Visual Result |
| :--- | :--- | :--- |
| **Full Coverage** | M1 exists for the entire period. | Perfect, smooth real-time building. |
| **Sparse Coverage** | M1 missing, M5/M15/H1 exist. | "Stuttering" sync (updates in M5/M15 chunks). |
| **Total Scarcity** | Only the current TF exists. | "Pop-in" sync (candle only appears when it closes). |
| **Transition Edge** | Switching from Full to Sparse range. | The latest candle "jumps" or changes shape because the aggregator source changes (e.g., from M1 ticks to M5 ticks). |
| **Resolution Wall** | Clock advances by 1m, but data only exists for M15. | Sensory "pause" for 14 minutes, followed by a sudden "pop" (The Glitch). |

### D. Aesthetic Drift & Persistence Gaps
*   **Observation:** When M1 data ends (e.g., at the 1-month mark), the Universal Sync loses its "Live" source.
*   **The Gap:** The engine defaults to the current timeframe's data. If the user is on H1 and replaying through a range where only H1 exists, the chart stops updating its right-most candle entirely until the hour closes.
*   **Impact:** This lack of "Virtual Ticks" or "Last Price Memory" makes the chart feel broken/frozen, even though it is technically accurate to the database.

### C. The "SetData Hammer" (Inefficient Rendering)
*   **Observation:** [TradingViewChart.tsx](file:///c:/Users/RZ1/Documents/Development/260118-Trading-Platform/components/TradingViewChart.tsx#95-98) calls `candlestickSeries.setData()` on every single clock tick (every second during playback).
*   **The Gap:** `setData` performs a full re-render of the chart series. While correct, it is computationally expensive for large buffers and contributes to the "glitchy feel during high-speed replay (100x+).
*   **Impact:** UI jank during fast playback and unnecessary CPU overhead.

## 3. Structural Analysis
The current architecture splits the "Truth of History" across two contexts: `DataContext` (manages IO and current TF) and `ReplayContext` (manages temporal navigation and MTF cache). 

The reliance on `useData()` inside `ReplayContext` creates a **circular dependency in data flow** where components receive two versions of the same data: one via props from `DataContext` and one via `ReplayEngine` logic. This lack of a single "Truthful Aggregator" for the chart component is the core design flaw.


---
*Documented by Antigravity*
