# Chart Library Integration Example (lightweight-charts)

This example demonstrates integrating `lightweight-charts` using the Third-Party Integration framework.

## Constraint Discovery

### Data Format Requirements
- **Time Format**: Unix timestamps (seconds)
- **Time Alignment**: Must align to candle intervals (e.g., 60s for 1m, 3600s for 1h)
- **Coordinate Order**: `{time, open, high, low, close, volume}`

### Lifecycle Constraints
- Chart must be initialized before adding series
- Series must exist before adding markers or price lines
- Cleanup requires calling `chart.remove()` to prevent memory leaks

### Update Patterns
- `setData()` for full refresh
- `update()` for incremental updates
- `setMarkers()` replaces all markers (not incremental)

## Helper Utilities

### Time Alignment
```typescript
import { TF_SECONDS } from '../services/ReplayEngine';
import { Timeframe } from '../types';

/**
 * Aligns timestamp to timeframe interval
 * Required by lightweight-charts for marker placement
 */
export function alignToTimeframe(time: number, timeframe: Timeframe): number {
  const interval = TF_SECONDS[timeframe];
  return Math.floor(time / interval) * interval;
}
```

### Marker Creation
```typescript
import { ISeriesMarker } from 'lightweight-charts';

/**
 * Creates a marker with proper time alignment
 */
export function createChartMarker(
  time: number,
  timeframe: Timeframe,
  type: 'buy' | 'sell',
  price: number
): ISeriesMarker {
  return {
    time: alignToTimeframe(time, timeframe) as any,
    position: type === 'buy' ? 'belowBar' : 'aboveBar',
    color: type === 'buy' ? '#4ADE80' : '#F87171',
    shape: type === 'buy' ? 'arrowUp' : 'arrowDown',
    text: `${type.toUpperCase()} @ ${price}`,
  };
}
```

## Integration Tests

### Test Time Alignment
```typescript
test('markers align to timeframe intervals', () => {
  const time = 1234567890; // Random timestamp
  const aligned = alignToTimeframe(time, '1m');
  
  expect(aligned % 60).toBe(0); // Must be divisible by 60 seconds
  expect(aligned).toBeLessThanOrEqual(time); // Floored
});
```

### Test via Library API
```typescript
test('chart accepts aligned markers', () => {
  const chart = createChart(container);
  const series = chart.addCandlestickSeries();
  
  const marker = createChartMarker(Date.now() / 1000, '1h', 'buy', 1.234);
  series.setMarkers([marker]);
  
  // Query via library API
  const markers = series.markers();
  expect(markers).toHaveLength(1);
  expect(markers[0].time % 3600).toBe(0); // Aligned to 1h
});
```

## Common Gotchas

1. **Time must be in seconds**, not milliseconds
2. **Markers disappear** if time doesn't align to data points
3. **Price lines require manual removal** when closing positions
4. **Chart requires explicit cleanup** via `chart.remove()`

## Real-World Usage in Project

See `components/TradingViewChart.tsx` for full implementation:
- Lines 427-480: Execution markers with time alignment
- Lines 356-425: Price lines for positions
- Lines 89-103: Chart initialization and cleanup

## Research Notes

- **Context7 Query Used**: `/tradingview/lightweight-charts` topic "markers and time alignment"
- **Key Documentation**: https://tradingview.github.io/lightweight-charts/docs/api
- **Stack Overflow Issue**: Markers not showing (fixed by time alignment)
