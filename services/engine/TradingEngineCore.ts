
import { TimeEngine } from './TimeEngine';
import { MarketEngine, EnginePrice } from './MarketEngine';
import { OrderEngine, Order } from './OrderEngine';
import { PortfolioEngine, PortfolioState } from './PortfolioEngine';
import { DataInventoryEngine, DataInventoryState } from './DataInventoryEngine';
import { MaintenanceEngine } from './MaintenanceEngine';
import { SyncManager } from '../SyncManager';
import { Candle, Trade, TradeStatus, Timeframe, SerializedEngineState } from '../../types';
import { AraDatabase } from '../DatabaseService';
import { ChartSettings } from '../SettingsService';

export interface EngineState {
    currentTime: number;
    isPlaying: boolean;
    portfolio: PortfolioState;
    pendingOrders: Order[];
    watchlist: string[];
    dataInventory: DataInventoryState;
}

export interface ChartViewState {
    timeRange: { from: number, to: number } | null;
    logicalRange: { from: number, to: number } | null;
}

import { HydrationEngine } from './HydrationEngine';

export class TradingEngineCore {
    private timeEngine: TimeEngine;
    private marketEngine: MarketEngine;
    private orderEngine: OrderEngine;
    private portfolioEngine: PortfolioEngine;
    public dataInventory: DataInventoryEngine;
    public maintenance: MaintenanceEngine;
    public hydrationEngine: HydrationEngine;
    public syncManager: SyncManager;

    private pendingOrders: Order[] = [];
    private watchlist: string[] = [];
    private hydratedSymbols: Set<string> = new Set();
    private hydratedMap: Map<string, Set<Timeframe>> = new Map();
    private hydrationPromises: Map<string, Promise<void>> = new Map();
    public db: AraDatabase;
    private subscribers: ((state: EngineState) => void)[] = [];

    constructor(
        marketEngine: MarketEngine,
        orderEngine: OrderEngine,
        portfolioEngine: PortfolioEngine,
        dataInventoryEngine: DataInventoryEngine,
        maintenanceEngine: MaintenanceEngine,
        hydrationEngine: HydrationEngine,
        timeEngine: TimeEngine,
        db: AraDatabase,
        syncManager: SyncManager
    ) {
        this.marketEngine = marketEngine;
        this.orderEngine = orderEngine;
        this.portfolioEngine = portfolioEngine;
        this.dataInventory = dataInventoryEngine;
        this.maintenance = maintenanceEngine;
        this.hydrationEngine = hydrationEngine;
        this.timeEngine = timeEngine;
        this.db = db;
        this.syncManager = syncManager;

        // Bind heartbeat to tick
        this.timeEngine.onTick(() => this.tick());
    }

    subscribe(callback: (state: EngineState) => void): () => void {
        this.subscribers.push(callback);
        // Immediate notification of current state - deferred to avoid render conflicts
        Promise.resolve().then(() => callback(this.getState()));
        return () => {
            this.subscribers = this.subscribers.filter(s => s !== callback);
        };
    }

    private notifySubscribers(): void {
        // Defer notification to next microtask to avoid React "while rendering" warnings
        Promise.resolve().then(() => {
            const state = this.getState();
            for (const subscriber of this.subscribers) {
                subscriber(state);
            }
        });
    }

    play(): void {
        this.timeEngine.play();
        this.notifySubscribers();
    }

    pause(): void {
        this.timeEngine.pause();
        this.notifySubscribers();
    }

    private rawSpeed: number = 1;

    setSpeed(speed: number): void {
        this.rawSpeed = speed;
        // Scale speed by active timeframe duration (Candles per Second)
        const duration = this.getDuration(this.activeTimeframe);
        const scaledSpeed = this.rawSpeed * duration;

        console.log(`[Engine] Setting Speed: ${speed}x (Base) * ${duration}s (TF) = ${scaledSpeed}x (Real)`);
        this.timeEngine.setSpeed(scaledSpeed);
        this.notifySubscribers();
    }

