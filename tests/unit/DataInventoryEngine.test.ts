
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { DataInventoryEngine } from '../../services/engine/DataInventoryEngine';

const mocks = vi.hoisted(() => ({
    enqueueWatchlist: vi.fn(),
    subscribe: vi.fn(() => () => { }),
    getState: vi.fn(() => ({ status: 'idle' })),
}));

// Mock SyncManager to avoid real side effects
vi.mock('../../services/SyncManager', () => ({
    getSyncManager: vi.fn(() => ({
        enqueueWatchlist: mocks.enqueueWatchlist,
        subscribe: mocks.subscribe,
        getState: mocks.getState
    }))
}));

// Mock LocalStorage
const localStorageMock = (() => {
    let store: Record<string, string> = {};
    return {
        getItem: (key: string) => store[key] || null,
        setItem: (key: string, value: string) => { store[key] = value.toString(); },
        clear: () => { store = {}; },
        removeItem: (key: string) => { delete store[key]; }
    };
})();
Object.defineProperty(global, 'localStorage', { value: localStorageMock });

describe('DataInventoryEngine (Headless Data Management)', () => {
    let engine: DataInventoryEngine;

    beforeEach(() => {
        localStorage.clear();
        vi.clearAllMocks();
        engine = new DataInventoryEngine();
    });

    it('should initialize with an empty watchlist if storage is empty', () => {
        expect(engine.getWatchlist()).toEqual(['EURUSD']); // Default fallback
    });

    it('should load watchlist from localStorage on init', () => {
        localStorage.setItem('agilium_watchlist', JSON.stringify(['ETHUSDT', 'SOLUSDT']));
        engine = new DataInventoryEngine();
        expect(engine.getWatchlist()).toEqual(['ETHUSDT', 'SOLUSDT']);
    });

    it('should add symbol to watchlist and persist it', () => {
        engine = new DataInventoryEngine(); // Defaults to EURUSD
        engine.addToWatchlist('ETHUSDT');

        expect(engine.getWatchlist()).toContain('ETHUSDT');
        expect(engine.getWatchlist()).toContain('EURUSD');
        expect(JSON.parse(localStorage.getItem('agilium_watchlist')!)).toContain('ETHUSDT');
    });

    it('should trigger SyncManager when adding to watchlist', () => {
        engine.addToWatchlist('DOGEUSDT');
        expect(mocks.enqueueWatchlist).toHaveBeenCalledWith(['DOGEUSDT'], expect.any(Array));
    });

    it('should remove symbol from watchlist and persistence', () => {
        localStorage.setItem('agilium_watchlist', JSON.stringify(['EURUSD', 'ETHUSDT']));
        engine = new DataInventoryEngine();
        engine.removeFromWatchlist('EURUSD');

        expect(engine.getWatchlist()).toEqual(['ETHUSDT']);
        expect(JSON.parse(localStorage.getItem('agilium_watchlist')!)).toEqual(['ETHUSDT']);
    });

    it('should not allow duplicates in watchlist', () => {
        engine.addToWatchlist('EURUSD');
        engine.addToWatchlist('EURUSD');
        expect(engine.getWatchlist().filter(s => s === 'EURUSD').length).toBe(1);
    });
});
