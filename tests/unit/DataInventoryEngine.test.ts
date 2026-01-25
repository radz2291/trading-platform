
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { DataInventoryEngine } from '../../services/engine/DataInventoryEngine';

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
    let mockSyncManager: any;
    let mockApiService: any;

    beforeEach(() => {
        localStorage.clear();
        mockSyncManager = {
            enqueueWatchlist: vi.fn(),
            subscribe: vi.fn(() => () => { }),
            getState: vi.fn(() => ({ status: 'idle' })),
        };
        mockApiService = {
            getSymbols: vi.fn().mockResolvedValue(['EURUSD', 'GBPUSD'])
        };
        engine = new DataInventoryEngine(mockSyncManager, mockApiService);
    });

    it('should initialize with default watchlist if storage is empty', () => {
        // DEFAULT_WATCHLIST is likely ['EURUSD'] based on previous code
        expect(engine.getWatchlist()).toContain('EURUSD');
    });

    it('should load watchlist from localStorage on init', () => {
        localStorage.setItem('agilium_watchlist', JSON.stringify(['ETHUSDT', 'SOLUSDT']));
        engine = new DataInventoryEngine(mockSyncManager, mockApiService);
        expect(engine.getWatchlist()).toEqual(['ETHUSDT', 'SOLUSDT']);
    });

    it('should add symbol to watchlist and persist it', () => {
        engine.addToWatchlist('ETHUSDT');
        expect(engine.getWatchlist()).toContain('ETHUSDT');
        expect(JSON.parse(localStorage.getItem('agilium_watchlist')!)).toContain('ETHUSDT');
    });

    it('should trigger SyncManager when adding to watchlist', () => {
        engine.addToWatchlist('DOGEUSDT');
        expect(mockSyncManager.enqueueWatchlist).toHaveBeenCalledWith(['DOGEUSDT'], expect.any(Array));
    });

    it('should remove symbol from watchlist and persistence', () => {
        localStorage.setItem('agilium_watchlist', JSON.stringify(['EURUSD', 'ETHUSDT']));
        engine = new DataInventoryEngine(mockSyncManager, mockApiService);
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