    loadData(symbol: string, timeframe: Timeframe, candles: Candle[]): void {
        this.marketEngine.loadData(symbol, timeframe, candles);
        if (!this.watchlist.includes(symbol)) {
            this.watchlist.push(symbol);
        }
        // Auto-align clock if it's the master symbol and clock is at 0
        if (symbol === this.marketEngine.getMasterSymbol() && this.timeEngine.getTime() === 0) {
            this.alignClockWithData(symbol);
        }
        this.notifySubscribers();
    }

    async hydrate(symbol: string, timeframe: Timeframe, limit?: number): Promise<void> {
        const key = `${symbol}:${timeframe}`;

        // Optimization: If already hydrated to memory, skip DB read
        if (this.isHydrated(symbol, timeframe) && !limit) return;

        // Promise Pooling: If a hydration is already in flight for this symbol+tf, join it
        if (this.hydrationPromises.has(key)) {
            return this.hydrationPromises.get(key);
        }

        const promise = (async () => {
            try {
                const candles = await this.db.getCandles(symbol, timeframe, limit);
                if (candles.length > 0) {
                    this.marketEngine.initData(symbol, timeframe, candles);

                    if (!this.hydratedMap.has(symbol)) this.hydratedMap.set(symbol, new Set());
                    this.hydratedMap.get(symbol)!.add(timeframe);

                    if (symbol === this.marketEngine.getMasterSymbol() && this.timeEngine.getTime() === 0) {
                        this.alignClockWithData(symbol);
                    }
                    this.notifySubscribers();
                    this.saveHotData(symbol, timeframe, candles[candles.length - 1]);
                }
            } finally {
                this.hydrationPromises.delete(key);
            }
        })();

        this.hydrationPromises.set(key, promise);
        return promise;
    }

    public isHydrated(symbol: string, timeframe: Timeframe): boolean {
        return this.hydratedMap.get(symbol)?.has(timeframe) || false;
    }

    // --- Hot-Path Caching (LocalStorage) ---
    // Stores the single latest candle for immediate "First Paint" <10ms

    private saveHotData(symbol: string, timeframe: Timeframe, candle: Candle) {
        try {
            const key = `hot:${symbol}:${timeframe}`;
            localStorage.setItem(key, JSON.stringify(candle));
        } catch (e) {
            // Ignore quota errors or lack of support
        }
    }

    public loadHotData(symbol: string, timeframe: Timeframe): boolean {
        try {
            const key = `hot:${symbol}:${timeframe}`;
            const raw = localStorage.getItem(key);
            if (raw) {
                const candle = JSON.parse(raw) as Candle;

                // Align Clock: This is critical for 0ms timescale setup
                if (this.timeEngine.getTime() === 0) {
                    this.alignClockWithData(symbol);
                }

                console.log(`[TradingEngineCore] Hot-Path: Clock aligned using cached candle for ${symbol}`);
                return true;
            }
        } catch (e) {
            console.warn('[TradingEngineCore] Hot-Path failed', e);
        }
        return false;
    }

    /**
     * Aligns the engine clock with the latest available data for a symbol.
     * Use this during initialization or symbol switches to avoid "blank chart" time.
     */
    private alignClockWithData(symbol: string): void {
        const latest = this.marketEngine.getLatestAvailableTime(symbol);
        if (latest && latest > this.timeEngine.getTime()) {
            console.log(`[TradingEngineCore] Aligning clock with ${symbol}: ${latest}`);
            this.timeEngine.setTime(latest);
        }
    }

    /**
     * Initializes the engine with all available timeframes for the watchlist.
     * Implements cascading hydration to support random-time seeks with intra-candle building.
     */
    private activeTimeframe: Timeframe = '1m';

