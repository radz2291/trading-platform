
import { renderHook, act } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { useTradeVisuals } from '../../components/hooks/useTradeVisuals';
import { TradingEngineCore } from '../../services/engine/TradingEngineCore';
import { DataInventoryEngine } from '../../services/engine/DataInventoryEngine';
import { SyncManager } from '../../services/SyncManager';

// --- INLINE MOCKS ---
class MockMarketEngine {
    loadData = vi.fn();
    setMasterSymbol = vi.fn();
}
class MockOrderEngine {
    getPendingOrders = vi.fn().mockReturnValue([]);
}
class MockPortfolioEngine {
    getState = vi.fn().mockReturnValue({ positions: [], history: [] });
}
class MockTimeEngine {
    onTick = vi.fn();
    getTime = vi.fn().mockReturnValue(1000);
    play = vi.fn();
    pause = vi.fn();
    setSpeed = vi.fn();
    isPlaying = false;
}
class MockDatabase {
    getGlobalStats = vi.fn();
    getSymbolStats = vi.fn();
    getCandles = vi.fn();
}

// Mock dependencies
const mockChart = {
    timeScale: () => ({
        timeToCoordinate: vi.fn().mockReturnValue(100),
        subscribeVisibleTimeRangeChange: vi.fn(),
        subscribeVisibleLogicalRangeChange: vi.fn(),
        unsubscribeVisibleTimeRangeChange: vi.fn(),
        unsubscribeVisibleLogicalRangeChange: vi.fn()
    }),
    priceScale: () => ({
        priceToCoordinate: vi.fn().mockReturnValue(100)
    })
};

const mockSeries = {
    setMarkers: vi.fn(),
    createPriceLine: vi.fn().mockReturnValue({
        applyOptions: vi.fn(),
    }),
    removePriceLine: vi.fn(),
    priceToCoordinate: vi.fn().mockReturnValue(100)
};

const mockCanvas = {
    getContext: vi.fn().mockReturnValue({
        clearRect: vi.fn(),
        beginPath: vi.fn(),
        moveTo: vi.fn(),
        lineTo: vi.fn(),
        stroke: vi.fn(),
        setLineDash: vi.fn(),
    }),
    width: 0,
    height: 0
};

describe('Regression Fixes Verification', () => {
    let core: TradingEngineCore;
    let dataInventory: DataInventoryEngine;

    beforeEach(() => {
        // Stub rAF
        vi.stubGlobal('requestAnimationFrame', (fn: any) => fn());

        const market = new MockMarketEngine();
        const order = new MockOrderEngine();
        const portfolio = new MockPortfolioEngine();
        const time = new MockTimeEngine();
        const db = new MockDatabase();
        const sync = new SyncManager(market as any, db as any);
        const maintenance = {} as any;
        dataInventory = new DataInventoryEngine(sync, {} as any);

        core = new TradingEngineCore(market as any, order as any, portfolio as any, dataInventory, maintenance, time as any, db as any, sync);
    });

    it('should draw SL/TP AND Entry Price lines for active positions', () => {
        renderHook(() => useTradeVisuals({
            core,
            chartRef: { current: mockChart } as any,
            seriesRef: { current: mockSeries } as any,
            canvasRef: { current: mockCanvas } as any,
            chartContainerRef: { current: { clientWidth: 100, clientHeight: 100 } } as any,
            symbol: 'BTC',
            isChartReady: true
        }));

        act(() => {
            const callback = core['subscribers'][0];
            if (callback) {
                callback({
                    portfolio: {
                        positions: [{
                            id: 'pos1',
                            symbol: 'BTC',
                            type: 'BUY',
                            entryPrice: 50000,
                            entryTime: 1000,
                            quantity: 1,
                            stopLoss: 49000,
                            takeProfit: 52000,
                            status: 'OPEN',
                            pnl: 0
                        }],
                        history: []
                    },
                    currentTime: 1000,
                    pendingOrders: [],
                    watchlist: [],
                    dataInventory: { watchlist: [], availableAssets: [], syncState: {} as any },
                    isPlaying: false
                } as any);
            }
        });

        // Expect 3 lines: Entry, SL, TP
        expect(mockSeries.createPriceLine).toHaveBeenCalledTimes(3);

        // Check Entry Line existence
        expect(mockSeries.createPriceLine).toHaveBeenCalledWith(expect.objectContaining({
            price: 50000,
            title: 'AVG 50000',
            color: '#FF9800'
        }));
    });

    it('should draw lines for Pending Orders', () => {
        renderHook(() => useTradeVisuals({
            core,
            chartRef: { current: mockChart } as any,
            seriesRef: { current: mockSeries } as any,
            canvasRef: { current: mockCanvas } as any,
            chartContainerRef: { current: { clientWidth: 100, clientHeight: 100 } } as any,
            symbol: 'BTC',
            isChartReady: true
        }));

        act(() => {
            const callback = core['subscribers'][0];
            if (callback) {
                callback({
                    portfolio: { positions: [], history: [] },
                    currentTime: 1000,
                    pendingOrders: [{
                        id: 'ord1',
                        symbol: 'BTC',
                        type: 'LIMIT',
                        side: 'BUY',
                        quantity: 1,
                        price: 48000
                    }],
                    watchlist: [],
                    dataInventory: { watchlist: [], availableAssets: [], syncState: {} as any },
                    isPlaying: false
                } as any);
            }
        });

        // Expect 1 line for pending order
        expect(mockSeries.createPriceLine).toHaveBeenCalledTimes(1);
        expect(mockSeries.createPriceLine).toHaveBeenCalledWith(expect.objectContaining({
            price: 48000,
            title: 'LIMIT @ 48000',
            color: '#26A69A', // Green for BUY
            lineStyle: 2
        }));
    });
});
