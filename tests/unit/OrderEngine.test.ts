
import { describe, it, expect, beforeEach } from 'vitest';
import { OrderEngine, Order, OrderType, Side } from '../../services/engine/OrderEngine';
import { EnginePrice } from '../../services/engine/MarketEngine';

const mockPrice = (symbol: string, price: number, time: number = 1000): EnginePrice => ({
    symbol,
    time,
    open: price,
    high: price + 1,
    low: price - 1,
    close: price,
    isStale: false
});

describe('OrderEngine', () => {
    let engine: OrderEngine;

    beforeEach(() => {
        engine = new OrderEngine();
    });

    it('should place a market order and execute immediately', () => {
        const order: Order = {
            id: '1',
            symbol: 'BTC',
            type: OrderType.MARKET,
            side: Side.BUY,
            quantity: 1
        };
        const price = mockPrice('BTC', 50000);

        const trades = engine.processPriceUpdate('BTC', price, [order]);
        expect(trades.length).toBe(1);
        expect(trades[0].entryPrice).toBe(50000);
    });

    it('should place a limit order and wait for price hit', () => {
        const limitOrder: Order = {
            id: '2',
            symbol: 'BTC',
            type: OrderType.LIMIT,
            side: Side.BUY,
            price: 49000,
            quantity: 1
        };

        // Price is 50000 - should not fill
        let trades = engine.processPriceUpdate('BTC', mockPrice('BTC', 50000), [limitOrder]);
        expect(trades.length).toBe(0);

        // Price hits 49000 - should fill
        trades = engine.processPriceUpdate('BTC', mockPrice('BTC', 49000), [limitOrder]);
        expect(trades.length).toBe(1);
        expect(trades[0].entryPrice).toBe(49000);
    });

    it('should trigger Stop Loss (SL) immediately after fill if price is past it', () => {
        // This tests atomic execution: Fill -> Check SL in same price update
        const order: Order = {
            id: '3',
            symbol: 'BTC',
            type: OrderType.MARKET,
            side: Side.BUY,
            quantity: 1,
            stopLoss: 49500
        };

        // Price drops to 49000 - should fill entry AND immediately close at SL (bridging the gap)
        const price = mockPrice('BTC', 49000);
        const trades = engine.processPriceUpdate('BTC', price, [order]);

        expect(trades.length).toBe(1);
        expect(trades[0].exitPrice).toBe(49500); // Triggered by SL
        expect(trades[0].status).toBe('CLOSED');
    });
});
