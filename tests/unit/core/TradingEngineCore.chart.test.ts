
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { TradingEngineCore } from '../../../services/engine/TradingEngineCore';
import { MarketEngine } from '../../../services/engine/MarketEngine';
import { OrderEngine } from '../../../services/engine/OrderEngine';
import { PortfolioEngine } from '../../../services/engine/PortfolioEngine';
import { Timeframe, Candle } from '../../../types';

import { ChartSettings } from '../../../services/SettingsService';
import { DEFAULT_CHART_SETTINGS } from '../../../config/defaults';

// Mock dependencies
vi.mock('../../../services/engine/MarketEngine');
vi.mock('../../../services/engine/OrderEngine');
vi.mock('../../../services/engine/PortfolioEngine');

describe('TradingEngineCore Chart Instructions', () => {
    let core: TradingEngineCore;
    let mockMarketEngine: any;

    beforeEach(() => {
        // Setup mocks
        mockMarketEngine = {
            getDataLength: vi.fn(),
            getVisibleHistory: vi.fn(),
            getAllData: vi.fn(),
            // add other required methods if constructor calls them
            setMasterSymbol: vi.fn(),
            getDataIndex: vi.fn(), // Needed for viewport logic
        };

        const mockOrderEngine: any = {};
        const mockPortfolioEngine: any = {};
        const timeEngine: any = {
            onTick: vi.fn(),
            getTime: vi.fn().mockReturnValue(1100)
        };

        // Instantiate with mocks (using our new DI constructor)
        core = new TradingEngineCore(
            mockMarketEngine,
            mockOrderEngine,
            mockPortfolioEngine,
            {} as any, // dataInventory
            {} as any, // maintenance
            timeEngine,
            {} as any, // db
            {} as any  // syncManager
        );
    });

    it('should return SET instruction when data length is significantly different (major change)', () => {
        // Scenario: Chart has 0 candles, Engine has 100. Should SET.
        const prevLength = 0;
        const prevLastTime = 0;

        // Mock engine having 100 candles
        mockMarketEngine.getDataLength.mockReturnValue(100);
        // Ensure getVisibleHistory returns actual data so we don't crash on candles.length
        mockMarketEngine.getVisibleHistory.mockReturnValue(new Array(100).fill({ time: 100 }));

        // @ts-ignore - method not created yet
        const instruction = core.getChartInstruction('BTC', '1h', prevLastTime, prevLength);

        expect(instruction.type).toBe('SET');
    });

    it('should return UPDATE instruction when data length increases by 1 (new bar)', () => {
        // Scenario: Chart has 99 candles, Engine has 100. Last time is consistent.
        const prevLength = 99;
        const prevLastTime = 1000;

        mockMarketEngine.getDataLength.mockReturnValue(100);
        // Mock the latest candle, AND ensure length is 100 to pass isMajorChange check
        const mockCandles = new Array(99).fill({ time: 0 }); // 0..98
        mockCandles.push({ time: 1100, close: 100 }); // 99 (index 100th)
        mockMarketEngine.getVisibleHistory.mockReturnValue(mockCandles);

        // @ts-ignore
        const instruction = core.getChartInstruction('BTC', '1h', prevLastTime, prevLength);

        expect(instruction.type).toBe('UPDATE');
        expect(instruction.data).toBeDefined();
        expect(instruction.data.time).toBe(1100);
    });

    it('should return UPDATE instruction when length is same but last candle changed (intra-bar update)', () => {
        // Scenario: Chart has 100 candles, Engine has 100. 
        // But the last candle time is the same, just price updated? 
        // Actually usually for intra-bar, time is same.
        const prevLength = 100;
        const prevLastTime = 1100;

        mockMarketEngine.getDataLength.mockReturnValue(100);
        // Mock 100 candles
        const mockCandles = new Array(99).fill({ time: 0 });
        mockCandles.push({ time: 1100, close: 105 });
        mockMarketEngine.getVisibleHistory.mockReturnValue(mockCandles);

        // @ts-ignore
        const instruction = core.getChartInstruction('BTC', '1h', prevLastTime, prevLength);

        expect(instruction.type).toBe('UPDATE');
        expect(instruction.data.close).toBe(105);
    });

    it('should return SET instruction if Gap is detected (Replay jump backwards)', () => {
        // Scenario: Chart has 100 candles (up to time 5000), but Engine now reports time 1000 (reset).
        // prevLastTime = 5000. Engine last candle time = 1000.
        const prevLength = 100;
        const prevLastTime = 5000;

        mockMarketEngine.getDataLength.mockReturnValue(20);
        mockMarketEngine.getVisibleHistory.mockReturnValue([{ time: 1000, close: 50 } as Candle]);

        // @ts-ignore
        const instruction = core.getChartInstruction('BTC', '1h', prevLastTime, prevLength);

        expect(instruction.type).toBe('SET');
    });
    it('should calculate VIEWPORT when maintain-count is active (Anchor: Right)', () => {
        const prevLength = 0;
        const prevLastTime = 0;

        const settings: ChartSettings = {
            ...DEFAULT_CHART_SETTINGS,
            timeframeStrategy: 'maintain-count',
            anchorPoint: 'right'
        };

        // Pass valid viewState with logicalRange (width 10) and timeRange (to find anchor)
        const viewState = {
            logicalRange: { from: 50, to: 60 },
            timeRange: { from: 500, to: 1000 }
        };

        mockMarketEngine.getDataLength.mockReturnValue(100);
        mockMarketEngine.getVisibleHistory.mockReturnValue(new Array(100).fill({ time: 100 }));
        mockMarketEngine.getDataIndex.mockReturnValue(99);

        // @ts-ignore
        const instruction = core.getChartInstruction('BTC', '1h', prevLastTime, prevLength, false, viewState, settings);

        expect(instruction.type).toBe('SET');
        expect(instruction.viewport).toBeDefined();
        // to = 99, from = 99 - 10 = 89
        expect(instruction.viewport).toEqual({ from: 89, to: 99 });
    });

    it('should calculate VIEWPORT when maintain-range is active', () => {
        const prevLength = 0;
        const prevLastTime = 0;
        const settings: ChartSettings = {
            ...DEFAULT_CHART_SETTINGS,
            timeframeStrategy: 'maintain-range',
            anchorPoint: 'right'
        };

        const viewState = {
            timeRange: { from: 500, to: 1000 },
            logicalRange: { from: 50, to: 100 } // Width doesn't matter for maintain-range
        };

        mockMarketEngine.getDataLength.mockReturnValue(100);
        mockMarketEngine.getVisibleHistory.mockReturnValue(new Array(100).fill({ time: 100 }));

        mockMarketEngine.getDataIndex.mockImplementation((s: any, tf: any, time: number) => {
            if (time === 500) return 50;
            if (time === 1000) return 100;
            return -1;
        });

        // @ts-ignore
        const instruction = core.getChartInstruction('BTC', '1h', prevLastTime, prevLength, false, viewState, settings);

        expect(instruction.viewport).toEqual({ from: 50, to: 100 });
    });
});
