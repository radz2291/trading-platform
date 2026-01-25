
import React, { createContext, useContext, useMemo } from 'react';
import { TradingEngineCore, EngineState } from '../services/engine/TradingEngineCore';

interface EngineContextType {
    core: TradingEngineCore;
}

const EngineContext = createContext<EngineContextType | undefined>(undefined);

// Singleton instance to ensure only one engine exists per app session
const globalCore = new TradingEngineCore();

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
