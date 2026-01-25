
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { TradingEngineCore } from '../../services/engine/TradingEngineCore';
import { MarketEngine } from '../../services/engine/MarketEngine';
import { OrderEngine, Side, OrderType } from '../../services/engine/OrderEngine';
import { PortfolioEngine } from '../../services/engine/PortfolioEngine';
import { TimeEngine } from '../../services/engine/TimeEngine';
import { Candle } from '../../types';
import fs from 'fs';

const c = (time: number, close: number): Candle => ({
    time, open: close, high: close + 5, low: close - 5, close, volume: 100
});

const log = (msg: string) => fs.appendFileSync('debug_test.log', msg + '\n');

describe('TradingEngineCore Integration DEBUG', () => {
    let engine: TradingEngineCore;


    beforeEach(() => {
        if (fs.existsSync('debug_test.log')) fs.unlinkSync('debug_test.log');
        const marketEngine = new MarketEngine();
        const orderEngine = new OrderEngine();
        const portfolioEngine = new PortfolioEngine(10000);
        const dataInventoryEngine = { getState: vi.fn() } as any;
        const syncManager = { getState: vi.fn() } as any;
        const maintenanceEngine = {} as any;
        const timeEngine = new TimeEngine();
        const db = { getCandles: vi.fn().mockResolvedValue([]) } as any;

        engine = new TradingEngineCore(
            marketEngine,
            orderEngine,
            portfolioEngine,
            dataInventoryEngine,
            maintenanceEngine,
            timeEngine,
            db,
            syncManager
        );
        engine.loadData('BTC', '1m', [c(1000, 50000), c(1001, 51000), c(1002, 49000)]);
        engine.setMasterSymbol('BTC');
    });

    it('should fill a market order and update PnL on subsequent ticks', () => {
        engine.tick(1000);
        engine.placeOrder({ id: 'o1', symbol: 'BTC', type: OrderType.MARKET, side: Side.BUY, quantity: 1 });
        engine.tick();
        let state = engine.getState();
        log(`Test 1 - Tick 1001: Positions: ${state.portfolio.positions.length}`);

        engine.tick();
        state = engine.getState();
        log(`Test 1 - Tick 1002: Positions: ${state.portfolio.positions.length}, PnL: ${state.portfolio.positions[0].pnl}`);
    });

    it('should handle bracket SL in the same tick if price jumps', () => {
        engine.tick(1000);
        engine.tick(); // T=1001
        engine.placeOrder({
            id: 'o2',
            symbol: 'BTC',
            type: OrderType.MARKET, side: Side.BUY, quantity: 1,
            stopLoss: 50500
        });

        log('Test 2 - Ticking 1002...');
        engine.tick();
        const state = engine.getState();
        log(`Test 2 - Final: Positions: ${state.portfolio.positions.length}, Balance: ${state.portfolio.balance}`);

        expect(state.portfolio.positions.length).toBe(0);
    });


    it('should fill a limit order on a sub-tick within a larger timeframe window', () => {

        engine = new TradingEngineCore(
            new MarketEngine(),
            new OrderEngine(),
            new PortfolioEngine(10000),
            { getState: vi.fn().mockReturnValue({ watchlist: [], availableAssets: [] }) } as any,
            {} as any,
            new TimeEngine(),
            { getCandles: vi.fn().mockResolvedValue([]) } as any,
            { getState: vi.fn().mockReturnValue({ status: 'idle' }) } as any
        );
        const tBase = 1700006400; // Aligned
        const c15: Candle = { time: tBase, open: 100, high: 110, low: 90, close: 105 };
        const c5_1: Candle = { time: tBase, open: 100, high: 102, low: 98, close: 101 };
        const c5_2: Candle = { time: tBase + 300, open: 101, high: 105, low: 90, close: 95 }; // Hit Low at 90 (T=300)

        engine.loadData('BTC', '15m', [c15]);
        engine.loadData('BTC', '5m', [c5_1, c5_2]);
        engine.setMasterSymbol('BTC');

        // Place Buy Limit at 92
        engine.placeOrder({
            id: 'limit1', symbol: 'BTC', type: OrderType.LIMIT, side: Side.BUY,
            quantity: 1, price: 92
        });

        engine.tick(tBase); // Start
        expect(engine.getState().portfolio.positions.length).toBe(0);

        engine.tick(); // Should jump to tBase + 300 (the next available 5m tick)
        const state = engine.getState();
        expect(state.currentTime).toBe(tBase + 300);
        expect(state.portfolio.positions.length).toBe(1);
        expect(state.portfolio.positions[0].entryPrice).toBe(92);
        log(`Intra-candle Fill: Time: ${state.currentTime}, Positions: ${state.portfolio.positions.length}`);
    });
});
