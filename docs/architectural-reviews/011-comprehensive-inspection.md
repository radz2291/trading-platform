# Architectural Review 011: Comprehensive Codebase Inspection
**Status:** ANALYSIS
**Category:** General
**Date:** 2026-01-25

---

## 1. Executive Summary
The Agilium Trade Platform exhibits a "Schizophrenic Architecture." It is currently in a half-migrated state between a legacy React-driven architecture and a modern Headless Engine-driven architecture. While the individual "Engines" (`TradingEngineCore`, `OrderEngine`) are solid and well-typed, they are wrapped in React Contexts (`DataContext`, `ReplayContext`) that aggressively duplicate their state, creating a "Triple State" problem (Database -> Engine -> React State). This leads to excessive re-renders, complex synchronization logic, and fragility in data consistency. The platform works, but it is fighting against itself.

## 2. Root Cause Analysis

### A. The "Triple State" Data Anomaly
*   **Observation:** Market data exists in three places simultaneously:
    1.  **Persistent:** IndexedDB (`DatabaseService`)
    2.  **Headless:** `TradingEngineCore` (in-memory `MarketEngine`)
    3.  **Reactive:** `DataContext` (`state.history`) and `ReplayContext` (`state.visibleData`)
*   **The Gap:** There is no "Single Source of Truth." The `DataContext` loads data from DB into a React state array (`history`), while the `TradingEngineCore` independently "hydrates" from the same DB.
*   **Impact:** Performance is halved (double memory usage, double fetching). Synchronization bugs arise when one layer updates (e.g., a background sync) and the others are not guaranteed to reflect it instantly. The `DataContext` re-renders the entire app tree whenever `history` updates, which is catastrophic for high-frequency updates.

### B. Reactive Split-Brain (Simulation vs. Visualization)
*   **Observation:** `ReplayContext` subscribes to `TradingEngineCore`. When the engine ticks, `ReplayContext` receives the state, *re-calculates* `visibleData` inside a React state update (Line 63-83 in `ReplayContext.tsx`), and triggers a re-render.
*   **The Gap:** The visualization layer (`ReplayContext`) is trying to manage simulation data. It should only care about *rendering*.
*   **Impact:** The React render cycle is coupled to the simulation `tick`. If the simulation runs at 60Hz, React tries to render at 60Hz. The `visibleData` calculation (slicing arrays) happens on the main thread inside the React render phase (via setState), blocking UI responsiveness.

### C. Leaky Component Logic (The "Fat Chart")
*   **Observation:** `TradingViewChart.tsx` contains significant business logic:
    *   It calculates Indicators inside `useEffect` (Lines 288-341).
    *   It manages data "freshness" and prevents updates based on `needsFullRefresh`.
    *   It listens to `data` props which are massive arrays.
*   **The Gap:** Visual components should be dumb. They should receive a `ref` to a stream or a lightweight signal, not perform math usage.
*   **Impact:** Adding new indicators or changing chart behavior requires modifying the complex `TradingViewChart` component, violating the Open-Closed Principle.

## 3. Structural Analysis

The codebase is technically "Strictly Typed" (good usage of TypeScript), but structurally "Coupled."

1.  **Service Layer (Strong):** The `services/engine` directory is excellent. `OrderEngine`, `MarketEngine`, and `TimeEngine` are pure, testable, and isolated. This is the strongest part of the codebase.
2.  **Context Layer (Weak):** The Contexts act as "God Objects" that try to bridge the React world and the Engine world by copying everything. `DataContext` is particularly problematic as it effectively acts as an in-memory database implemented in `useState`.
3.  **Component Layer (Mixed):** Components like `TradingViewChart` are too "smart." They know too much about how data is structured and how to manipulate it.

**Metaphor:** The application has installed a Ferrari engine (`TradingEngineCore`) but hooked it up to a wagon cart's wheels (`React Context State`). The engine wants to go fast, but the wheels are wobbling (Re-renders).

## 4. Recommendations

### Phase 1: Sever the "Triple State" (High Impact)
*   **Stop storing history in DataContext:** `DataContext` should manage *metadata* (current symbol, timeframe, sync status) but NOT the actual candle arrays.
*   **Direct Stream to Chart:** The Chart should read data directly from the `TradingEngineCore` (or a `ChartEngine` wrapper) via a `ref` or a subscription that bypasses React state for the bulk data.
*   **Lazy Hydration:** The Engine should load data on demand. The UI should ask "Engine, do you have data?" and if not, show a loader while the Engine fetches it from DB/Net.

### Phase 2: Headless Visualization (Medium Impact)
*   **Extract Indicator Logic:** Move indicator calculations out of `TradingViewChart` and into an `AnalysisEngine` or `IndicatorService`. The chart should just receive `LineSeries` data points.
*   **Thin ReplayContext:** `ReplayContext` should trigger the Engine's `play/pause` but shouldn't mirror the tick data. The Chart should subscribe to the Engine's tick directly.

### Phase 3: Strict Boundaries (Long Term)
*   **View Model Pattern:** Introduce strictly typed View Models for the components. `TradingViewChart` should expect `ChartViewModel`, not raw `Candle[]`.

## 5. Metrics & Quality
*   **Coupling:** High (Context <-> Engine)
*   **Cohesion:** Mixed (Services are cohesive, Contexts are not)
*   **Testability:** Services are highly testable. Contexts are hard to test because they mix state and effects.

---
*Documented by Antigravity*
