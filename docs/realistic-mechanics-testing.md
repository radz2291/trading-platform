# Realistic Market Mechanics Testing Framework

**Version**: 1.0 (2026-01-26)
**Purpose**: Standard for testing time-series based trading logic. Replaces "God Mode" testing with "Director Mode".
**Core Problem Solved**: Prevents tests from passing on artificial synchrony (e.g., T=1000) while failing in reality (e.g., T=1000.45).

---

## 1. The "Director" Pattern (Deterministic Input)
We avoid randomness in tests. We script the market history to force specific edge cases.
*   **Concept**: You are the movie director. You decide that at Frame 100, the price is exactly X. You decide the user clicks at Frame 100.5.
*   **Benefit**: Deterministic reproduction of race conditions and gap logic.

## 2. Mandatory Test Cycles

### Cycle A: Off-Grid Execution (The "Pending Market Order" Check)
**Why**: Users click buttons at random times, not aligned to candle closes.
**Rule**: Every order execution test MUST occur at a fractional or interpolated timestamp.
-   **Bad Test**: `loadData(T=1000); tick(1000); buy();`
-   **Good Test**: `loadData(T=1000, T=1060); tick(1030); buy();`
-   **Success Criteria**: Market Orders fill instantly using "Last Known" or "Interpolated" price. They must **NEVER** become Pending unless the market is truly closed.

### Cycle B: The Gap Trap (Slippage Verification)
**Why**: Replay often skips hours/days. Logic must handle massive price jumps.
**Rule**: Verify Stop Loss and Market Order execution across large time gaps.
-   **Scenario**:
    1.  Price=1.10. SL=1.09.
    2.  Next Tick=1.00 (Gap Down).
    3.  **Assertion**: Fill Price MUST be 1.00 (Open of next bar). It CANNOT be 1.09 (Magic Guaranteed Stop).

### Cycle C: Future Data Seal (The Time Machine)
**Why**: Pre-loading data for performance must not leak into the UI/Engine.
**Rule**: Querying `getPrice(T)` must strictly imply `Time <= T`.
-   **Scenario**: `loadData(All History)`; `tick(Year 2020)`; `getPrice(Year 2021)`.
-   **Assertion**: Returns `null` or `undefined`.

### Cycle D: Multi-Asset Synchronization
**Why**: Background symbols in a watchlist must process ticks even when not rendered on chart.
**Rule**: Tick Loop must iterate the entire `Watchlist`, not just `ActiveSymbol`.
-   **Scenario**: Watch EURUSD. Place Limit on AUDUSD. Tick EURUSD.
-   **Assertion**: AUDUSD Limit fills.

---

## 3. Implementation Reference
Use `tests/e2e/realistic_market_mechanics.spec.ts` as the golden template.

### Key Setup Pattern
```typescript
await page.evaluate(async () => {
    const core = (window as any).TradingEngineCore;
    // 1. Script the precise candles needed for the scenario
    // 2. Set the Director's timestamp
    core.tick(SCENARIO_TIME); 
});
```

### Key Verification Pattern
```typescript
// Do not trust "Pending Orders (0)" text blindly.
// Verify the POSITIVE existence of the result.
await expect(page.getByTestId('position-row-0')).toBeVisible(); 
```
