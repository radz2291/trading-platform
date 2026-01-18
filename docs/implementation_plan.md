# Mission Timeline & Iteration Plan: ARA Trading Platform

This plan outlines the roadmap for transitioning the **ARA Trading Platform** from its current UI-setup state to a fully functional backtesting and live trading system.

## 1. Project Mission
Digitize and systemize discretionary trading techniques through high-fidelity historical replay and seamless live execution.

---

## 2. Proposed Timeline Breakdown

| Phase | Focus Area | Estimated Duration |
| :--- | :--- | :--- |
| **Phase 1** | **Backtesting Engine Foundation** | 1.5 Weeks |
| **Phase 2** | **Paper Trading & Order Execution Logic** | 2 Weeks |
| **Phase 3** | **Performance Analytics & Journaling** | 1 Week |
| **Phase 4** | **MetaAPI Integration & Live Bridge** | 1.5 Weeks |
| **Phase 5** | **Polish, Mobile Optimization & Deployment** | 1 Week |

---

## 3. Step-by-Step Iteration Plan

### Phase 1: Backtesting Engine Foundation
*Goal: Move from static mock data to a dynamic, event-driven candle engine.*
1. [ ] **Implement Multi-Timeframe Data Fetcher**: Create a service to fetch/sync M1, M5, H1 candles.
2. [ ] **State-Driven Replay Engine**: Build `useReplayEngine` to manage "Playback Speed", "Current Candle Index", and "Historical State".
3. [ ] **Chart-Engine Sync**: Bridge `TradingViewChart` with the engine so it draws candles one-by-one during replay.

### Phase 2: Execution & Interaction Logic
*Goal: Allow the user to "trade" on the historical data.*
1. [ ] **Virtual Portfolio Manager**: Implement state management for a "Paper" account (Balance, Equity, Margin).
2. [ ] **Order Executive (Mock)**: Allow Buy/Sell actions in Replay mode that update the Virtual Portfolio.
3. [ ] **Visual Trade Feedback**: Render Open Positions and TP/SL lines directly on the TradingView chart.

### Phase 3: Intelligence & Analytics
*Goal: Systemize the discretionary approach with hard data.*
1. [ ] **Automated Journaling**: Automatically record every "Paper Trade" with entry/exit screenshots and candle context.
2. [ ] **Stats Engine**: Implement math for Sharpe Ratio, Max Drawdown, and Win Rate based on the trade history.
3. [ ] **Stats Dashboard**: Update `StatsWidget` to display live performance metrics.

### Phase 4: MetaAPI & Live Bridge
*Goal: Connect the platform to the real market.*
1. [ ] **MetaAPI Service Layer**: Implement Auth and WebSocket connection to MetaAPI.
2. [ ] **Live Data Feed**: Toggle between "Historical" and "Live" data streams in `TradingViewChart`.
3. [ ] **Live Order Management**: Map `TradePanel` actions to real MetaAPI `executeOrder` calls.

---

## 4. User Review Required

> [!IMPORTANT]
> **Data Strategy**: For M1 historical candles, are we planning to fetch them on-the-fly from MetaAPI, or should we implement a local SQLite/IndexedDB cache to speed up replay?
> 
> **Drawing Persistence**: Should drawings made during a "Replay Session" be saved permanently or discarded after the session ends?

## 5. Verification Plan

### Automated Verification
- Unit tests for the `StatsEngine` (checking drawdown calculations).
- Mock MetaAPI integration tests to verify order execution latency.

### Manual Verification
- **Replay Stress Test**: Run the replay engine at 10x speed and verify UI smoothness.
- **Mobile Touch Test**: Verify that the "Trade Panel" and "Replay Controls" are easily clickable on a phone.
