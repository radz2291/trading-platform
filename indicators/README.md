# Indicator Plugins Directory

This directory contains the user-defined indicator scripts.
The application automatically scans this folder for `.ts` files and loads them as plugins.

## How to add an indicator
1. Create a new `.ts` file (e.g., `MyCustomIndicator.ts`).
2. Implement the `IndicatorPlugin` interface from `types/Indicator`.
3. Export the object as `default`.

## Example
```typescript
import { IndicatorPlugin } from '../types/Indicator';

const MyIndicator: IndicatorPlugin = {
  metadata: {
    id: 'my-custom-ma',
    name: 'My Custom MA',
    description: 'A test indicator',
    group: 'Trend',
    version: '1.0.0'
  },
  inputSchema: [
    { id: 'period', label: 'Period', type: 'number', defaultValue: 14 }
  ],
  scope: 'symbol',
  calculate: (ctx) => {
    // Logic here
    return [];
  }
};

export default MyIndicator;
```
