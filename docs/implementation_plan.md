# Mission Timeline & Iteration Plan: ARA Trading Platform

This plan outlines the roadmap for transitioning the **ARA Trading Platform** from its current state to a fully functional backtesting and live trading system.

## 1. Project Mission
Digitize and systemize discretionary trading techniques through high-fidelity historical replay and seamless live execution.

---

## 2. Current Progress Summary

> [!NOTE]
> **Phase 0 (Data Infrastructure)** and **Phase 1 (Backtesting Engine)** are COMPLETE.
> The platform has a robust data layer with IndexedDB storage, priority-based sync management, and a fully functional replay engine with multi-timeframe aggregation.

---

## 3. Proposed Timeline Breakdown

| Phase | Focus Area | Status | Estimated Duration |
| :--- | :--- | :--- | :--- |
| **Phase 0** | **Data Infrastructure** | ✅ COMPLETE | (Already done) |
| **Phase 1** | **Backtesting Engine Foundation** | ✅ COMPLETE | (Already done) |
| **Phase 1.25** | **Widget & Layout System** | ✅ COMPLETE | (Already done) |
| **Phase 1.5** | **UI/UX Configuration & Chart Behavior** | ✅ COMPLETE | (Already done) |
| **Phase 1.75** | **Settings & Preferences Persistence** | ❌ NOT STARTED | 3 Days |
| **Phase 2** | **Paper Trading & Order Execution Logic** | ❌ NOT STARTED | 2 Weeks |
| **Phase 3** | **Performance Analytics & Journaling** | ❌ NOT STARTED | 1 Week |
| **Phase 4** | **MetaAPI Integration & Live Bridge** | 🟡 PARTIAL | 1.5 Weeks |
| **Phase 5** | **Polish, Mobile Optimization & Deployment** | ❌ NOT STARTED | 1 Week |

**Total Estimated Time Remaining:** ~5.5 weeks

---

## 4. Step-by-Step Iteration Plan

### Phase 0: Data Infrastructure ✅ COMPLETE
*Goal: Robust local data management for multi-timeframe historical data.*

**Completed Components:**
- [x] **DatabaseService** (`services/DatabaseService.ts`): IndexedDB/Dexie wrapper with symbol stats, purging, and global storage auditing
- [x] **SyncManager** (`services/SyncManager.ts`): Priority queue for data sync with throttling, event listeners, and watchlist automation
- [x] **DataContext** (`context/DataContext.tsx`): React integration layer for data state management
- [x] **DataReadinessHub** UI for monitoring sync status and storage health

---

### Phase 1: Backtesting Engine Foundation ✅ COMPLETE
*Goal: Dynamic, event-driven candle replay with multi-timeframe sync.*

**Completed Components:**
- [x] **ReplayEngine** (`context/ReplayContext.tsx`): Pure logic class with:
  - Multi-timeframe cascading aggregation (build HTF candles from LTF ticks)
  - Gap detection and intelligent skip-ahead (`findNextValidTime`)
  - Temporal navigation (step forward/backward, seek, jump to random)
- [x] **ReplayContext Provider**: React integration with playback speed control (1-100x)
- [x] **Chart Integration** (`components/TradingViewChart.tsx`): Renders replay state to TradingView Lightweight Charts
- [x] **Replay Controls** (`components/ReplayToolbar.tsx`, `components/ReplayControls.tsx`): UI for play/pause, speed, navigation

