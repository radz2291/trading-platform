import { AraDatabase } from '../DatabaseService';
import MetaApiService from '../MetaApiService';
import { SyncManager } from '../SyncManager';
import { TradingEngineCore } from './TradingEngineCore';
import { MarketEngine } from './MarketEngine';
import { OrderEngine } from './OrderEngine';
import { PortfolioEngine } from './PortfolioEngine';
import { DataInventoryEngine } from './DataInventoryEngine';
import { MaintenanceEngine } from './MaintenanceEngine';
import { TimeEngine } from './TimeEngine';
import { META_API_CONFIG } from '../../config';

import { HydrationEngine } from './HydrationEngine';

/**
 * EngineFactory assembles the dependency graph once at the application root.
 * This avoids the Service Locator pattern and allows for easy mocking in tests.
 */
export class EngineFactory {
    static createCore(): TradingEngineCore {
        // 1. Core Services
        const db = new AraDatabase();
        const metaApi = new MetaApiService(META_API_CONFIG.token, META_API_CONFIG.accountId, db);
        const syncManager = new SyncManager(metaApi);

        // 2. Sub-Engines
        const marketEngine = new MarketEngine();
        const orderEngine = new OrderEngine();
        const portfolioEngine = new PortfolioEngine(10000);
        const dataInventoryEngine = new DataInventoryEngine(syncManager, metaApi);
        const maintenanceEngine = new MaintenanceEngine(db, syncManager, marketEngine);
        const hydrationEngine = new HydrationEngine(db, dataInventoryEngine, syncManager);
        const timeEngine = new TimeEngine();

        // 3. Assemble Core
        const core = new TradingEngineCore(
            marketEngine,
            orderEngine,
            portfolioEngine,
            dataInventoryEngine,
            maintenanceEngine,
            hydrationEngine,
            timeEngine,
            db,
            syncManager
        );

        // 4. Start Engines (Post-assembly hooks)
        hydrationEngine.start();

        return core;
    }
}

