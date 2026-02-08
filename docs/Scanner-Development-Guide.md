# 📡 Scanner Development Guide (v2.5)

This guide provides the technical blueprint for creating high-performance, visually expressive scanners within the Industrial Trading Platform. It is designed specifically for AI-driven development.

---

## 🏗️ Architecture Overview

The scanner system operates on a **Decoupled Plugin Architecture**:
1.  **Scanner Engine**: Orchestrates the lifecycle, timeframe management, and task scheduling.
2.  **Universal Scanner Plugin**: Stateless logic definitions provided by the developer.
3.  **Modular UI**: A dynamic rendering system that builds interfaces based on a plugin's `displayConfig`.

---

## � The Heartbeat (Scanner Lifecycle)

Understanding the lifecycle is critical for writing efficient scanners:
-   **Execution Interval**: In **Live Mode**, the engine triggers the `run()` function every **5 seconds** (Heartbeat).
-   **Replay Synchronization**: In **Replay Mode**, the engine pulses as fast as the gate allows, staying 1:1 with the engine clock.
-   **Processing Gate**: The engine uses a non-blocking gate. If a `run()` call takes longer than the tick interval (common at 100x speed), the engine will skip intermediate pulses to keep the UI fluid.
-   **Pending Queue**: To ensure accuracy, the engine "waitlists" the latest pulse arrived during a busy cycle. A final scan is **guaranteed** when the replay is paused or stopped.
-   **Stateless Execution**: Each `run()` call should be treated as a fresh pass. Do not rely on local variables inside the scanner file to persist state between ticks.
-   **Configuration Persistence**: The `ScannerAPI` provides the latest user-defined settings for that specific instance on every tick.

---

## 🧰 Scanner API Reference

The `api` object provided to `run()` is your bridge to the platform data.

| Method / Prop | Signature | Description |
| :--- | :--- | :--- |
| `instanceId` | `string` | The unique ID of this scanner instance. |
| `settings` | `Record<string, any>` | Access to user-defined settings from the `configSchema`. |
| `getWatchlist()` | `() => string[]` | Returns all active symbols in the user's watchlist. |
| `getCandles()` | `(symbol, tf, count) => Candle[]` | Fetches OHLCV data. Optimized for local cache access. |
| `emit()` | `(result \| result[]) => void` | Pushes results to the UI. Can emit multiple symbols/timeframes at once. |
| `utils` | `Object` | Access to built-in indicators like `sma`, `ema`, `rsi`. |
| `currentTime` | `number` | The current simulation/system timestamp. |

---

## 🧵 Performance & Shared Runtime

Since all scanners run on a single background engine:
1.  **Avoid Heavy Blocking**: Loops through long watchlists should be efficient. Use `await` for data fetching to allow the event loop to breathe.
2.  **Batch Emits**: If your scanner processes 50 symbols, it is better to collect all results and call `api.emit([results...])` once at the end.
3.  **Throttling**: The engine automatically handles timing, but avoid requesting massive candle histories (e.g., >10,000 bars) inside the 5s loop.

---

## 🌍 Multi-Timeframe (MTF) Strategies

The platform supports scanners that monitor multiple timeframes simultaneously.
-   **Shared Watchlist**: One scanner instance can emit results for `1m`, `5m`, and `1h` in a single pass.
-   **UI Handling**: The UI will automatically group these results under the same symbol row, showing the "TF" badge for the most recent update.
-   **Recommendation**: Use a nested loop (Watchlist -> Timeframes) inside `run()` for complex MTF scanners.

---

## �🛠️ Plugin Structure

Every scanner must implement the `UniversalScannerPlugin` interface.

```typescript
export interface UniversalScannerPlugin {
    metadata: ScannerMetadata;
    run: (api: ScannerAPI) => Promise<void>;
}
```

### 1. Metadata & Configuration
The `metadata` block defines the identity, settings, and visual expression of the scanner.

