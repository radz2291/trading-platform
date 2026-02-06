# Product Requirements Document (PRD): Plugin-based Indicator System

## 1. Executive Summary
The goal is to implement a robust, scalable, and developer-friendly **Indicator System** for the Trading Platform. This system must support "Plugin-based" architecture where developers can add new indicators simply by adding files to a folder, without modifying core engine code. It must handle high complexity (1000+ indicators available, 30+ active on chart) and complex calculations (multi-symbol scanning, ICT concepts).

## 2. Core Constraints & Principles
1.  **"Paste-in-Folder" Convenience**: The primary developer experience (DX) requirement is that adding a new indicator should be as simple as adding a `.ts` file to `src/indicators/`. No manual registration in arrays or registries.
2.  **Web-First Architecture**: The solution must work within a standard Vite/React web application environment (no Node.js filesystem access at runtime).
3.  **High Performance**: must support 30+ active complex indicators without freezing the UI.
4.  **Complex Logic Support**: Must go beyond simple Series (Array) mapping. Needs to support:
    *   Multi-symbol access (e.g., "Scan Watchlist for Trend").
    *   Complex Visual Primitives (Zones, Boxes, Text, Arbitrary Shapes).
    *   Non-linear time mapping (though primarily time-series focused).

## 3. Functional Requirements

### 3.1 Indicator Discovery
*   **REQ-01**: The system shall automatically discover all valid indicator scripts located in `src/indicators/*.ts`.
*   **REQ-02**: The system shall read metadata (Name, Group, Inputs) from these scripts without executing their main calculation logic (Lazy Loading).

### 3.2 Indicator Capabilities
*   **REQ-03**: Indicators shall have access to the full `MarketEngine` history for the current symbol.
*   **REQ-04**: Indicators marked as `global` scope shall have access to the `Watchlist` and data for *other* symbols.
*   **REQ-05**: Indicators shall accept user-defined parameters (Period, Source, Colors, Thresholds).

### 3.3 Visual Output (Polymorphism)
*   **REQ-06**: Indicators must be able to return multiple types of visual data:
    *   `LineSeries`: Standard arrays of values (SMA, RSI).
    *   `Area/Histogram`: Standard filled series (MACD).
    *   `Primitives`: Arbitrary shapes (Boxes for Order Blocks, Lines for SNR, Text labels).
*   **REQ-07**: The Charting Engine must translate these primitives into `lightweight-charts` overlays (Canvas) or native primitives where possible.

### 3.4 Performance
*   **REQ-08**: Complex indicators must not block the Main Thread (UI). Implementation should utilize Web Workers or effective time-slicing.
*   **REQ-09**: The system must support "Selective Throttling" (e.g., scan trend every 5 seconds, not every tick).

## 4. User Experience (UX)
*   **UX-01**: User opens "Indicators" menu.
*   **UX-02**: User sees a categorized list (Trend, Oscillators, System).
*   **UX-03**: User searches for "ICT Order Block".
*   **UX-04**: User adds it to chart.
*   **UX-05**: User configures input parameters via a generated settings modal.