    /**
     * Initializes the engine with the watchlist.
     * UPDATED: Implements "Active-First" strategy.
     * 1. Sets the watchlist immediately.
     * 2. Hydrates the active symbol (passed via DataContext usually, but we ensure it here).
     * 3. Defers hydration of other symbols/timeframes to avoid blocking the UI.
     */
    async initialize(watchlist: string[], currentTf: Timeframe): Promise<void> {
        // 0. Update Active Timeframe for Speed Scaling
        this.activeTimeframe = currentTf;
        // Re-apply speed scaling for new timeframe
        this.setSpeed(this.rawSpeed);

        // 1. Immediate State Update
        this.watchlist = Array.from(new Set([...this.watchlist, ...watchlist]));

        // 2. Identify Active Symbol (Master)
        // If we have a master symbol set, we prioritize it.
        const master = this.marketEngine.getMasterSymbol();

        // 3. Background Hydration (Fire and Forget)
        this.hydrateBackground(watchlist, master);
    }

    private async hydrateBackground(watchlist: string[], prioritySymbol: string | null) {
        const tfs: Timeframe[] = ['1m', '5m', '15m', '30m', '1h', '4h', '1d'];

        // A. Priority 1: The Master Symbol (Deep Hydration)
        if (prioritySymbol && watchlist.includes(prioritySymbol)) {
            await Promise.all(tfs.map(tf => this.hydrate(prioritySymbol, tf)));
            this.hydratedSymbols.add(prioritySymbol);

            // Initialization Fix: Guest Clock Alignment
            if (this.timeEngine.getTime() === 0) {
                this.alignClockWithData(prioritySymbol);
            }
        }

        // B. Priority 2: The Rest of the Watchlist (Throttled)
        const others = watchlist.filter(s => s !== prioritySymbol);

        for (const symbol of others) {
            if (this.hydratedSymbols.has(symbol)) continue;

            // Artificial delay to yield to main thread between heavy DB ops
            await new Promise(resolve => setTimeout(resolve, 50));

            await Promise.all(tfs.map(tf => this.hydrate(symbol, tf)));
            this.hydratedSymbols.add(symbol);
        }
    }

    setMasterSymbol(symbol: string): void {
        this.marketEngine.setMasterSymbol(symbol);
        if (!this.watchlist.includes(symbol)) {
            this.watchlist.push(symbol);
        }
        this.notifySubscribers();
    }

    placeOrder(order: Order): void {
        this.pendingOrders.push(order);
        // Force immediate processing to ensure "instant fill" feedback
        this.process(this.timeEngine.getTime());
        this.notifySubscribers();
    }

    cancelOrder(orderId: string): void {
        this.pendingOrders = this.pendingOrders.filter(o => o.id !== orderId);
        this.notifySubscribers();
    }

    closePosition(tradeId: string): void {
        // We need to find the trade even if it's open. 
        // We use getSnapshot just to find it, or we should expose a 'getTrade' method on PortfolioEngine.
        // Actually PortfolioEngine.closePosition uses ID searching on masterTrades, so as long as we pass a valid Trade object with ID it's fine.
        // But we need the current price to close it.
        const snapshot = this.portfolioEngine.getSnapshot(this.timeEngine.getTime());
        const trade = snapshot.positions.find(p => p.id === tradeId);
        if (!trade) return;

        const currentTime = this.timeEngine.getTime();
        const price = this.marketEngine.getPrice(trade.symbol, currentTime);

        if (price) {
            // Set exit details on a clone to pass to engine
            const closingTrade = {
                ...trade,
                exitPrice: price.close,
                exitTime: currentTime
            };
            this.portfolioEngine.closePosition(closingTrade);
            this.notifySubscribers();
        }
    }

    private getDuration(tf: Timeframe): number {
        const SECONDS: Record<string, number> = {
            '1m': 60, '5m': 300, '15m': 900, '30m': 1800,
            '1h': 3600, '4h': 14400, '1d': 86400, '1w': 604800, '1mn': 2592000
        };
        return SECONDS[tf] || 60;
    }

    setPortfolioState(state: PortfolioState): void {
        this.portfolioEngine.setState(state);
        this.notifySubscribers();
    }

