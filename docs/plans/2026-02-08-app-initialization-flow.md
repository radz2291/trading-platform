# App Initialization & Data Flow Analysis

**Date:** 2026-02-08
**Topic:** Application Initialization Flow

## 1. High-Level Initialization Sequence

The application initializes through a React provider hierarchy that instantiates and connects the core trading engine services.

### A. Core Construction (Synchronous)
1.  **`App.tsx`** mounts `CombinedProvider`.
2.  **`EngineProvider`** is the first context. It calls `EngineFactory.createCore()`.
3.  **`EngineFactory`** instantiates:
    *   **Services**: `AraDatabase`, `MetaApiService` (with token/accountID), `SyncManager`.
    *   **Sub-Engines**: `MarketEngine`, `OrderEngine`, `PortfolioEngine`, `DataInventoryEngine`, `TimeEngine`.
    *   **Core**: `TradingEngineCore` is composed of these sub-engines.

### B. Context & Service Wiring (React Effects)
1.  **`ScannerProvider`** (in `ScannerContext.tsx`):
    *   Gets `core` from `EngineContext`.
    *   Injects `core` into the singleton `ScannerEngine` (`ScannerEngine.setCore`).
    *   Starts the scanner (`ScannerEngine.start()`), which awaits `ScannerRegistry`.
2.  **`WatchlistProvider`** (in `WatchlistContext.tsx`):
    *   Gets `core`.
    *   Subscribes to `core.dataInventory`.
    *   **Hydration Trigger**: When `state.watchlist` is present, calls `core.initialize(watchlist)`.

### C. Async & Background Processes
1.  **`IndicatorEngine`**:
    *   Initializes a Web Worker (`IndicatorEngine.worker.ts`) immediately upon import/instantiation.
    *   Logs: `[IndicatorEngine] Worker initialized.`
2.  **`ScannerRegistry` & `IndicatorRegistry`**:
    *   Load plugins asynchronously.
    *   Logs: `Found 8 plugins`, `Registered: System Ping`, etc.
3.  **`MetaApiService`**:
    *   Invoked by `SyncManager` or data fetching needs.
    *   Connects to MetaAPI cloud via WebSocket.
    *   **Current Issue**: Logs show a failure here (`WebSocket is closed before the connection is established`).

## 2. Detailed Data Flow

### 1. Watchlist & Data Hydration
*   **Flow**: `WatchlistContext` -> `TradingEngineCore.initialize` -> `TradingEngineCore.hydrate` -> `AraDatabase.getCandles` -> `MarketEngine`.
*   **Purpose**: Loads historical data from IndexedDB (`AraDatabase`) into the `MarketEngine` so charts and scanners have immediate data without network calls.

### 2. Scanner Operation
*   **Flow**: `ScannerEngine` loop -> `core.getVisibleData` -> `MarketEngine` -> `ScannerPlugin.run`.
*   **Trigger**:
    *   **Live Mode**: Runs every 5 seconds (throttled).
    *   **Replay Mode**: Runs on every `CLOCK_TICK`.
*   **Dependency**: Requires `core` to be injected and `ScannerRegistry` to be ready.

### 3. MetaAPI Connection (Network)
*   **Flow**: `MetaApiService.connect` -> `MetaApi SDK` -> `WebSocket`.
*   **Purpose**: Real-time quotes and historical data backfill.
*   **Observation**: The log shows repeated connection attempts and timeouts. This suggests the specific MetaAPI account (`f01b7...`) might be undeployed or the region/replica settings in the SDK don't match the broker's location.

## 3. Log Trace Reconstruction

| Time (Relative) | Component | Event | Description |
| :--- | :--- | :--- | :--- |
| T+0s | `IndicatorEngine` | `Worker initialized` | Worker thread started. |
| T+0.1s | `IndicatorRegistry` | `Found 8 plugins` | Plugins loaded from directory. |
| T+0.2s | `ScannerEngine` | `Initialized` | Singleton created. |
| T+0.3s | `ScannerRegistry` | `Registered: System Ping (v2)` | Default scanner loaded. |
| T+0.5s | `ScannerEngine` | `Core Injected` | `ScannerContext` mounted and called `setCore`. |
| T+0.6s | `WatchlistContext` | `Syncing Engine hydration` | Watchlist provider triggered `core.initialize`. |
| T+1.0s | `ScannerEngine` | `Starting Live Scan` | `ScannerContext` called `start()`. |
| T+5.0s | `MetaApiService` | `Connected successfully` | Initial REST/RPC connection established. |
| T+5.5s | `metaapi-sdk` | `WebSocket connection failed` | **Error**: Real-time streaming failed. |

## 4. Recommendations
1.  **Fix MetaAPI Connection**: The WebSocket failure causes data gaps. Check if the account is deployed. The error specifically mentions `timeout` and `not connected to broker`, which means the account is likely sleeping or undeployed.
2.  **Review Hydration**: `WatchlistContext` triggers hydration. Ensure this doesn't race with `MetaApiService` deep syncs.
