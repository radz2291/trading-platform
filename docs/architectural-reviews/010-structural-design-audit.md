# Architectural Review 010: Structural Design & Quality Audit
**Status:** ANALYSIS COMPLETE
**Category:** Structural Design
**Date:** 2026-01-22

---

## 1. Executive Summary
The platform exhibits a sophisticated **Reactive Data Architecture** anchored by the `SyncManager`'s priority queue system. However, **Critical Architectural Drift** has been identified in the Visualization Layer. Specifically, the `TradingViewChart` component has violated the "Passive View" principle by instantiating its own `ReplayEngine` logic, leading to **Logic Duplication** (between Context and View) and **State De-synchronization Risks**. While the core `SyncManager` is a high-quality, cohesive service, the React layer suffers from excessive Context Coupling, making components difficult to test or reuse in isolation.

## 2. Root Cause Analysis

### A. Logic Duplication (The "Split Brain" Problem)
*   **Observation:** `TradingViewChart.tsx` (Line 38) instantiates `new ReplayEngine(allHistories)` locally. `ReplayContext.tsx` *also* instantiates `ReplayEngine` inside its methods (`step`, `seek`).
*   **The Gap:** There is no "Single Source of Truth" for the *calculation* of visible candles. The View calculates what to show based on `data` + `time`, while the Context calculates where to go.
*   **Impact:** If the Chart's local engine relies on slightly different state or config than the Context's engine, the UI will show artifacts (flickering, ghost candles). It also forces the Chart to be "Timeframe Aware" rather than just rendering the data it's given.

### B. Logic in View (The "Smart View" Anti-Pattern)
*   **Observation:** `TradingViewChart.tsx` is responsible for calling `engine.getVisibleHistory(...)`.
*   **The Gap:** The View is pulling raw data and transforming it.
*   **Impact:**
    *   **Performance:** Transforming arrays in the Render loop (even with `useMemo`) blocks the UI thread during high-speed replay.
    *   **Testability:** Cannot test the "Visible History" logic without rendering the Chart.

### C. Context Ubiquity & Tight Coupling
*   **Observation:** High-level components (`GlobalMenuManager`, `TradingViewChart`) directly import `useData`, `useUI`, `useReplay`.
*   **The Gap:** Lack of "Container/Presentational" separation.
*   **Impact:** Components are effectively "Global Singletons" because they are hardwired to the specific application Contexts.

## 3. Component Quality Classification

| Component | Role | Coupling | Cohesion | Complexity | Testability | Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **SyncManager.ts** | Core Data Service | **Low** (Ideal) | **High** | Medium | **High** | 🟢 **Healthy** |
| **TradingViewChart.tsx** | Primary Visualization | **High** (Context + Service) | **Low** (Mixed Resp.) | **High** (>350 LOC) | **Low** | 🔴 **Critical** |
| **ReplayContext.tsx** | Time State Manager | **High** (UI + Data + Logic) | **Medium** | **High** | **Low** | 🟠 **At Risk** |
| **DataReadinessHub.tsx** | Data Managment UI | **High** (Data + Watchlist) | **Medium** | **High** | **Low** | 🟠 **At Risk** |
| **ReplayEngine.ts** | Temporal Logic | **Low** (Pure Class) | **High** | Medium | **High** | 🟢 **Healthy** |
| **GlobalMenuManager.tsx** | UI Orchestration | **High** (Coupled to everything) | **Low** | Medium | **Low** | 🟠 **Refactor Needed** |

## 4. Structural Design Scores

*   **Modularity: C-**
    *   Services are modular, but UI components are tightly coupled to the Global App State. Separation of Concerns is violated in `TradingViewChart`.
*   **Maintainability: B-**
    *   Code style is clean and typed. Identifiers are clear. However, "God Components" are emerging (`TradingViewChart`), which will slow down future feature development.
*   **Scalability: B+ (Data) / C (Compute)**
    *   **Data**: Excellent usage of IndexedDB and Observable patterns. Efficient memory usage.
    *   **Compute**: Main-thread heavy. Replay logic running inside React Render Cycle is a bottleneck for >100x replay speeds.

## 5. Recommendations

### Immediate Priority (Refactoring)
1.  **Dumb Down the Chart:** Remove `ReplayEngine` from `TradingViewChart`. Pass `visibleData` as a prop. Let `ReplayContext` (or a bridge hook) be responsible for the "Math".
2.  **Centralize Instantiation:** `ReplayEngine` should be a persistent service instance (Singleton or Provider-held), not instantiated ad-hoc inside render loops or callbacks.

### Strategic Goals
1.  **Service Worker Adoption:** Move `ReplayEngine` and `SyncManager` to a Web Worker. The current event-driven design of `SyncManager` supports this well.
2.  **Component Decoupling:** Introduce "Container" wrappers (e.g., `ConnectedChart`) that pluck data from Context and pass it to "Pure" components (`TradingViewChart`).

---
*Documented by Antigravity*
