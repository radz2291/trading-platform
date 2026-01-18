# Product Requirements Document: ARA Trading Platform

## 1. Executive Summary
A minimalist, high-performance trading platform designed to **digitize and systemize discretionary trading techniques**. The platform handles dense historical data for backtesting and provides a live market interface via MetaAPI, with advanced visualization through TradingView.

## 2. Target Audience
- **Sole User**: The platform is built specifically for the user's private trading setup.

## 3. Product Goals
- **Systemization**: Convert discretionary techniques into repeatable, data-driven systems.
- **Backtesting Power**: Handle long-term tracking using M1 (1-minute) historical candles for high-fidelity replay.
- **Minimalism**: Clean UI focus on essential data.
- **Cross-Platform**: Seamless experience on Mobile and Desktop via a responsive Web App.

## 4. Key Features
- **Backtesting Module (Replay Feature)**: 
    - **TradingView Replay Style**: Ability to "go back in time" and experience historical bars one by one.
    - **Paper Trading on History**: Execute trades on historical data to practice techniques without risk.
    - **Multi-Timeframe (MTF) Sync**: Seamlessly sync replay across different timeframes (e.g., watching a 5m setup while referencing a 1h trend).
    - **Indicator Support**: Ability to add and visualize indicators on historical data during replay.
- **Real-time Charting**: Integration with TradingView (Lightweight Charts or Technical Analysis Widget).
- **Order Management**: Execute, modify, and monitor trades via MetaAPI.
- **Trade Statistics**: Automated performance tracking and journaling.

## 5. Technical Stack
- **Frontend**: React (with Next.js) for a responsive, performant UI.
- **Styling**: Vanilla CSS with a "Glassmorphism" / Dark Mode aesthetic.
- **Backend/API Implementation**: Node.js SDK for MetaAPI.
- **Data Source**: MetaAPI (REST & WebSocket).
- **Charts**: TradingView Lightweight Charts.

## 6. User Experience (UX)
- **Minimalist Dashboard**: Quick access to active trades and primary charts.
- **Mobile Optimized**: Touch-friendly buttons and legible charts on small screens.
- **Extensible Sidebar**: For modular tools (Backtester, Journal, Risk Calc).

## 7. Security
- **Private Access**: Password/Secret key protection for the single user.
- **API Key Safety**: Environment variables for MetaAPI tokens.

## 8. Success Metrics
- Seamless trade execution (<500ms latency from UI to MetaAPI).
- High chart responsiveness on mobile.
- Ease of extensibility for new "Trading Techniques".

## 9. Technical Details
- **Data Granularity**: M1 (1-minute) candles for historical replay and backtesting.
- **Performance Metrics**: Automated calculation of Sharpe Ratio, Max Drawdown, Profit Factor, and Win Rate.
- **Chart Layout**: Single-window focus with rapid MTF (Multi-Timeframe) navigation; support for up to 3 concurrent screens if needed.
- **Drawing Store**: Basic drawing tools (lines, shapes) with local persistence for practice sessions.
