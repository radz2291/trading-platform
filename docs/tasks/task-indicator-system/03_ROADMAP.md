# Roadmap: Indicator System Implementation

Following the "Walking Skeleton" strategy to ensure iterative stability.

## Version 0.1: The Passive Skeleton (Structure & UI)
**Goal**: The "Shape" of the system exists. Developer usage patterns are defined.
*   [ ] **Type Definitions**: Create `src/types/Indicator.ts` defining the Plugin Interface.
*   [ ] **Directory Structure**: Create `src/indicators/` and `src/services/indicators/`.
*   [ ] **Mock Registry**: Create a dummy registry that returns hardcoded metadata to test the UI menus.
*   [ ] **UI Integration**: Add "Indicators" button in Chart Controls that opens a list (populated by the Mock Registry).

### Verification & Acceptance (v0.1)
*   [ ] **The "Menu Check"**: You can click "Indicators" and see a list of items (even if hardcoded).
*   [ ] **The "Console Check"**: Clicking an item logs `Select Indicator: [ID]` to the console.

## Version 0.2: The Nervous System (Discovery & Wiring)
**Goal**: The system can "find" plugins and "talk" to them, even if math is fake.
*   [ ] **Vite Discovery**: Implement `import.meta.glob` in the real Registry to scan `src/indicators/`.
*   [ ] **Plugin Loader**: Implement dynamic import logic when an item is selected.
*   [ ] **Worker Infrastructure**: Set up `IndicatorEngine.worker.ts` and the messaging bridge (Main Thread <-> Worker).
*   [ ] **Context Injection**: Create the `CalculationContext` object (with mock data) to pass to plugins.

### Verification & Acceptance (v0.2)
*   [ ] **The "Paste Check"**: You create a new file `src/indicators/test.ts`... and it **automatically appears** in the menu without restarting.
*   [ ] **The "Log Check"**: When you click it, the *Worker* logs "Calculating test.ts..." (This proves the wiring is alive).

## Version 0.3: The Real Muscle (Execution & Rendering)
**Goal**: Real math running on real data, drawn on the chart.
*   [ ] **Canvas Overlay**: Implement the transparent canvas layer for drawing Polymorphic Primitives (Boxes, Text).
*   [ ] **Tick Loop**: Connect `MarketEngine` updates to the Worker.
*   [ ] **Real Calculation**: Implement the logic to execute `plugin.calculate()`.
*   [ ] **Reference Implementation**: Create 2 demo indicators:
    *   `SimpleStrategy.ts`: Standard SMA.
    *   `ComplexStrategy.ts`: Multi-symbol Trend Scanner (demonstrating the "Global" context).

### Verification & Acceptance (v0.3)
*   [x] **The "Visual Check"**: You turn on "SMA" -> A blue line appears on the candles.
*   [x] **The "Complex Check"**: You turn on "Trend Scanner" -> It scans 20 symbols and prints the result (or draws a summary box) without freezing the UI.

## Version 0.4: Skin (Multi-Pane & Config) - COMPLETED
**Goal**: User-friendly configuration and correct visual layout (panes).
*   [x] **Multi-Pane Support**: Handle oscillators (RSI, MACD) in separate panes.
*   [x] **Indicator Config UI**: Inline/Sidebar UI to change inputs (Period, Source, Colors).
*   [x] **State Persistence**: Save/Load indicators via LocalStorage (fixed race condition).
*   [x] **Cleanup**: Auto-remove empty panes when indicators are deleted.

## Version 0.5: Optimization & Content (In Progress)
**Goal**: Performance for heavy usage and expanding the library.
*   [x] **Replay Awareness**: Fix "Future Leak" (indicators now respect `getVisibleData`).
*   [ ] **Optimization**: Incremental updates (calculate only the new bar).
*   [ ] **New Indicators**: MACD, Bollinger Bands, Volume.
