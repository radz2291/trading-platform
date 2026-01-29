# Example: Diagnosing a Broken Replay Engine

### Initial State (The "Not Normal" Pattern)
A trading app has a `ReplayContext` that handles price updates and order triggers.

```typescript
// ReplayContext.tsx
const [currentTime, setCurrentTime] = useState(0);
const [pnl, setPnl] = useState(0);

useEffect(() => {
  const interval = setInterval(() => {
    setCurrentTime(t => t + 60);
  }, 1000);
  return () => clearInterval(interval);
}, []);

// ERROR: Calculating PnL in an Effect depends on rendering
useEffect(() => {
  const currentPrice = history.find(c => c.time === currentTime);
  if (currentPrice) {
    calculateAndTriggerOrders(currentPrice); // Async/Laggy
  }
}, [currentTime]);
```

### Diagnosis using the Skill
- **Data/Visual Drift:** YES. PnL only updates *after* the render cycle that sets `currentTime`. At high speeds (10x), the order triggers are always late.
- **State Complexity:** YES. Multiple effects are fighting for synchronization.
- **Decision:** Extract to `TradingEngineCore`.

### The Result (Headless Extraction)
The logic is moved to a pure TypeScript class. The React Context becomes a thin "Mirror" that only displays the state.

**Why it's the "Only Logical Choice":**
1.  **Synchronous Integrity**: `tick()` calculates Time -> Price -> PnL -> Triggers in one atomic operation.
2.  **No Lag**: The UI simply subscribes to the engine. There is zero "drift."
3.  **Scalable**: Adding a second symbol just means adding data to the engine, not adding more `useEffect` hooks.
