
import { Asset } from '../../types';
import { SyncState, SyncManager } from '../SyncManager';
import MetaApiService from '../MetaApiService';
import { DEFAULT_WATCHLIST, STORAGE_KEYS } from '../../config/defaults';

export interface DataInventoryState {
    watchlist: string[];
    availableAssets: Asset[];
    syncState: SyncState;
}

const WATCHLIST_STORAGE_KEY = 'agilium_watchlist'; // Matches test expectation

export class DataInventoryEngine {
    private watchlist: string[] = [];
    private availableAssets: Asset[] = [];
    private syncManager: SyncManager;
    private apiService: MetaApiService;
    private subscribers: ((state: DataInventoryState) => void)[] = [];

    constructor(syncManager: SyncManager, apiService: MetaApiService) {
        this.syncManager = syncManager;
        this.apiService = apiService;
        this.loadWatchlist();
    }

    getWatchlist(): string[] {
        return [...this.watchlist];
    }

    addToWatchlist(symbol: string): void {
        if (this.watchlist.includes(symbol)) return;

        this.watchlist.push(symbol);
        this.saveWatchlist();

        // Trigger background sync for the new symbol
        this.syncManager.enqueueWatchlist([symbol], ['1m', '15m', '1h']);

        this.notifySubscribers();
    }

    removeFromWatchlist(symbol: string): void {
        this.watchlist = this.watchlist.filter(s => s !== symbol);
        this.saveWatchlist();
        this.notifySubscribers();
    }

    getState(): DataInventoryState {
        return {
            watchlist: this.getWatchlist(),
            availableAssets: this.availableAssets,
            syncState: this.syncManager.getState()
        };
    }

    async loadAssets(): Promise<Asset[]> {
        // Logic moved from DataContext.tsx
        try {
            const symbols = await this.apiService.getSymbols();
            this.availableAssets = symbols.map(s => ({
                id: s,
                name: s.replace('.c', ''),
                symbol: s,
                price: 0,
                change: 0
            }));
            this.notifySubscribers();
            return [...this.availableAssets];
        } catch (error) {
            console.error('[DataInventoryEngine] Failed to load assets:', error);
            return [];
        }
    }

    subscribe(callback: (state: DataInventoryState) => void): () => void {
        this.subscribers.push(callback);
        return () => {
            this.subscribers = this.subscribers.filter(s => s !== callback);
        };
    }

    private notifySubscribers(): void {
        const state = this.getState();
        this.subscribers.forEach(cb => cb(state));
    }

    private loadWatchlist(): void {
        try {
            const stored = localStorage.getItem(WATCHLIST_STORAGE_KEY);
            if (stored) {
                const parsed = JSON.parse(stored);
                if (Array.isArray(parsed) && parsed.length > 0) {
                    this.watchlist = parsed;
                    return;
                }
            }
        } catch (e) {
            console.warn('Failed to load watchlist', e);
        }
        this.watchlist = [...DEFAULT_WATCHLIST];
    }

    private saveWatchlist(): void {
        try {
            localStorage.setItem(WATCHLIST_STORAGE_KEY, JSON.stringify(this.watchlist));
        } catch (e) {
            console.warn('Failed to save watchlist', e);
        }
    }
}
