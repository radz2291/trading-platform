import { vi } from 'vitest';

export class MockMarketEngine {
    loadData = vi.fn();
    setMasterSymbol = vi.fn();
}
export class MockOrderEngine {
    getPendingOrders = vi.fn().mockReturnValue([]);
}
export class MockPortfolioEngine {
    getState = vi.fn().mockReturnValue({ positions: [], history: [] });
}
export class MockTimeEngine {
    onTick = vi.fn();
    getTime = vi.fn().mockReturnValue(1000);
    play = vi.fn();
    pause = vi.fn();
    setSpeed = vi.fn();
    isPlaying = false;
}
export class MockDatabase {
    getGlobalStats = vi.fn();
    getSymbolStats = vi.fn();
    getCandles = vi.fn();
}
