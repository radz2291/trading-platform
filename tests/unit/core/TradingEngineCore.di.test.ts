import { vi, describe, it, expect, beforeEach, Mocked } from 'vitest';
import { TradingEngineCore } from '../../../services/engine/TradingEngineCore';
import { MarketEngine } from '../../../services/engine/MarketEngine';
import { OrderEngine } from '../../../services/engine/OrderEngine';
import { PortfolioEngine } from '../../../services/engine/PortfolioEngine';
import { DataInventoryEngine } from '../../../services/engine/DataInventoryEngine';
import { TimeEngine } from '../../../services/engine/TimeEngine';

// Mock the sub-engines
vi.mock('../../../services/engine/MarketEngine');
vi.mock('../../../services/engine/OrderEngine');
vi.mock('../../../services/engine/PortfolioEngine');
vi.mock('../../../services/engine/DataInventoryEngine');
vi.mock('../../../services/engine/TimeEngine');

describe('TradingEngineCore Dependency Injection', () => {
    let mockMarketEngine: Mocked<MarketEngine>;
    let mockOrderEngine: Mocked<OrderEngine>;
    let mockPortfolioEngine: Mocked<PortfolioEngine>;
    let mockDataInventoryEngine: Mocked<DataInventoryEngine>;
    let mockTimeEngine: Mocked<TimeEngine>;

    beforeEach(() => {
        mockMarketEngine = new MarketEngine() as Mocked<MarketEngine>;
        mockOrderEngine = new OrderEngine() as Mocked<OrderEngine>;
        mockPortfolioEngine = new PortfolioEngine(10000) as Mocked<PortfolioEngine>;
        mockDataInventoryEngine = new DataInventoryEngine() as Mocked<DataInventoryEngine>;
        mockTimeEngine = new TimeEngine() as Mocked<TimeEngine>;
    });

    it('should accept dependencies in constructor', () => {
        // @ts-ignore - Intentionally ignoring the type error because we are TDDing the constructor change
        // Ideally we would want this to be valid TS, but since we haven't changed the class yet, TS will complain.
        // We will assert that the properties are correctly set.

        // This is the API we WANT:
        const core = new TradingEngineCore(
            mockMarketEngine,
            mockOrderEngine,
            mockPortfolioEngine,
            mockDataInventoryEngine,
            mockTimeEngine
        );

        expect(core).toBeInstanceOf(TradingEngineCore);
        // We expect these private/public properties to be what we passed in
        // Validating by checking if methods call the mock

        // Example interaction
        core.loadData('BTC-USD', '1m', []);
        expect(mockMarketEngine.loadData).toHaveBeenCalledWith('BTC-USD', '1m', []);
    });
});
