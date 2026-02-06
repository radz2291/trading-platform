# Technical Blueprint: Indicator System Architecture

## 1. System Overview
The Indicator System is designed as a **Micro-Kernel Plugin Architecture**. The core application acts as a host that discovers, loads, and executes isolated indicator scripts.

### 1.1 The "Four Pillars" of Architecture
1.  **Vite Glob Discovery**: Uses `import.meta.glob` for zero-configuration plugin loading.
2.  **Polymorphic Output**: Indicators return visual primitives (Shapes, Zones), not just numbers.
3.  **Context Toolbelt**: Dependencies (Data, Watchlist) are injected via a Context object, preventing global state pollution.
4.  **Worker Thread Execution**: Heavy calculations run in a Web Worker to ensure 60fps UI.

## 2. Component Design

### 2.1 The Plugin Standard (`src/types/Indicator.ts`)

```typescript
export interface IndicatorPlugin {
  metadata: {
    id: string; // concise-id
    name: string; // Display Name
    description: string;
    group: 'Trend' | 'Oscillator' | 'Volume' | 'System';
    version: string;
  };
  
  inputSchema: InputSchema[]; // Definition for Auto-UI inputs
  
  scope: 'symbol' | 'global'; // 'global' allows multi-symbol access
  
  // The Main Function
  calculate: (context: CalculationContext) => IndicatorResult;
}

export interface CalculationContext {
  symbol: string;
  timeframe: Timeframe;
  mainSeries: Candle[];
  
  // The Toolbelt
  utils: {
    sma: (data: number[], period: number) => number[];
    ema: (data: number[], period: number) => number[];
    // ... extensive math lib
  };
  
  // Data Access (Request-based)
  getData: (symbol: string, timeframe: Timeframe) => Candle[];
}
```

### 2.2 The Registry (`IndicatorRegistry.ts`)
*   **Responsibility**: Scans `src/indicators/*.ts` on boot.
*   **Mechanism**:
    ```typescript
    const modules = import.meta.glob('../indicators/*.ts');
    // Lazy load the module only when user selects it
    ```
*   **Output**: Returns a list of `IndicatorMetadata` to the UI for the menu.

### 2.3 The Execution Engine (`IndicatorEngine.worker.ts`)
*   **Responsibility**: Runs the actual math.
*   **Process**:
    1.  Receives `CALCULATE` message from Main Thread.
    2.  Message contains: `IndicatorID`, `Inputs`, `UpdatedCandles`.
    3.  Worker executes `plugin.calculate(context)`.
    4.  Worker posts back `IndicatorResult` (JSON).

### 2.4 The Visual Layer (`IndicatorRenderer.tsx`)
*   **Responsibility**: Draws the result.
*   **Logic**:
    *   If result is `LineSeries[]` -> `chart.addLineSeries()`
    *   If result is `Primitive[]` -> Updates the `CanvasOverlay`.

## 3. Data Flow

1.  **User** selects "ICT Order Block" from Menu.
2.  **App** sends `LOAD_INDICATOR` to Registry.
3.  **Registry** dynamic imports the script.
4.  **App** spawns/notifies **Worker**.
5.  **MarketEngine** emits `NEW_TICK`.
6.  **App** forwards tick to **Worker**.
7.  **Worker** runs script -> returns `[ { type: 'box', y1: 1.05, y2: 1.06, x1: timeA, x2: timeB } ]`.
8.  **CanvasOverlay** draws the box on the chart.

## 4. Scalability Strategy
*   **Memory**: Worker terminates indicators that are "hidden" for > 5 minutes.
*   **CPU**: "Global" indicators (multi-symbol) are throttled to run max once per 2 seconds, or only on `CANDLE_CLOSE`, not `EVERY_TICK`.