    tick(forceTime?: number): void {
        if (forceTime !== undefined) {
            const currentTime = this.timeEngine.getTime();

            // Destructive Rewind Logic
            if (forceTime < currentTime) {
                console.log(`[Engine] Rewind detected: ${currentTime} -> ${forceTime}. Resetting Portfolio.`);
                this.portfolioEngine.resetToTime(forceTime);
            }

            const delta = forceTime - currentTime;
            this.timeEngine.tick(delta);
        } else {
            // Continuous Time Logic:
            // 1. We simply read the current time from TimeEngine (driven by the game loop)
            // But we need to scale the *tick input* in TimeEngine first? 
            // NO, TimeEngine.tick(delta) advances its internal counter. 
            // We need to apply scaling *there* or *here*.
            // Wait, logic inversion:
            // TimeEngine loop calculates: deltaSec = (dtMs/1000) * speed.
            // If speed=1, deltaSec = 0.016 (for 60fps).
            // We want 1 candle (e.g. 900s) per second.
            // So we need to feed TimeEngine a speed that includes the duration.

            // Actually, TimeEngine manages the accumulation. We just read it.
            // If we want TimeEngine to advance FAST, we must setSpeed(speed * duration).
            // But setSpeed is called by UI.

            // CORRECT APPROACH: 
            // We override setSpeed in TradingEngineCore to inject the multiplier.

            const currentTime = this.timeEngine.getTime();

            // 2. Gap Skipping Logic
            // If the current time is "stuck" in a gap where no data exists for a long time,
            // we proactively skip to the next valid data point to avoid boring "dead air".
            // Only do this if the gap is significant (e.g., > 1 hour) to preserve "tick flow" for small gaps.
            const nextValid = this.marketEngine.getNextValidTime(currentTime);

            if (nextValid !== null && nextValid > currentTime) {
                const gapSize = nextValid - currentTime;
                // If gap is > 1 hour (3600s), we warp. 
                // Adjust this threshold based on UX preference.
                if (gapSize > 3600) {
                    // console.log(`[Engine] Skipping gap: ${gapSize}s`);
                    this.timeEngine.setTime(nextValid);
                    // The next tick loop will pick this up and render the new candle
                    return;
                }
            } else if (nextValid === null) {
                // End of data
                this.pause();
                return;
            }
        }

        this.process(this.timeEngine.getTime());
        this.notifySubscribers();
    }

    /**
     * Internal processing loop for a specific timestamp.
     * Matches orders, updates PnL, and checks SL/TP exits.
     */
    private process(currentTime: number): void {
        for (const symbol of this.watchlist) {
            const price = this.marketEngine.getPrice(symbol, currentTime);
            if (!price) continue;

            // Use Time-Travel Snapshot
            const state = this.portfolioEngine.getSnapshot(currentTime);
            const openPositions = state.positions.filter(p => p.symbol === symbol);

            // 1. Check SL/TP Exits for current positions
            // NOTE: 'openPositions' are snapshots appropriate for 'currentTime'
            for (const position of openPositions) {
                const wasClosed = this.orderEngine.checkExits(position, price);
                if (wasClosed) {
                    this.portfolioEngine.closePosition(position);
                }
            }

            // 2. Update Unrealized PnL (Manually here since PortfolioEngine.updatePrice is deprecated in favor of snapshot)
            // We iterate openPositions again to calculate PnL for the View State
            // (Note: This mutates the snapshot objects which is fine for the view)
            const multiplier = symbol.length >= 6 ? 100000 : 1; // Simplistic duplication of contract size logic

            for (const position of openPositions) {
                const diff = position.type === 'BUY'
                    ? price.close - position.entryPrice
                    : position.entryPrice - price.close;
                position.pnl = diff * position.quantity * multiplier;
            }

            // 3. Process Pending Orders (Fills)
            const results = this.orderEngine.processPriceUpdate(symbol, price, this.pendingOrders);

            for (const result of results) {
                if (result.status === TradeStatus.OPEN) {
                    this.portfolioEngine.addPosition(result);
                } else if (result.status === TradeStatus.CLOSED) {
                    // Atomic fill-then-close (e.g. SL hit on same candle)
                    this.portfolioEngine.addPosition(result);
                    this.portfolioEngine.closePosition(result);
                }

                const orderId = result.id.replace('t_', '');
                this.pendingOrders = this.pendingOrders.filter(o => o.id !== orderId);
            }
        }
    }

