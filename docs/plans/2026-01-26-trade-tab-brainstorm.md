# Feature Prospect: Trade Tab (Re-Integrated)

**Goal**: Restore and enhance the "Trade" tab to provide a professional execution interface, integrated fully with the Headless Trading Engine and Multi-Symbol capabilities.

## 1. Core Philosophy: "The Cockpit"
The Trade Tab is the user's cockpit for execution. It must be:
- **Instant**: Zero latency to engine.
- **Global**: Awareness of the entire portfolio, not just the active chart.
- **Focused**: Clear execution controls aligned with your established workflow.

## 2. Essential Feature Set

### A. Account Management System
*   **Multi-Account Switcher**: Dropdown to instantly toggle between different simulated portfolios.
*   **Quick Creation**: Create accounts with custom Balance and Leverage (1:1 to 1:500).
*   **Live Dashboard**: Real-time Balance, Equity, and Margin Level (Health Bar).

### B. Execution Interface (Aligned with Current UI)
We will retain and polish your existing **TradeForm** layout which offers a streamed workflow:

*   **Direction Toggle**: Top-level [LONG] / [SHORT] toggle.
*   **Mode Tabs**: [MARKET] | [LIMIT] | [STOP] selector.
*   **Input Fields**:
    *   **Volume**: Lot size input (e.g., 0.1).
    *   **Entry Price**: Visible only for Limit/Stop modes.
    *   **Protection**: **Stop Loss** and **Take Profit** fields.
*   **Smart Action Button**:
    *   Market Mode: "BUY EURUSD @ 1.0500" (Dynamic Text).
    *   Pending Mode: "Place Buy Limit".
*   **Validation**: Prevent "Buy Limit" above market price, etc.

### C. Order Management (New & Enhanced)
*   **Modify Orders**: Ability to **Edit SL/TP** of active positions and pending orders.
    *   *User Flow*: Click "Edit" on a position row in the summary widget -> Modal/Inline form to adjust levels.
*   **Visual Feedback**: Draggable lines on chart (future) or numeric edit in table (current).

### D. Multi-Symbol Global Tracking
*   **Background Processing**: The `TradingEngine` will track **ALL** symbols in the watchlist simultaneously.
    *   *Scenario*: User is watching `EURUSD`. `USDJPY` price moves.
    *   *Effect*: Pending Order on `USDJPY` triggers. PnL for `USDJPY` position updates in real-time.
*   **Global Portfolio View**: A summary widget showing Total PnL across *all* symbols, not just the active one.

## 3. Technical Implementation Strategy

### Data Flow
1.  **Engine**: `TradingEngineCore` iterates entire `watchlist` every tick.
    *   Snapshots prices for all symbols.
    *   Checks Stops/Limits for all symbols.
2.  **UI Updates**: `PortfolioContext` subscribes to engine state and exposes `globalEquity` and `openPositions` (filtered/unfiltered).

### Component Structure
```mermaid
graph TD
    A[Sidebar] --> B[TradeForm]
    B --> C[AccountSwitcher]
    B --> D[ExecutionControls]
    D --> E[RiskCalculator]
    A --> F[GlobalPortfolioSummary]
    F --> G[PositionList]
```

## 4. User Workflow Example
1.  User creates "Scalp Account".
2.  Watches **EURUSD**. Places Buy Limit.
3.  Switches Chart to **GBPUSD**.
4.  *Background*: **EURUSD** price hits measure. Order fills.
5.  **Global Summary** shows Open PnL update (from EURUSD position).
6.  User clicks "Edit" on EURUSD position row to move Stop Loss to Breakeven.

---

## Decision Required
Does this revised prospect fully capture your needs?
1.  **Yes**: Proceed to Integration Analysis.
2.  **No**: Please refine further.
