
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

export class TradingEngineCore {
    private timeEngine: TimeEngine;
    private marketEngine: MarketEngine;
    private orderEngine: OrderEngine;
    private portfolioEngine: PortfolioEngine;
    public dataInventory: DataInventoryEngine;
    public maintenance: MaintenanceEngine;
    public syncManager: SyncManager;

    private pendingOrders: Order[] = [];
    private watchlist: string[] = [];
    private hydratedSymbols: Set<string> = new Set();
    public db: AraDatabase;
    private subscribers: ((state: EngineState) => void)[] = [];

    constructor(
        marketEngine: MarketEngine,
        orderEngine: OrderEngine,
        portfolioEngine: PortfolioEngine,
        dataInventoryEngine: DataInventoryEngine,
        maintenanceEngine: MaintenanceEngine,
        timeEngine: TimeEngine,
        db: AraDatabase,
        syncManager: SyncManager
    ) {
        this.marketEngine = marketEngine;
        this.orderEngine = orderEngine;
        this.portfolioEngine = portfolioEngine;
        this.dataInventory = dataInventoryEngine;
        this.maintenance = maintenanceEngine;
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

    setSpeed(speed: number): void {
        this.timeEngine.setSpeed(speed);
        this.notifySubscribers();
    }

    loadData(symbol: string, timeframe: Timeframe, candles: Candle[]): void {
        this.marketEngine.loadData(symbol, timeframe, candles);
        if (!this.watchlist.includes(symbol)) {
            this.watchlist.push(symbol);
        }
        this.notifySubscribers();
    }

    async hydrate(symbol: string, timeframe: Timeframe): Promise<void> {
        const candles = await this.db.getCandles(symbol, timeframe);
        this.loadData(symbol, timeframe, candles);
    }

    /**
     * Initializes the engine with all available timeframes for the watchlist.
     * Implements cascading hydration to support random-time seeks with intra-candle building.
     */
    async initialize(watchlist: string[], currentTf: Timeframe): Promise<void> {
        const tfs: Timeframe[] = ['1m', '5m', '15m', '30m', '1h', '4h', '1d'];

        // Hydrate all timeframes for all symbols in the watchlist IF they are not already hydrated
        await Promise.all(watchlist.map(async (symbol) => {
            if (this.hydratedSymbols.has(symbol)) return;

            await Promise.all(tfs.map(tf => this.hydrate(symbol, tf)));
            this.hydratedSymbols.add(symbol);
        }));

        // Set the watchlist only AFTER hydration to prevent "No Data" flashing
        this.watchlist = Array.from(new Set([...this.watchlist, ...watchlist]));

        if (watchlist.length > 0) {
            const symbol = watchlist[0];
            this.setMasterSymbol(symbol);

            // GUEST MODE / INITIALIZATION FIX:
            // If the engine time is currently 0 (cold start), align it to the 
            // latest available market data for the master symbol.
            if (this.timeEngine.getTime() === 0) {
                const latest = this.marketEngine.getLatestAvailableTime(symbol);
                if (latest) {
                    console.log(`[TradingEngineCore] Initializing Guest clock to ${latest}`);
                    this.timeEngine.setTime(latest);
                }
            }
        }
    }

    setMasterSymbol(symbol: string): void {
        this.marketEngine.setMasterSymbol(symbol);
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
            const nextTime = this.marketEngine.getNextValidTime(this.timeEngine.getTime());
            if (nextTime !== null) {
                const delta = nextTime - this.timeEngine.getTime();
                this.timeEngine.tick(delta);
            } else {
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