**Architectural Reviews:**
- [008-backtesting-engine-sync-stability.md](file:///c:/Users/RZ1/Documents/Development/260118-Trading-Platform/docs/architectural-reviews/008-backtesting-engine-sync-stability.md)
- [009-replay-gap-handling-and-skipping.md](file:///c:/Users/RZ1/Documents/Development/260118-Trading-Platform/docs/architectural-reviews/009-replay-gap-handling-and-skipping.md)

---

### Phase 1.25: Widget & Layout System ✅ COMPLETE
*Goal: Modular, draggable widget system for overlaying UI elements on charts.*

**Completed Components:**
- [x] **ChartWidget** (`components/ChartWidget.tsx`): Draggable, positionable widget container
  - Supports custom positioning (x, y) or predefined docking (left-center, top-center)
  - Touch-friendly drag-and-drop
  - Viewport boundary detection
  - Auto-repositioning on window resize
- [x] **ChartWorkspace** (`components/ChartWorkspace.tsx`): Layout container for charts and overlays
  - Header/footer slots for toolbars
  - Overlay rendering layer with pointer-events control
  - Flexbox-based responsive layout
- [x] **DrawingToolbar** (`components/DrawingToolbar.tsx`): Vertical tool palette
  - Integrated with ChartWidget for drag positioning
  - Visual grip indicator for drag affordance
- [x] **ChartOverlay** (`components/ChartOverlay.tsx`): Status message system
  - Displays info/warning/error messages on chart
  - Uses OverlayContext for positioning (top-left by default)
  - Animated appearance/dismissal
- [x] **OverlayContext & OverlayContainer**: Centralized overlay management
  - Multiple overlays with z-index coordination
  - Position-based rendering (top-left, top-center, etc.)

**Test Coverage:**
- `tests/ChartWidget.test.tsx` - Widget positioning and drag behavior
- `tests/ChartWorkspace.test.tsx` - Layout structure verification
- `tests/OverlayContext.test.tsx` - Overlay state management
- `tests/OverlayContainer.test.tsx` - Overlay rendering integration

---

### Phase 1.5: UI/UX Configuration & Chart Behavior 🟡 PARTIAL (⏳ NEXT)
*Goal: Configurable chart navigation, replay preferences, and visual settings.*

#### A. Chart Navigation Controls ✅ COMPLETE
1. [x] **Follow Mode Toggle**: Auto-scroll to latest data vs manual historical navigation
   - Disable follow mode on manual pan/zoom to prevent "navigation lasso"
   - Visual indicator ("Resume" button) in `ChartOverlay` when navigating manually
2. [x] **Timeframe Context Preservation**: When switching TFs, choose strategy:
   - **Maintain Time Range** (Sync Range): Keep same historical window visible
   - **Maintain Candle Count** (Sync Count): Keep same visual density
   - **Temporal Anchoring**: Time-based pin (Left, Center, Right) to prevent temporal drift
3. [x] **Price Scale Controls**:
   - Auto-scale on zoom enabled by default
   - Double-click to reset scale (Hardcoded)
   - Configurable precision (decimal places) in Settings Menu
4. [x] **Pan/Zoom Interaction Enhancement**:
   - Smooth pan on drag (TV Charts Native)
   - Mouse wheel zoom with center-point focus (TV Charts Native)
5. [x] **Crosshair Date Display**:
   - Time label on X-axis enabled by default for all timeframes

#### B. Replay Preferences UI ✅ COMPLETE
1. [x] **Speed Presets** (`ReplayToolbar.tsx`): Quick buttons for 1x, 5x, 10x, 100x, 1000x
2. [x] **Gap Handling Toggle** (`ReplayToolbar.tsx`): "Skip Gaps" button with visual state
3. [x] **Random Jump** (`ReplayToolbar.tsx`): Jump to random historical position
4. [ ] **Default Starting Position Setting**: Config for "N candles back from present"
5. [x] **Advanced Navigation Features**:
   - [x] **Click Bar to Jump**: Click any candle on chart to jump replay to that exact time
   - [x] **Date Picker**: UI input to select specific date/time to jump to
     - [x] Includes "Jump to Data" confirmation to prevent accidental calendar jumps
     - [x] Robust triggering via `showPicker()` API
   - [x] **Jump to Start**: Button to jump to first available date (Timeframe-aware + 50-bar buffer)
   - [x] **Jump to End**: Button to jump to latest available data (before present)
6. [ ] **Visual Feedback for Gap Skips**:
   - Enhance `ChartOverlay` to display gap skip notifications
   - Show: `[⚠ Skipped Gap: 2d 4h]` when auto-skip occurs

#### C. Display & Visual Settings ✅ COMPLETE
1. [x] **Chart Settings Menu** (`ChartSettingsMenu.tsx`): 
   - Centralized UI for timeframe strategies, precision, and anchoring
   - Integrated into main App header
2. [x] **Hardcoded Base Preferences**:
   - Auto-scale and Crosshair Time Labels enabled by default for cleaner UX
3. [ ] **Theme Customization**:
   - Dark mode variants (current theme is fixed dark)
   - Chart color schemes (candlestick colors, grid styles)
   - Background blur and transparency settings
4. [ ] **Overlay Visibility Toggles**:
   - Show/hide drawing toolbar
   - Show/hide stats widgets
   - Show/hide replay controls
   - Configurable default visibility states
5. [x] **Diagnostic Overlay**:
   - Enhanced `ChartOverlay` with verbose diagnostic logging for state transitions

---

### Phase 1.75: Settings & Preferences Persistence ⏳ NEXT
*Goal: Save user preferences across sessions.*

1. [ ] **Settings Schema Design**:
   - Define structure for chart preferences, replay settings, visual options
   - Version settings for future migration
2. [ ] **Storage Implementation**:
   - Use **IndexedDB** (consistent with candle data storage) or **LocalStorage** (simpler)
   - Create `SettingsService` utility for get/set/reset operations
3. [ ] **Settings Context**:
   - React Context provider (`SettingsContext.tsx`) to expose settings globally
   - Auto-save on change with debouncing
4. [ ] **Import/Export Configuration**:
   - Export settings as JSON file
   - Import settings from file
   - "Reset to Defaults" button

---

### Phase 2: Paper Trading & Order Execution Logic
*Goal: Allow the user to execute virtual trades during replay.*

#### A. Virtual Portfolio Manager
1. [ ] **Account State Management**:
   - Create `PortfolioContext.tsx` with state for:
     - Balance, Equity, Margin, Free Margin
     - Open positions (symbol, direction, entry price, volume, SL/TP)
     - Closed trades history
2. [ ] **Position Tracking**:
   - Calculate unrealized P&L based on current replay candle close price
   - Update equity dynamically as replay progresses

#### B. Order Execution Engine (Mock)
1. [ ] **Order Types Support**:
   - Market orders (instant fill at current price)
   - Limit orders (fill when price reaches limit)
   - Stop orders (trigger when price hits stop level)
2. [ ] **SL/TP Management**:
   - Set stop-loss and take-profit on order placement
   - Automatic position closure when SL/TP hit during replay
3. [ ] **Order Panel UI**:
   - Enhance `TradePanel.tsx` with:
     - Buy/Sell buttons
     - Volume (lot size) input
     - SL/TP input fields
     - One-click trading toggle

#### C. Visual Trade Feedback
1. [ ] **Chart Annotations**:
   - Render entry price line for open positions
   - Render SL/TP lines with drag-to-modify
   - Display position label (e.g., "Buy 0.1 @ 1.1234")
2. [ ] **Position Summary Widget**:
   - List all open positions with real-time P&L
   - Click to focus on chart

---

### Phase 3: Performance Analytics & Journaling
*Goal: Systemize trading with automated analytics and journaling.*

#### A. Trade Journaling
1. [ ] **Journal Schema**:
   - Trade ID, symbol, timeframe, entry/exit time, price, volume
   - Screenshot capture at entry and exit (use canvas snapshot)
   - Trade notes/tags (manual or auto-generated)
2. [ ] **Journal Storage**:
   - IndexedDB table for trade records
   - Link to candle context (timeframe, market conditions)
3. [ ] **Journal UI**:
   - Browse trade history with filters (by symbol, date range, outcome)
   - Edit trade notes/tags retrospectively

#### B. Statistics Engine
1. [ ] **Core Metrics Calculation**:
   - **Win Rate**: (Winning Trades / Total Trades) × 100
   - **Profit Factor**: Gross Profit / Gross Loss
   - **Sharpe Ratio**: (Mean Return - Risk-Free Rate) / Std Dev of Returns
   - **Max Drawdown**: Largest peak-to-trough decline
   - **Average Win/Loss**: Mean P&L of winning vs losing trades
2. [ ] **Stats Service** (`services/StatsEngine.ts`):
   - Pure functions for calculations
   - Unit tests for accuracy

#### C. Stats Dashboard
1. [ ] **Update `StatsWidget.tsx`**:
   - Display live-updating metrics during replay
   - Equity curve chart
   - Win/loss distribution chart
2. [ ] **Export Stats**:
   - Export performance report as PDF or CSV

---

### Phase 4: MetaAPI Integration & Live Bridge
*Goal: Connect the platform to real market data and order execution.*

#### Current State
- 🟡 **Partial**: `MetaApiService.ts` exists with basic auth and historical candle fetching

#### A. Live Data Streaming
1. [ ] **WebSocket Connection**:
   - Implement MetaAPI streaming quote subscription
   - Handle reconnection and error recovery
2. [ ] **Live Chart Mode Toggle**:
   - Switch `TradingViewChart` between "Historical Replay" and "Live" modes
   - In live mode, append real-time ticks to chart
3. [ ] **Data Source Selector**:
   - UI toggle in `DataReadinessHub` or chart toolbar
   - Indicator for current mode (Replay vs Live)

#### B. Live Order Execution
1. [ ] **MetaAPI Order Methods**:
   - Implement `executeMarketOrder`, `executeLimitOrder`, `executeStopOrder`
   - Implement `modifyPosition` (update SL/TP)
   - Implement `closePosition`
2. [ ] **Order Confirmation Flow**:
   - Confirm dialog before executing real trades (safety check)
   - Display estimated slippage and spread
3. [ ] **Position Sync**:
   - Fetch open positions from MetaAPI on connect
   - Sync position updates in real-time via WebSocket

#### C. Account Monitoring
1. [ ] **Account Info Display**:
   - Real-time balance, equity, margin, free margin
   - Account leverage and currency
2. [ ] **Trade History Sync**:
   - Fetch executed trades from MetaAPI
   - Merge with local journal for unified view

---

### Phase 5: Polish, Mobile Optimization & Deployment
*Goal: Production-ready platform with excellent UX.*

1. [ ] **Mobile Responsiveness Audit**:
   - Touch-friendly controls for replay and trading
   - Optimized layout for small screens
   - Test on iOS and Android browsers
2. [ ] **Performance Optimization**:
   - Lazy loading for heavy components
   - Chart rendering optimizations
   - Database query performance tuning
3. [ ] **Error Handling & Logging**:
   - User-friendly error messages
   - Diagnostic logging for debugging
   - Crash recovery (restore state from IndexedDB)
4. [ ] **Deployment**:
   - Build production bundle
   - Configure hosting (Vercel, Netlify, or self-hosted)
   - Set up environment variables for MetaAPI keys
5. [ ] **User Onboarding**:
   - First-time setup wizard
   - Tutorial overlays for key features
   - Help documentation

---

## 5. User Review Required

> [!IMPORTANT]
> **Drawing Persistence Decision Needed**
> 
> Should drawings made during a "Replay Session" be:
> - **A. Permanent** - Saved and visible in future sessions
> - **B. Session-only** - Discarded when replay ends
> - **C. User Choice** - Configurable toggle to save or discard
> 
> **Current Recommendation:** Option C (User Choice) provides maximum flexibility.

> [!WARNING]
> **Settings Storage Strategy**
> 
> Two options for Phase 1.75:
> - **IndexedDB**: Consistent with candle storage, supports complex structures
> - **LocalStorage**: Simpler API, 5MB limit, synchronous access
> 
> **Current Recommendation:** IndexedDB for consistency and scalability.

---

## 6. Verification Plan

### Automated Verification
- Unit tests for `ReplayEngine` (MTF aggregation, gap handling)
- Unit tests for `StatsEngine` (drawdown calculations, Sharpe ratio accuracy)
- Integration tests for `SyncManager` (priority queue, throttling)
- Mock MetaAPI tests for order execution latency

### Manual Verification
- **Phase 1.5**: Test all chart behavior toggles, verify smooth UX transitions
- **Phase 1.75**: Settings persist across page reloads, import/export works correctly
- **Phase 2**: Execute paper trades during replay, verify P&L calculations
- **Phase 3**: Review generated trade journals, validate stats accuracy
- **Phase 4**: Live order execution on demo account, verify sync with MetaAPI
- **Phase 5**: Mobile touch test on real devices, stress test at 100x replay speed

---

*Last Updated: 2026-01-22* (Session: Universal Chart Behavior & Temporal Sync)
