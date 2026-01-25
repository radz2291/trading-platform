
import { describe, it, expect, beforeEach } from 'vitest';
import { PortfolioEngine } from '../../services/engine/PortfolioEngine';
import { Trade, TradeStatus, TradeType } from '../../types';

describe('PortfolioEngine', () => {
    let engine: PortfolioEngine;

    beforeEach(() => {
        engine = new PortfolioEngine(10000); // 10k starting balance
    });

    it('should initialize with starting balance', () => {
        const state = engine.getState();
        expect(state.balance).toBe(10000);
        expect(state.equity).toBe(10000);
    });

    it('should update unrealized PnL and equity when price moves', () => {
        const trade: Trade = {
            id: 't1',
            symbol: 'BTC',
            type: TradeType.BUY,
            entryPrice: 50000,
            quantity: 0.1,
            entryTime: 1000,
            status: TradeStatus.OPEN,
            pnl: 0
        };

        engine.addPosition(trade);

        // Price moves to 51000. PnL = (51000 - 50000) * 0.1 = 100
        engine.updatePrice('BTC', 51000);

        const state = engine.getState();
        expect(state.equity).toBe(10100);
        expect(state.positions[0].pnl).toBe(100);
    });

    it('should realize PnL and update balance when position closes', () => {
        const trade: Trade = {
            id: 't2',
            symbol: 'BTC',
            type: TradeType.BUY,
            entryPrice: 50000,
            quantity: 0.1,
            entryTime: 1000,
            status: TradeStatus.OPEN,
            pnl: 0
        };

        engine.addPosition(trade);
        engine.updatePrice('BTC', 51000);

        // Close position
        trade.status = TradeStatus.CLOSED;
        trade.exitPrice = 51000;
        engine.closePosition(trade);

        const state = engine.getState();
        expect(state.balance).toBe(10100);
        expect(state.equity).toBe(10100);
        expect(state.positions.length).toBe(0);
    });
});