    getPrice(symbol: string, time: number): EnginePrice | null {
        return this.marketEngine.getPrice(symbol, time);
    }

    getVisibleData(symbol: string, timeframe: Timeframe, time: number): Candle[] {
        return this.marketEngine.getVisibleHistory(symbol, timeframe, time);
    }

    getBoundaries(symbol: string): { first: number | null, latest: number | null } {
        return {
            first: this.marketEngine.getFirstAvailableTime(symbol),
            latest: this.marketEngine.getLatestAvailableTime(symbol)
        };
    }

    getDataIndex(symbol: string, timeframe: Timeframe, time: number): number {
        return this.marketEngine.getDataIndex(symbol, timeframe, time);
    }

    getDataLength(symbol: string, timeframe: Timeframe): number {
        return this.marketEngine.getDataLength(symbol, timeframe);
    }

    getCandleAt(symbol: string, timeframe: Timeframe, index: number): Candle | null {
        return this.marketEngine.getCandleByIndex(symbol, timeframe, index);
    }

    getAllData(symbol: string, timeframe: Timeframe): Candle[] {
        return this.marketEngine.getAllData(symbol, timeframe);
    }

    /**
     * Determines the most efficient update strategy for the chart.
     * Severing the "Triple State" by moving decision logic to the Core.
     */
    getChartInstruction(
        symbol: string,
        timeframe: Timeframe,
        prevLastTime: number,
        prevLength: number,
        forceUpdate: boolean = false,
        viewState?: ChartViewState,
        settings?: ChartSettings
    ): { type: 'SET' | 'UPDATE' | 'NONE', data?: any, viewport?: { from: number, to: number } } {
        const currentLength = this.marketEngine.getDataLength(symbol, timeframe);

        if (forceUpdate) {
            const candles = this.marketEngine.getVisibleHistory(symbol, timeframe, this.timeEngine.getTime());
            return { type: 'SET', data: candles };
        }

        if (currentLength === 0) return { type: 'NONE' };

        const candles = this.marketEngine.getVisibleHistory(symbol, timeframe, this.timeEngine.getTime());
        const lastCandle = candles[candles.length - 1];

        if (!lastCandle) return { type: 'NONE' };

        const isBackwardsJump = lastCandle.time < prevLastTime;
        const isMajorChange = Math.abs(candles.length - prevLength) > 1;

        if (isBackwardsJump || isMajorChange) {
            let viewport: { from: number, to: number } | undefined;

            if (settings && viewState) {
                const { fromIdx, toIdx } = this.calculateViewport(settings, viewState, candles, lastCandle.time, symbol, timeframe);
                viewport = { from: fromIdx, to: toIdx };
            }

            return { type: 'SET', data: candles, viewport };
        }

        if (lastCandle.time >= prevLastTime) {
            return { type: 'UPDATE', data: lastCandle };
        }

        return { type: 'NONE' };
    }

