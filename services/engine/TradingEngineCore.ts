
import { TimeEngine } from './TimeEngine';
import { MarketEngine, EnginePrice } from './MarketEngine';
import { OrderEngine, Order } from './OrderEngine';
import { PortfolioEngine, PortfolioState } from './PortfolioEngine';
import { DataInventoryEngine, DataInventoryState } from './DataInventoryEngine';
import { Candle, Trade, TradeStatus, Timeframe } from '../../types';
import { db } from '../DatabaseService';

export interface EngineState {
    currentTime: number;
    isPlaying: boolean;
    portfolio: PortfolioState;
    watchlist: string[];
    dataInventory: DataInventoryState;
}

export class TradingEngineCore {
    private timeEngine: TimeEngine;
    private marketEngine: MarketEngine;
    private orderEngine: OrderEngine;
    private portfolioEngine: PortfolioEngine;
    public dataInventory: DataInventoryEngine;

    private pendingOrders: Order[] = [];
    private watchlist: string[] = [];
    private hydratedSymbols: Set<string> = new Set();
    private subscribers: ((state: EngineState) => void)[] = [];

    constructor(
        marketEngine: MarketEngine,
        orderEngine: OrderEngine,
        portfolioEngine: PortfolioEngine,
        dataInventoryEngine: DataInventoryEngine = new DataInventoryEngine(),
        timeEngine: TimeEngine = new TimeEngine()
    ) {
        this.marketEngine = marketEngine;
        this.orderEngine = orderEngine;
        this.portfolioEngine = portfolioEngine;
        this.dataInventory = dataInventoryEngine;
        this.timeEngine = timeEngine;

        // Bind heartbeat to tick
        this.timeEngine.onTick(() => this.tick());
    }

    subscribe(callback: (state: EngineState) => void): () => void {
        this.subscribers.push(callback);
        // Immediate notification of current state
        callback(this.getState());
        return () => {
            this.subscribers = this.subscribers.filter(s => s !== callback);
        };
    }

    private notifySubscribers(): void {
        const state = this.getState();
        for (const subscriber of this.subscribers) {
            subscriber(state);
        }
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
        const candles = await db.getCandles(symbol, timeframe);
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
            this.setMasterSymbol(watchlist[0]);
        }
    }

    setMasterSymbol(symbol: string): void {
        this.marketEngine.setMasterSymbol(symbol);
        this.notifySubscribers();
    }

    placeOrder(order: Order): void {
        this.pendingOrders.push(order);
        this.notifySubscribers();
    }

    tick(forceTime?: number): void {
        if (forceTime !== undefined) {
            const delta = forceTime - this.timeEngine.getTime();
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

        const currentTime = this.timeEngine.getTime();

        for (const symbol of this.watchlist) {
            const price = this.marketEngine.getPrice(symbol, currentTime);
            if (!price) continue;

            const state = this.portfolioEngine.getState();
            const openPositions = state.positions.filter(p => p.symbol === symbol);

            for (const position of openPositions) {
                const wasClosed = this.orderEngine.checkExits(position, price);
                if (wasClosed) {
                    this.portfolioEngine.closePosition(position);
                }
            }

            this.portfolioEngine.updatePrice(symbol, price.close);

            const results = this.orderEngine.processPriceUpdate(symbol, price, this.pendingOrders);

            for (const result of results) {
                if (result.status === TradeStatus.OPEN) {
                    this.portfolioEngine.addPosition(result);
                } else if (result.status === TradeStatus.CLOSED) {
                    this.portfolioEngine.addPosition(result);
                    this.portfolioEngine.closePosition(result);
                }

                const orderId = result.id.replace('t_', '');
                this.pendingOrders = this.pendingOrders.filter(o => o.id !== orderId);
            }
        }

        this.notifySubscribers();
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
        forceUpdate: boolean = false
    ): { type: 'SET' | 'UPDATE' | 'NONE', data?: any } {
        const currentLength = this.marketEngine.getDataLength(symbol, timeframe);

        // If forceUpdate is true, we ALWAYS return SET, even if empty.
        // This fixes the case where we switch to a timeframe with no data.
        if (forceUpdate) {
            const candles = this.marketEngine.getVisibleHistory(symbol, timeframe, this.timeEngine.getTime());
            return { type: 'SET', data: candles };
        }

        // If empty and not forced, nothing to do
        if (currentLength === 0) return { type: 'NONE' };

        // If major mismatch in length (e.g. data loaded, or switch symbol/tf which usually resets length refs to 0 externally first)
        // OR if jump backwards detected (reset) -> SET
        const candles = this.marketEngine.getVisibleHistory(symbol, timeframe, this.timeEngine.getTime());
        const lastCandle = candles[candles.length - 1];

        if (!lastCandle) {
            // Should have been caught by currentLength check, but safety first.
            // If we have length but no last candle? integrity issue, or just return NONE.
            return { type: 'NONE' };
        }

        const isBackwardsJump = lastCandle.time < prevLastTime;
        const isMajorChange = Math.abs(candles.length - prevLength) > 1;

        if (isBackwardsJump || isMajorChange) {
            return { type: 'SET', data: candles };
        }

        // Intra-bar update or New Candle (Incremental)
        // Check if we have a valid update
        if (lastCandle.time >= prevLastTime) {
            return { type: 'UPDATE', data: lastCandle };
        }

        return { type: 'NONE' };
    }

    getState(): EngineState {
        return {
            currentTime: this.timeEngine.getTime(),
            isPlaying: this.timeEngine.getIsPlaying(),
            portfolio: this.portfolioEngine.getState(),
            watchlist: [...this.watchlist],
            dataInventory: this.dataInventory.getState()
        };
    }
}
