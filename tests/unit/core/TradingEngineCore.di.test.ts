
import { vi, describe, it, expect, beforeEach } from 'vitest';
import { TradingEngineCore } from '../../../services/engine/TradingEngineCore';

describe('TradingEngineCore Dependency Injection', () => {
    let mockMarketEngine: any;
    let mockOrderEngine: any;
    let mockPortfolioEngine: any;
    let mockDataInventoryEngine: any;
    let mockMaintenanceEngine: any;
    let mockTimeEngine: any;
    let mockDb: any;
    let mockSyncManager: any;

    beforeEach(() => {
        mockMarketEngine = { loadData: vi.fn(), setMasterSymbol: vi.fn() };
        mockOrderEngine = { processPriceUpdate: vi.fn().mockReturnValue([]), checkExits: vi.fn() };
        mockPortfolioEngine = { getState: vi.fn().mockReturnValue({ positions: [] }), updatePrice: vi.fn() };
        mockDataInventoryEngine = { getState: vi.fn() };
        mockMaintenanceEngine = {};
        mockTimeEngine = { onTick: vi.fn(), getTime: vi.fn().mockReturnValue(0), getIsPlaying: vi.fn() };
        mockDb = { getCandles: vi.fn().mockResolvedValue([]) };
        mockSyncManager = { getState: vi.fn() };
    });

    it('should accept dependencies in constructor and correctly assign them', () => {
        const core = new TradingEngineCore(
            mockMarketEngine,
            mockOrderEngine,
            mockPortfolioEngine,
            mockDataInventoryEngine,
            mockMaintenanceEngine,
            mockTimeEngine,
            mockDb,
            mockSyncManager
        );

        expect(core).toBeInstanceOf(TradingEngineCore);

        // Example interaction to verify assignment
        core.loadData('BTC-USD', '1m', []);
        expect(mockMarketEngine.loadData).toHaveBeenCalledWith('BTC-USD', '1m', []);
    });
});