    private calculateViewport(
        settings: ChartSettings,
        viewState: ChartViewState,
        candles: Candle[],
        lastTime: number,
        symbol: string,
        timeframe: Timeframe
    ): { fromIdx: number, toIdx: number } {
        let fromIdx = 0;
        let toIdx = candles.length - 1;

        if (settings.timeframeStrategy === 'maintain-range' && viewState.timeRange) {
            const f = this.marketEngine.getDataIndex(symbol, timeframe, viewState.timeRange.from);
            const t = this.marketEngine.getDataIndex(symbol, timeframe, viewState.timeRange.to);
            if (f !== -1 && t !== -1) {
                fromIdx = f;
                toIdx = t;
            }
        } else if (settings.timeframeStrategy === 'maintain-count' && viewState.logicalRange && viewState.timeRange) {
            const width = viewState.logicalRange.to - viewState.logicalRange.from;
            let anchorTime = lastTime;

            if (settings.anchorPoint === 'center') anchorTime = (viewState.timeRange.from + viewState.timeRange.to) / 2;
            else if (settings.anchorPoint === 'left') anchorTime = viewState.timeRange.from;
            else if (settings.anchorPoint === 'right') anchorTime = viewState.timeRange.to;

            const anchorIdx = this.marketEngine.getDataIndex(symbol, timeframe, anchorTime);
            if (anchorIdx !== -1) {
                const count = Math.max(10, width);
                if (settings.anchorPoint === 'right') {
                    toIdx = anchorIdx;
                    fromIdx = anchorIdx - count;
                } else if (settings.anchorPoint === 'left') {
                    fromIdx = anchorIdx;
                    toIdx = anchorIdx + count;
                } else {
                    fromIdx = anchorIdx - Math.floor(count / 2);
                    toIdx = anchorIdx + Math.ceil(count / 2);
                }
            }
        }
        return { fromIdx, toIdx };
    }

    getState(): EngineState {
        const currentTime = this.timeEngine.getTime();
        const portfolioSnapshot = this.portfolioEngine.getSnapshot(currentTime);

        // Calculate PnL for the snapshot (since getSnapshot resets PnL to 0)
        // This ensures the UI sees the correct Unrealized PnL immediately
        for (const pos of portfolioSnapshot.positions) {
            const price = this.marketEngine.getPrice(pos.symbol, currentTime);
            if (price) {
                const multiplier = pos.symbol.length >= 6 ? 100000 : 1;
                const diff = pos.type === 'BUY'
                    ? price.close - pos.entryPrice
                    : pos.entryPrice - price.close;
                pos.pnl = diff * pos.quantity * multiplier;
            }
        }

        // Update Equity
        const unrealized = portfolioSnapshot.positions.reduce((sum, p) => sum + (p.pnl || 0), 0);
        portfolioSnapshot.equity = portfolioSnapshot.balance + unrealized;

        return {
            currentTime: currentTime,
            isPlaying: this.timeEngine.getIsPlaying(),
            portfolio: portfolioSnapshot,
            pendingOrders: [...this.pendingOrders],
            watchlist: [...this.watchlist],
            dataInventory: this.dataInventory.getState()
        };
    }

    /**
     * Serializes the current engine state for permanent storage.
     */
    getSerializedState(): SerializedEngineState {
        const portfolio = this.portfolioEngine.getState();

        return {
            balance: portfolio.balance,
            equity: portfolio.equity,
            initialBalance: (portfolio as any).initialBalance || portfolio.balance,
            positions: portfolio.positions || [],
            history: portfolio.history || [],
            currentLogicTime: this.timeEngine.getTime(),
            pendingOrders: [...this.pendingOrders],
            watchlist: [...this.watchlist]
        };
    }

    /**
     * Restores the engine state from storage.
     * WARNING: This is a destructive operation that resets the active session.
     */
    async restoreState(state: SerializedEngineState): Promise<void> {
        console.log('[TradingEngineCore] Restoring state...', state);

        // 1. Time Engine (Reset first to establish clock)
        this.pause();
        this.timeEngine.setTime(state.currentLogicTime);

        // 2. Portfolio Engine
        this.portfolioEngine.setState({
            balance: state.balance,
            equity: state.equity,
            positions: state.positions,
            history: state.history
        });

        // 3. Order Engine & Internal State
        this.pendingOrders = state.pendingOrders || [];
        this.watchlist = state.watchlist || [];

        // 4. Force Hydration for the restored watchlist
        // We don't await this strictly to block UI, but good to ensure data is there.
        // We will notify subscribers immediately though.
        await this.initialize(this.watchlist, '1h'); // Re-hydrate

        this.notifySubscribers();
        console.log('[TradingEngineCore] State restored.');
    }
}
