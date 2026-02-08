
import React, { createContext, useContext, useMemo } from 'react';
import { TradingEngineCore } from '../services/engine/TradingEngineCore';
import { MarketEngine } from '../services/engine/MarketEngine';
import { OrderEngine } from '../services/engine/OrderEngine';
import { PortfolioEngine } from '../services/engine/PortfolioEngine';
import { DataInventoryEngine } from '../services/engine/DataInventoryEngine';
import { TimeEngine } from '../services/engine/TimeEngine';

import { EngineFactory } from '../services/engine/EngineFactory';

interface EngineContextType {
    core: TradingEngineCore;
}

const EngineContext = createContext<EngineContextType | undefined>(undefined);

// Instantiate via Factory Pattern
export const globalCore = EngineFactory.createCore();

export const EngineProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {

    const value = useMemo(() => ({
        core: globalCore
    }), []);

    // Director Mode Exposure
    if (import.meta.env.DEV) {
        (window as any).__ARA_ENGINE__ = globalCore;
    }

    return <EngineContext.Provider value={value}>{children}</EngineContext.Provider>;
};

export const useEngine = () => {
    const context = useContext(EngineContext);
    if (!context) throw new Error('useEngine must be used within an EngineProvider');
    return context;
};
