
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

        // Instant Seed: Populate availableAssets from the loaded watchlist
        // so that the UI can render the symbol picker even before the first API call.
        if (this.watchlist.length > 0) {
            this.availableAssets = this.watchlist.map(s => ({
                id: s,
                name: s.replace('.c', ''),
                symbol: s,
                price: 0,
                change: 0
            }));
        }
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

    /**
     * Light-weight loading of assets currently in use (watchlist + DB cache).
     * This is 100% offline-friendly and instantaneous.
     */
    async loadAssets(): Promise<Asset[]> {
        // 1. Seed from current watchlist
        const watchlistAssets = this.watchlist.map(s => ({
            id: s,
            name: s.replace('.c', ''),
            symbol: s,
            price: 0,
            change: 0
        }));

        // 2. Add symbols found in the local database
        let dbAssets: Asset[] = [];
        try {
            const dbSymbols = await this.apiService.getDbSymbols();
            dbAssets = dbSymbols.filter(s => !this.watchlist.includes(s)).map(s => ({
                id: s,
                name: s.replace('.c', ''),
                symbol: s,
                price: 0,
                change: 0
            }));
        } catch (e) {
            console.warn('[DataInventoryEngine] DB symbol recovery failed', e);
        }

        this.availableAssets = [...watchlistAssets, ...dbAssets];
        this.notifySubscribers();
        return this.availableAssets;
    }

    /**
     * Expensive "Discovery" call that fetches the full ~2000 broker symbols.
     * Should only be called when search/add-symbol UI is active.
     */
    async fetchDiscoveryAssets(): Promise<Asset[]> {
        try {
            console.log('[DataInventoryEngine] Starting full symbol discovery...');
            const symbols = await this.apiService.getSymbols();

            if (symbols && symbols.length > 0) {
                const discoveryAssets = symbols.map(s => ({
                    id: s,
                    name: s.replace('.c', ''),
                    symbol: s,
                    price: 0,
                    change: 0
                }));

                // Intelligent Merge: Keep existing objects to preserve any local state, 
                // append new ones.
                const existingIds = new Set(this.availableAssets.map(a => a.id));
                const newAssets = discoveryAssets.filter(a => !existingIds.has(a.id));

                this.availableAssets = [...this.availableAssets, ...newAssets];
                this.notifySubscribers();
            }
            return [...this.availableAssets];
        } catch (error) {
            console.error('[DataInventoryEngine] Full discovery failed:', error);
            return [...this.availableAssets];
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