| Field | Type | Description |
| :--- | :--- | :--- |
| `id` | `string` | Unique identifier (kebab-case). |
| `name` | `string` | Human-readable name shown in the UI. |
| `configSchema` | `ConfigField[]` | Defines user-adjustable settings (numbers, booleans). |
| `displayConfig` | `Object` | **Critical:** Defines how the scanner "looks". |

### 2. Display Configuration (`displayConfig`)
This is where you unlock visual flexibility.

#### A. Main Row Modes (`mainRowMode`)
Determines how the symbol appears in the primary market grid.
- `standard_grid`: (Default) 4-column layout (Symbol, Value, Detail, Timeframe).
- `signal_only`: Compact view showing only Symbol and a Signal badge (Bullish/Bearish).
- `numeric_focus`: Large-text display focusing on the raw numeric value.

#### B. Expanded Modes (`expandedMode`)
Determines what happens when a user clicks a row.
- `history`: A chronological log of recent scan results.
- `checklist`: A "Confluence Audit" view. Shows pass/fail status for specific logic conditions.

#### C. Custom Labels (`columnLabels`)
Rename the default "Value" and "Context" columns to fit your specific scanner (e.g., "RSI" and "Momentum").

## 🛠️ Adding New Display Modes

The scanner system is built for visual evolution. You can create entirely new rendering modes for both the main grid and the expanded view by following these two steps.

### Step 1: Register the Mode Type
Add your new mode name to the unions in `types/Scanner.ts`. This ensures type safety and allows the scanner plugin to "see" the new option in its metadata.

```typescript
// types/Scanner.ts
export type MainRowMode = 'standard_grid' | 'signal_only' | 'numeric_focus' | 'my_new_mode' | string;
export type ExpandedMode = 'history' | 'checklist' | 'gauge' | 'summary' | 'my_new_expanded_mode' | string;
```

### Step 2: Implement the Rendering Logic
Update the `ScannerInstanceRow.tsx` component to handle the new mode.

#### For Main Row Modes:
Add a new `case` to the `switch(mode)` block inside `renderMainRow()`.

```tsx
// components/Scanner/ScannerInstanceRow.tsx
const renderMainRow = () => {
    const mode = meta?.displayConfig?.mainRowMode || 'standard_grid';
    switch (mode) {
        case 'my_new_mode':
            return (
                <div className="flex-1 px-4 flex items-center bg-blue-500/5">
                    <span className="text-[12px] font-bold">🚀 {symbol}</span>
                    {/* Your custom layout here */}
                </div>
            );
        // ... existing cases
    }
}
```

#### For Expanded Modes:
Add a new conditional block inside `renderExpandedContent()`.

```tsx
// components/Scanner/ScannerInstanceRow.tsx
const renderExpandedContent = () => {
    const mode = meta?.displayConfig?.expandedMode || 'history';

    if (mode === 'my_new_expanded_mode') {
        return (
            <div className="p-4 bg-black/20 italic text-white/40">
                Custom expanded visualization for {symbol} goes here...
            </div>
        );
    }
    // ... existing logic
}
```

---

## 📊 Data Expression (`ScannerResult`)

Scanners emit results via `api.emit()`.

```typescript
{
    symbol: string;
    timeframe: string;
    value: number;       // Primary numeric metric
    signal: 'BULLISH' | 'BEARISH' | 'NEUTRAL';
    detail: string;      // Human-readable status string
    ext?: {              // Arbitrary "Freedom Slot"
        conditions?: Record<string, boolean>; // Used for 'checklist' mode
        [key: string]: any;
    }
}
```

---

## 🧪 Implementation Walkthrough: RSI Momentum Scanner

