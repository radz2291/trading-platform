# 📈 Indicator Development Guide (v1.0)

This guide provides the technical blueprint for creating custom indicators within the Trading Platform. It covers both the visual elements (Charts) and the underlying logic (Scanners).

---

## 🏗️ Architecture Overview

The indicator system is built on a **Dual-Layer Architecture** that separates **Calculation Logic** from **Visual Representation**. This ensures that the same math can be used efficiently by both the UI (Charts) and the headless Scanner Engine.

### 1. The Math Layer (`indicators/lib`)
*   **Purpose**: Pure, stateless mathematical calculations.
*   **Input**: Raw arrays of numbers (e.g., Close prices).
*   **Output**: Arrays of calculated values.
*   **Dependencies**: Zero. No UI code, no React, no Context.

### 2. The UI Layer (`indicators/`)
*   **Purpose**: Visual configuration and user interaction.
*   **Role**: Defines the "Plugin" that bridges the math to the Chart.
*   **Capabilities**: Defines user inputs (period, source, color), line styles, and pane placement.

---

## 🚀 Step 1: The Math Layer

All core logic should reside in `indicators/lib/`. This allows your indicator to be used by the Scanner Engine without spinning up a chart.

### Example: Simple Momentum
Create a new file: `indicators/lib/momentum.ts`

```typescript
/**
 * Calculates Momentum (Price - Price n periods ago)
 * @param values Array of numbers (usually close prices)
 * @param period Lookback period
 */
export function calculateMomentum(values: number[], period: number): number[] {
    const output = new Array(values.length).fill(NaN);

    if (values.length < period) return output;

    for (let i = period; i < values.length; i++) {
        output[i] = values[i] - values[i - period];
    }

    return output;
}
```

**Best Practices:**
*   Always handle `NaN` or insufficient data gracefully.
*   Keep functions pure (same input = same output).
*   Export the function for reuse.

---

## 🎨 Step 2: The UI Layer (Plugin)

To make your indicator visible on the chart, you need to create a **Plugin Definition** in the `indicators/` root directory.

### Example: Momentum Plugin
Create a new file: `indicators/Momentum.ts`

```typescript
import { IndicatorPlugin, LineStyle } from '../types/Indicator';
import { calculateMomentum } from './lib/momentum'; // Import your math

const Momentum: IndicatorPlugin = {
    metadata: {
        id: 'user-momentum',       // Unique ID (kebab-case)
        name: 'Momentum',          // Display Name
        description: 'Price Change over N periods',
        group: 'Trend',            // Group for the menu
        version: '1.0.0',
        defaultPane: 'separate'    // 'overlay' (on price) or 'separate' (below)
    },
    inputSchema: [
        { 
            id: 'period', 
            label: 'Length', 
            type: 'number', 
            defaultValue: 10, 
            min: 1 
        },
        { 
            id: 'source', 
            label: 'Source', 
            type: 'source', 
            defaultValue: 'close' 
        },
        {
            id: 'lineStyle',
            label: 'Style',
            type: 'style',
            defaultValue: { color: '#2962FF', lineWidth: 2, lineStyle: LineStyle.Solid }
        }
    ],
    scope: 'symbol', // Usually 'symbol'
    calculate: (ctx) => {
        // 1. Extract Inputs
        const period = ctx.inputs['period'] || 10;
        const sourceKey = ctx.inputs['source'] || 'close';
        const style = ctx.inputs['lineStyle'];

        // 2. Prepare Data
        const data = ctx.mainSeries;
        const sourceValues = data.map(d => d[sourceKey]);

        // 3. Run Calculation
        const momValues = calculateMomentum(sourceValues, period);

        // 4. Format for Chart
        // Map the raw values to { time, value } objects
        const series = data.map((d, i) => ({
            time: d.time,
            value: momValues[i]
        })).filter(item => !isNaN(item.value));

        // 5. Return Visual Config
        return [
            {
                type: 'line',
                title: `Mom (${period})`,
                style: style,
                series: series
            }
        ];
    }
};

export default Momentum;
```

---

## 🔌 Registration & Discovery

The platforms **Indicator Registry** automatically discovers new plugins.

1.  **Automatic Loading**: Any `.ts` file placed in `indicators/` (that is a module with a default export) is automatically loaded at startup.
2.  **Validation**: The registry checks for valid `metadata` and `calculate` functions. The `id` must be unique.

**Note**: You do strictly need to `export default` your plugin object.

---

## 📡 Using in Scanners

Since you implemented your logic in `indicators/lib/`, you can easily use it within a Scanner Plugin.

```typescript
import { UniversalScannerPlugin } from '../types/Scanner';
import { calculateMomentum } from '../indicators/lib/momentum'; // Direct import

const MomentumScanner: UniversalScannerPlugin = {
    metadata: { 
        id: 'mom-scan', 
        name: 'Momentum Scanner',
        // ...
    },
    run: async (api) => {
        const watchlist = api.getWatchlist();
        
        for (const symbol of watchlist) {
            const candles = api.getCandles(symbol, '1h', 50);
            const closes = candles.map(c => c.close);
            
            // Use your math function directly
            const mom = calculateMomentum(closes, 14);
            const currentMom = mom[mom.length - 1];

            if (currentMom > 0) {
                api.emit({
                    symbol,
                    timeframe: '1h',
                    value: currentMom,
                    signal: 'BULLISH',
                    detail: 'Positive Momentum'
                });
            }
        }
    }
}
```

---

## 📚 API Reference

### `IndicatorPlugin` Interface

| Field | Description |
| :--- | :--- |
| `metadata` | Identity info (id, name, version). |
| `inputSchema` | Array of inputs shown in the Settings dialog. |
| `calculate` | Function receiving `CalculationContext`, returns `IndicatorResult`. |

### `CalculationContext`

| Property | Type | Description |
| :--- | :--- | :--- |
| `mainSeries` | `Candle[]` | OHLCV data for the current symbol. |
| `inputs` | `Record<string, any>` | User values for your input schema. |
| `utils` | `Object` | Helper access to standard SMA, EMA, RSI (if needed). |

### `IndicatorResultItem` (Return type)

| Type | Description |
| :--- | :--- |
| `line` | Standard line graph. Requires `series: {time, value}[]`. |
| `histogram` | Bar chart. Requires `series: {time, value}[]`. |
| `text` | Places text on the chart. |

