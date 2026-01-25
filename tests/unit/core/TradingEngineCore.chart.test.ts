
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { TradingEngineCore } from '../../../services/engine/TradingEngineCore';
import { MarketEngine } from '../../../services/engine/MarketEngine';
import { OrderEngine } from '../../../services/engine/OrderEngine';
import { PortfolioEngine } from '../../../services/engine/PortfolioEngine';
import { Timeframe, Candle } from '../../../types';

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
            {} as any,
            timeEngine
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
});