### Step 1: Define the Brain
```typescript
const RsiScanner: UniversalScannerPlugin = {
    metadata: {
        id: 'rsi-scanner',
        name: 'RSI Momentum',
        configSchema: [
            { id: 'period', type: 'number', label: 'RSI Period', default: 14 }
        ],
        displayConfig: {
            mainRowMode: 'standard_grid',
            expandedMode: 'checklist', // Use checklist for logic audit
            columnLabels: {
                value: 'RSI',
                detail: 'Momentum'
            }
        }
    },
    run: async (api) => {
        const watchlist = api.getWatchlist();
        const period = api.settings.period || 14;

        for (const symbolId of watchlist) {
            const candles = api.getCandles(symbolId, '1m', period + 1);
            if (candles.length < period) continue;

            const prices = candles.map(c => c.close);
            const rsiValues = api.utils.rsi(prices, period);
            const rsi = rsiValues[rsiValues.length - 1];

            api.emit({
                instanceId: api.instanceId,
                symbol: symbolId,
                timeframe: '1m',
                value: rsi,
                signal: rsi > 70 ? 'BEARISH' : rsi < 30 ? 'BULLISH' : 'NEUTRAL',
                detail: rsi > 70 ? 'Overbought' : rsi < 30 ? 'Oversold' : 'Stable',
                timestamp: api.currentTime,
                ext: {
                    conditions: {
                        "Period Sync": true,
                        "Threshold Breach": rsi > 70 || rsi < 30,
                        "Trend Confirmed": true
                    }
                }
            });
        }
    }
};
```

---

## 🚀 Best Practices for AI Developers

1.  **Use `ext.conditions` Proactively**: Whenever you create a complex multi-rule scanner, set `expandedMode: 'checklist'` and populate `ext.conditions`. This provides an immediate "audit trail" for the user.
2.  **Modular Calculations**: Use `api.utils` for common indicators. If a calculation is missing, implement it as a stateless pure function within the scanner file.
3.  **Human-Readable Details**: The `detail` field is your primary way to talk to the user in the main row. Keep it concise (e.g., "Vol Spike +200%", "Engulfing Bar").
4.  **Signal Colors**: The UI automatically colors text based on the `signal` field (`BULLISH` = Green, `BEARISH` = Red). Align your `value` and `detail` logic to these colors for visual coherence.

---

## 🛠️ Registering & Discovery

The platform uses **Automatic Discovery** for scanners. There is no need to manually import your scanner into a central list.

1.  **Location**: Place your scanner file in the `scanners/` directory (e.g., `scanners/MyNewScanner.ts`).
2.  **Export**: Ensure you use a **Default Export** for your plugin object.
3.  **Discovery**: The `ScannerRegistry` uses `import.meta.glob` to find and load all files at runtime.

### 🛡️ Schema Validation
To maintain platform stability, the registry performs a **Production-Grade Audit** on every discovered plugin. A plugin will only be registered if it contains:
-   A valid `metadata` block with `id` and `name`.
-   A `run()` function that returns a `Promise`.

If your scanner is missing from the UI, check the developer console for `[ScannerRegistry] Skipping malformed plugin` warnings.

---

## 🧪 Testing & Verification

For high-performance scanners, automated testing is essential to ensure reliability under high-speed replay (10x - 100x).

### 1. Engine Reliability Testing
Reference `services/scanner/ScannerEngine.test.ts` for patterns on testing the internal gating and queueing logic.
- **Fake Timers**: Use `vi.useFakeTimers()` to simulate rapid engine pulses.
- **Async Gating**: Verify that overlapping `runScanCycle` calls are correctly queued and that only the *latest* state is processed at the end of a busy cycle.

### 2. Plugin Logic Testing
You can test your scanner's `run()` function in isolation by mocking the `api` object:
```typescript
it('should emit bullish signal when RSI < 30', async () => {
    const mockEmit = vi.fn();
    const api = {
        getWatchlist: () => ['BTC'],
        getCandles: () => [/* mocked candles */],
        utils: { rsi: () => [25] },
        emit: mockEmit
    };
    await MyScanner.run(api as any);
    expect(mockEmit).toHaveBeenCalledWith(expect.objectContaining({ signal: 'BULLISH' }));
});
```
