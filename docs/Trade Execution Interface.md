# Feature Specification: Trade Execution Interface

**Concept**: A high-performance "Cockpit" for trade execution and portfolio management. This interface provides instant access to order entry, account simulation, and global risk monitoring across all watched markets.

## 1. Feature Overview
The Trade Execution Interface enables users to execute paper trades with zero latency. It segregates execution logic from chart analysis, allowing for a focused "Trading Mode" where the user manages risk and orders without visual clutter, while maintaining awareness of the broader market context via the background engine.

## 2. Component Specifications

### A. Virtual Account System
Allows users to simulate multiple distinct trading environments (e.g., "Scalping Challenge", "Swing Strategy").

*   **Account Selector**: A dropdown to switch the active context. Switching accounts instantly reloads Balance, Equity, and History.
*   **Account Creation**:
    *   **Name**: Custom label (e.g., "Aggressive Growth").
    *   **Initial Balance**: User-defined (e.g., $10,000).
    *   **Leverage**: User-defined (1:1 to 1:500).
*   **Live Telemetry**: Real-time header displaying:
    *   *Balance* (Closed P&L)
    *   *Equity* (Real-time P&L including open positions)
    *   *Margin Level* (Visual health bar)

### B. Execution Form ("The Ticket")
A streamlined input form for submitting orders to the matching engine.

*   **Directional Logic**: Two distinct modes, **LONG** and **SHORT**, which determine the operation color coding (Green/Red) and price logic.
*   **Order Types**:
    1.  **MARKET**: Immediate execution at current Bid/Ask.
    2.  **LIMIT**: Pending order at a specific price (Better than market).
    3.  **STOP**: Pending order at a specific price (Worse than market).
*   **Parameters**:
    *   **Volume**: Lot size input (0.01 increments).
    *   **Price**: Entry price (Hidden for Market orders).
    *   **Protection**: Optional **Stop Loss** and **Take Profit** price levels.
*   **Smart Submit**: The action button text updates dynamically based on context (e.g., "BUY EURUSD @ Market" or "Place SELL LIMIT @ 1.1050").

### C. Global Portfolio Manager
A system-wide monitor that tracks positions across *all* symbols, not just the active chart.

*   **Global Awareness**: The background engine monitors price feeds for every symbol in the Watchlist simultaneously.
    *   *Example*: If `EURUSD` is active on screen, but `AUDUSD` hits a Take Profit level, the system processes the `AUDUSD` exit immediately.
*   **Unified P&L**: A "Total Equity" calculation summing up unrealized P&L from all open positions across all symbols.
*   **Position Management List**:
    *   Displays all Open Positions and Pending Orders.
    *   **Inline Editing**: Users can modify SL/TP levels directly from the list.
    *   **Quick Close**: "Close Position" button for immediate liquidation.

## 3. System Integration

### Data Architecture
*   **TradingEngineCore**: Serves as the central "Exchange". It iterates through the entire watchlist on every tick to check for order triggers (Stop/Limit hits) and margin calls.
*   **PortfolioContext**: The React layer that subscribes to the Engine. It provides the "Single Source of Truth" for the UI, ensuring the Account Header and Trade List are always synchronized with the internal engine state.

### User Workflow
1.  **Select Account**: User chooses "Day Trading Sim" ($10k).
2.  **Analyze**: User navigates charts to find a setup.
3.  **Execute**: User opens the Trade Tab, inputs a Limit Order with SL/TP, and submits.
4.  **Monitor**: User switches to another asset. The "Global Portfolio Manager" continues to calculate P&L for the pending/active order in the background.
5.  **Manage**: If the trade goes active, the user sees it in the Position List and can adjust the Stop Loss without returning to the original chart.
