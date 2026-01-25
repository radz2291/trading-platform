# Architectural Review: 011 Refactor Coupling and State

**Status:** DRAFT
**Date:** 2026-01-25
**Author:** AI Assistant (Derived from Insight)

## 1. Problem Description

A recent analysis identified three critical "smells" in the codebase that hinder testability, scalability, and UI reliability:

1.  **Tight Coupling in `TradingEngineCore`:** The Core hardcodes its dependencies (`new MarketEngine()`, etc.) in the constructor, preventing effective unit testing with mocks.
2.  **Overloaded `MarketEngine` ("Candle Forge"):** The `MarketEngine` is responsible for both *storing* data and *synthesizing* intra-candle data during replay. This violates the Single Responsibility Principle.
3.  **"Triple State" in `TradingViewChart`:** The chart component manages its own state reconciliation using complex refs (`prevDataLengthRef`, etc.) rather than acting as a "Passive View" of the engine state.

## 2. Root Cause Analysis

### 2.1 Tight Coupling
*   **Cause:** `TradingEngineCore` instantiates its sub-engines directly.
*   **Impact:** We cannot test the Core in isolation. Testing a simple tick logic requires hydrating a real MarketEngine, which requires a DB connection or complex setup.
*   **Code Evidence:**
    ```typescript
    // TradingEngineCore.ts
    constructor(initialBalance: number = 10000) {
        this.marketEngine = new MarketEngine(); // Hard dependency
        this.orderEngine = new OrderEngine();
    }
    ```

### 2.2 The "Candle Forge"
*   **Cause:** `MarketEngine` contains the `synthesizeTip` method, which contains complex business logic for aggregating lower-timeframe candles into higher-timeframe tips.
*   **Impact:**
    *   `MarketEngine` is effectively a "God Object" managing storage, retrieval, and calculation.
    *   Testing the synthesis logic requires setting up the entire MarketEngine state.
*   **Code Evidence:** `MarketEngine.ts` contains ~70 lines of logic in `synthesizeTip`.

### 2.3 Triple State (Chart)
*   **Cause:** `TradingViewChart` attempts to optimize updates by comparing its own local refs against incoming props/state to decide between `setData` (heavy) and `update` (light).
*   **Impact:**
    *   The UI can desync from the Engine if the refs are not perfectly managed.
    *   The Chart component is "smart" (contains logic) instead of "dumb" (just renders).
    *   Complexity in `useEffect` hooks.

## 3. Proposed Solution (High Level)

### 3.1 Dependency Injection for Core
*   **Method:** Update `TradingEngineCore` constructor to accept interfaces for its sub-engines.
*   **Benefit:** Enables passing `MockMarketEngine` for fast, deterministic unit tests.

### 3.2 Extract `CandleBuilder`
*   **Method:** Move `synthesizeTip` and related aggregation logic into a pure class/static helper `CandleBuilder`.
*   **Benefit:** `MarketEngine` becomes a dumb warehouse. `CandleBuilder` can be unit-tested with simple input/output arrays (no state).

### 3.3 Passive View Chart
*   **Method:** Move the "Diffing" logic (is this a new candle or an update?) into the Core or a specific Presenter. The Chart simply exposes a clean `update(candle)` or `setData(candles[])` method, or reacts to a specific event type.
*   **Benefit:** React component becomes purely about rendering pixels.

## 4. Recommendations

1.  **Refactor `TradingEngineCore` first** to accept dependencies.
2.  **Extract `CandleBuilder` second** to simplify `MarketEngine`.
3.  **Refactor `TradingViewChart` last**, leveraging the cleaner Core API to simplify the React component.

## 5. Risk Assessment

*   **Breaking Changes:** Changing the `TradingEngineCore` constructor will require updating `EngineContext` and all instantiations.
*   **Regression Potential:** Moving `synthesizeTip` requires careful verification that the logic remains identical.
*   **Chart Stability:** Removing the "Triple State" optimization might cause performance issues if not replaced with an efficient Core-side notification system. We must ensure we don't spam `setData`.

