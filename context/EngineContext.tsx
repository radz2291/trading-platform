
import React, { createContext, useContext, useMemo } from 'react';
import { TradingEngineCore } from '../services/engine/TradingEngineCore';
import { MarketEngine } from '../services/engine/MarketEngine';
import { OrderEngine } from '../services/engine/OrderEngine';
import { PortfolioEngine } from '../services/engine/PortfolioEngine';
import { DataInventoryEngine } from '../services/engine/DataInventoryEngine';
import { TimeEngine } from '../services/engine/TimeEngine';

interface EngineContextType {
    core: TradingEngineCore;
}

const EngineContext = createContext<EngineContextType | undefined>(undefined);

// Instantiate dependencies
// NOTE: TimeEngine is usually internal but we can also inject it if needed, or keep it internal.
// Based on the failing test, we are injecting mockTimeEngine, so we should inject it here too.
const marketEngine = new MarketEngine();
const orderEngine = new OrderEngine();
const portfolioEngine = new PortfolioEngine(10000);
const dataInventoryEngine = new DataInventoryEngine();
const timeEngine = new TimeEngine();

// Dependency Injection
const globalCore = new TradingEngineCore(
    marketEngine,
    orderEngine,
    portfolioEngine,
    dataInventoryEngine,
    timeEngine
);

export const EngineProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {

    const value = useMemo(() => ({
        core: globalCore
    }), []);

    return <EngineContext.Provider value={value}>{children}</EngineContext.Provider>;
};

export const useEngine = () => {
    const context = useContext(EngineContext);
    if (!context) throw new Error('useEngine must be used within an EngineProvider');
    return context;
};
