# Indicator Plugins Directory

This directory contains the user-defined indicator scripts for the Trading Platform.
The application automatically scans this folder for `.ts` files and loads them as plugins at runtime.

## 🚀 Quick Start: Creating an Indicator

To create a new indicator, add a `.ts` file (e.g., `MyIndicator.ts`) that exports an object implementing the `IndicatorPlugin` interface.

### Minimal Example

```typescript
import { IndicatorPlugin, LineStyle } from '../types/Indicator';

const MyIndicator: IndicatorPlugin = {
  metadata: {
    id: 'my-custom-ma',
    name: 'My Custom MA',
    description: 'A simple Moving Average with styling',
    group: 'Trend',
    version: '1.0.0',
    defaultPane: 'overlay' // 'overlay' (price chart) or 'separate' (bottom pane)
  },
  inputSchema: [
    { id: 'period', label: 'Length', type: 'number', defaultValue: 14, min: 1 },
    { id: 'source', label: 'Source', type: 'source', defaultValue: 'close' },
    { 
        id: 'lineStyle', 
        label: 'Line Style', 
        type: 'style', 
        defaultValue: { color: '#2962FF', lineWidth: 2, lineStyle: LineStyle.Solid } 
    }
  ],
  scope: 'symbol',
  calculate: (ctx) => {
    const period = ctx.inputs['period'];
    const style = ctx.inputs['lineStyle'];
    
    // ... calculation logic ...
    const seriesData = /* ... */;

    return [
      { 
        type: 'line', 
        title: 'My MA', 
        style: style, // Pass the style object directly
        series: seriesData 
      }
    ];
  }
};

export default MyIndicator;
```

---

## 🎨 Styling System (Version 0.6+)

The platform uses a unified **Industrial Styling System**. You should use the specific input types below to ensure your indicator controls match the system UI.

### 1. Line Styling (`type: 'style'`)
Use this for **Lines**, **Bands**, and **Overlays**. It provides controls for:
- **Color** (with opacity)
- **Line Width** (1px - 4px)
- **Line Style** (Solid, Dashed, Dotted)

**Input Definition:**
```typescript
{ 
    id: 'myStyle', 
    label: 'Main Line', 
    type: 'style', 
    defaultValue: { 
        color: '#FF0000', 
        lineWidth: 1, 
        lineStyle: LineStyle.Solid 
    } 
}
```

**Usage in Calculate:**
```typescript
const style = ctx.inputs['myStyle'];
return [{ type: 'line', title: 'Main', style: style, series: ... }];
```

### 2. Solid Colors (`type: 'color'`)
Use this for **Histograms**, **Backgrounds**, or **Fills** where line width/style is irrelevant. 
**Note:** This now uses the same high-quality color picker as the Style input, but in "Color-Only" mode.

**Input Definition:**
```typescript
{ 
    id: 'upColor', 
    label: 'Up Color', 
    type: 'color', 
    defaultValue: '#26A69A' 
}
```

**Usage in Calculate:**
```typescript
const color = ctx.inputs['upColor'];
// Use this color in your series data generation logic
```

---

## 🛠️ Input Types Reference

| Type | Description | Return Value |
|------|-------------|--------------|
| `number` | Numeric input with optional min/max/step. | `number` |
| `source` | Timeframe source selector (close, open, high, low, hl2, etc.). | `string` |
| `style` | **Recommended**. Object containing color, width, and style. | `IndicatorStyle` |
| `color` | **Recommended**. Hex string or RGBA. | `string` |
| `boolean` | Checkbox toggle. | `boolean` |
| `select` | Dropdown menu. | `string` |

## 📦 Output Types

Your `calculate` function should return an array of:

- **`line`**: Standard line series. Requires `style` property.
- **`histogram`**: Histogram bars. Can specifying color per-bar in the series data.
- **`area`**: Filled area chart (Coming Soon).

## ⚠️ Best Practices

1.  **Use `style` inputs** for all line-based outputs to give users full control.
2.  **Use `separate` pane** for oscillators (0-100) and `overlay` for price-relative indicators.
3.  **Handle NaNs**: Ensure your series data filters out `NaN` values before returning, or the renderer may glitch.
4.  **Performance**: The `calculate` function runs in a Web Worker. Avoid heavy blocking operations. Use the provided `ctx.utils` for optimized math functions (sma, ema, etc.).
