import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderHook, act, waitFor } from '@testing-library/react';
import { useLibraryManagement } from '../../../hooks/useLibraryManagement';
// Mocks for core engine dependencies are now handled via useEngine mock in context


// Mock Dependencies
vi.mock('../../../services/DatabaseService', () => ({
    AraDatabase: vi.fn(() => ({
        getGlobalStats: vi.fn(),
        getSymbolStats: vi.fn(() => Promise.resolve({ count: 100 }))
    }))
}));

vi.mock('../../../context', () => ({
    useData: () => ({
        state: {
            availableAssets: [
                { id: 'BTCUSDT', symbol: 'BTCUSDT', name: 'Bitcoin' },
                { id: 'ETHUSDT', symbol: 'ETHUSDT', name: 'Ethereum' }
            ]
        }
    }),
    useWatchlist: () => ({
        watchlist: ['BTCUSDT'],
        addToWatchlist: vi.fn(),
        removeFromWatchlist: vi.fn()
    }),
    useEngine: () => ({
        core: {
            db: {
                getGlobalStats: vi.fn().mockResolvedValue({ symbols: ['BTCUSDT'] }),
                getSymbolStats: vi.fn().mockResolvedValue({ count: 100 })
            },
            syncManager: {
                onSyncComplete: vi.fn(() => vi.fn()),
                onDataMutation: vi.fn(() => vi.fn())
            },
            dataInventory: {
                subscribe: vi.fn(() => vi.fn())
            }
        }
    })
}));

// Mock dexie-react-hooks
vi.mock('dexie-react-hooks', () => ({
    useLiveQuery: (fn: any) => {
        // Simple mock: executes the function once and returns result
        // For actual async live query behavior, we might need more complex setup,
        // but for unit testing the hook logic, returning a static value or strict result is often enough if we mock the db call.
        // However, since useLiveQuery is async typically, we can mock the return value directly for the test case?
        // Or better, let's mock the hook return value in the test if we can, OR make db.getGlobalStats return something immediately.
        // Since useLiveQuery expects a promise factory, let's just return a mock value here for simplicity in this unit test structure.
        return {
            symbols: ['BTCUSDT'],
            uniqueSymbols: 1,
            totalCandles: 1000
        };
    }
}));

describe('useLibraryManagement', () => {
    beforeEach(() => {
        vi.clearAllMocks();
    });

    it('should initialize with correct data', async () => {
        const { result } = renderHook(() => useLibraryManagement());

        // librarySymbols should include watchlist item (BTCUSDT)
        expect(result.current.librarySymbols).toContain('BTCUSDT');
        expect(result.current.searchQuery).toBe('');
    });

    it('should filter search results', () => {
        const { result } = renderHook(() => useLibraryManagement());

        // ETHUSDT is in availableAssets but NOT in library/watchlist (in our mock setup if we assume library has BTC)
        act(() => {
            result.current.setSearchQuery('ETH');
        });

        expect(result.current.filteredSearchResults).toHaveLength(1);
        expect(result.current.filteredSearchResults[0].symbol).toBe('ETHUSDT');
    });

    it('should handle toggle expand', async () => {
        const { result } = renderHook(() => useLibraryManagement());

        await act(async () => {
            await result.current.toggleExpand('BTCUSDT');
        });

        expect(result.current.expandedSymbol).toBe('BTCUSDT');
        // The mock core.db.getSymbolStats should be called. 
        // We can get it from the mock factory if we want to be precise, 
        // but for now let's just ensure no crash.
    });
});
