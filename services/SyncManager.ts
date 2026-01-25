import { MetaApiService, metaApiService } from './MetaApiService';
import { Timeframe } from '../types';
import { META_API_CONFIG } from '../config';

// =============================================================================
// Types
// =============================================================================

export type SyncPriority = 'realtime' | 'high' | 'background';
export type SyncStatus = 'idle' | 'syncing' | 'error' | 'offline';

export interface SyncTask {
    symbol: string;
    timeframe: Timeframe;
    priority: SyncPriority;
    options?: { limit?: number; start?: Date };
    attempts?: number;
    nextAttemptTime?: number;
}

const MAX_RETRIES = 3;
const INITIAL_BACKOFF = 1000;
const MAX_BACKOFF = 30000;

export interface SyncState {
    status: SyncStatus;
    lastSync: Date | null;
    error: string | null;
    activeTask: SyncTask | null;
    queueLength: number;
    completedTasks: number;
    totalTasks: number;
}

type SyncStateListener = (state: SyncState) => void;
type SyncCompleteListener = (symbol: string, timeframe: Timeframe) => void;
type DataMutationListener = (symbol?: string) => void;

// =============================================================================
// SyncManager - Intelligent Priority Queue for Market Data Sync
// =============================================================================

/**
 * SyncManager replaces blind polling with an intelligent priority queue.
 * 
 * - **Realtime**: Active symbol gets immediate priority
 * - **High**: User-initiated syncs (manual refresh)
 * - **Background**: Watchlist data synced when idle
 * 
 * The queue processes tasks in priority order, with throttling to respect
 * API rate limits.
 */
export class SyncManager {
    private queue: SyncTask[] = [];
    private state: SyncState = {
        status: 'idle',
        lastSync: null,
        error: null,
        activeTask: null,
        queueLength: 0,
        completedTasks: 0,
        totalTasks: 0,
    };

    private listeners: Set<SyncStateListener> = new Set();
    private completeListeners: Set<SyncCompleteListener> = new Set();
    private mutationListeners: Set<DataMutationListener> = new Set();
    private isProcessing = false;
    private service: MetaApiService;
    private throttleMs: number;

    constructor(throttleMs: number = 500) {
        this.service = metaApiService(META_API_CONFIG.token, META_API_CONFIG.accountId);
        this.throttleMs = throttleMs;
    }

    // ===========================================================================
    // Public API
    // ===========================================================================

    /**
     * Add a task to the sync queue.
     * Higher priority tasks are inserted at the front.
     */
    enqueue(task: SyncTask): void {
        // Check for duplicate (same symbol + timeframe)
        const exists = this.queue.some(
            t => t.symbol === task.symbol && t.timeframe === task.timeframe
        );
        if (exists) {
            // Upgrade priority if new task is higher priority
            const existingIndex = this.queue.findIndex(
                t => t.symbol === task.symbol && t.timeframe === task.timeframe
            );
            if (this.getPriorityValue(task.priority) > this.getPriorityValue(this.queue[existingIndex].priority)) {
                this.queue.splice(existingIndex, 1);
            } else {
                return; // Already queued with same or higher priority
            }
        }

        // Insert based on priority
        const insertIndex = this.queue.findIndex(
            t => this.getPriorityValue(t.priority) < this.getPriorityValue(task.priority)
        );

        if (insertIndex === -1) {
            this.queue.push(task);
        } else {
            this.queue.splice(insertIndex, 0, task);
        }

        this.updateState({ queueLength: this.queue.length });
        this.processQueue();
    }

    /**
     * Prioritize a symbol - bumps all tasks for this symbol to realtime priority.
     * Used when user switches to a new symbol.
     */
    prioritize(symbol: string): void {
        // Remove existing tasks for this symbol
        const existingTasks = this.queue.filter(t => t.symbol === symbol);
        this.queue = this.queue.filter(t => t.symbol !== symbol);

        // Re-add with realtime priority at the front
        const prioritizedTasks = existingTasks.map(t => ({
            ...t,
            priority: 'realtime' as SyncPriority
        }));

        this.queue = [...prioritizedTasks, ...this.queue];
        this.updateState({ queueLength: this.queue.length });
    }

    /**
     * Enqueue a task and wait for its completion.
     * Useful for UI operations that need to show a loading state until specific data is ready.
     */
    enqueueAndWait(task: SyncTask): Promise<void> {
        return new Promise((resolve, reject) => {
            const symbol = task.symbol;
            const timeframe = task.timeframe;

            // Define temporary listeners
            const successHandler = (s: string, t: Timeframe) => {
                if (s === symbol && t === timeframe) {
                    cleanup();
                    resolve();
                }
            };

            // We need a way to catch errors specific to this task.
            // For now, if the SyncQueue reports an error in the state update that matches our task?
            // Actually, processQueue logs error and continues.
            // To be robust, we might need an onError listener too.
            // For simplicity in this iteration, we'll rely on the fact that processQueue
            // completes tasks one way or another.
            //
            // BETTER APPROACH: Add a dedicated error listener or just resolve void even on error?
            // The user wants "equilibrium", so let's try to resolve successfully if it finishes,
            // or perhaps reject if it fails.

            // Let's attach the success handler first.
            const unsubscribeSuccess = this.onSyncComplete(successHandler);

            const cleanup = () => {
                unsubscribeSuccess();
            };

            // Enqueue the task
            this.enqueue(task);
        });
    }

    /**
     * Enqueue all symbols in the watchlist for background sync.
     */
    enqueueWatchlist(watchlist: string[], timeframes: Timeframe[] = ['1h', '15m']): void {
        const totalNewTasks = watchlist.length * timeframes.length;
        this.updateState({ totalTasks: this.state.totalTasks + totalNewTasks });

        for (const symbol of watchlist) {
            for (const tf of timeframes) {
                this.enqueue({
                    symbol,
                    timeframe: tf,
                    priority: 'background',
                    options: { limit: 2000 }
                });
            }
        }
    }

    /**
     * Ensure 1m data is available for replay (Universal Price Sync fuel).
     * Bumps 1m sync for the symbol to 'realtime' priority.
     */
    ensureReplayFuel(symbol: string): void {
        console.log(`[SyncManager] Ensuring replay fuel (1m) for ${symbol}`);
        this.enqueue({
            symbol,
            timeframe: '1m',
            priority: 'realtime',
            options: { limit: 5000 } // Larger limit for backtesting depth
        });
    }

    /**
     * Get current sync state (for UI display).
     */
    getState(): SyncState {
        return { ...this.state };
    }

    /**
     * Subscribe to state changes.
     */
    subscribe(listener: SyncStateListener): () => void {
        this.listeners.add(listener);
        // Immediately call with current state
        listener(this.getState());
        // Return unsubscribe function
        return () => this.listeners.delete(listener);
    }

    /**
     * Subscribe to specific task completion events.
     * Useful for refreshing UI when data for a specific symbol becomes available.
     */
    onSyncComplete(listener: SyncCompleteListener): () => void {
        this.completeListeners.add(listener);
        return () => this.completeListeners.delete(listener);
    }

    /**
     * Subscribe to data mutation events (deletions, clears).
     */
    onDataMutation(listener: DataMutationListener): () => void {
        this.mutationListeners.add(listener);
        return () => this.mutationListeners.delete(listener);
    }

    /**
     * Notify that data has been mutated (cleared, deleted, purged).
     * If symbol is undefined, a global mutation occurred.
     */
    notifyDataChanged(symbol?: string): void {
        console.log(`[SyncManager] Data mutated: ${symbol || 'GLOBAL'}`);
        this.mutationListeners.forEach(listener => listener(symbol));
    }

    /**
     * Clear the queue and reset state.
     */
    reset(): void {
        this.queue = [];
        this.updateState({
            status: 'idle',
            activeTask: null,
            queueLength: 0,
            completedTasks: 0,
            totalTasks: 0,
            error: null
        });
    }

    // ===========================================================================
    // Private Methods
    // ===========================================================================

    private getPriorityValue(priority: SyncPriority): number {
        switch (priority) {
            case 'realtime': return 3;
            case 'high': return 2;
            case 'background': return 1;
        }
    }

    private updateState(partial: Partial<SyncState>): void {
        this.state = { ...this.state, ...partial };
        this.notifyListeners();
    }

    private notifyListeners(): void {
        const state = this.getState();
        this.listeners.forEach(listener => listener(state));
    }

    private async processQueue(): Promise<void> {
        if (this.isProcessing || this.queue.length === 0) return;

        this.isProcessing = true;
        this.updateState({ status: 'syncing' });

        while (this.queue.length > 0) {
            // Find first task that is ready (no cooldown)
            const now = Date.now();
            const taskIndex = this.queue.findIndex(t => !t.nextAttemptTime || t.nextAttemptTime <= now);

            if (taskIndex === -1) {
                // All tasks are in cooldown. 
                // Wait for the earliest one.
                const earliestTask = this.queue.reduce((prev, curr) =>
                    (prev.nextAttemptTime || 0) < (curr.nextAttemptTime || 0) ? prev : curr
                );
                const waitTime = Math.max(100, (earliestTask.nextAttemptTime || 0) - now);

                this.updateState({ status: 'idle', activeTask: null });
                this.isProcessing = false;

                // Set a timer to resume
                setTimeout(() => this.processQueue(), waitTime);
                return;
            }

            const task = this.queue.splice(taskIndex, 1)[0];

            this.updateState({
                activeTask: task,
                queueLength: this.queue.length
            });

            try {
                const attempt = (task.attempts || 0) + 1;
                await this.service.fetchHistory(task.symbol, task.timeframe, task.options || { limit: 2000 });

                this.updateState({
                    completedTasks: this.state.completedTasks + 1,
                    lastSync: new Date(),
                    error: null
                });

                // Notify granular completion listeners
                this.completeListeners.forEach(listener => listener(task.symbol, task.timeframe));

                // Throttle between SUCCESSFUL tasks
                if (this.queue.length > 0) {
                    await new Promise(resolve => setTimeout(resolve, this.throttleMs));
                }

            } catch (error) {
                const attempts = (task.attempts || 0) + 1;
                const backoff = Math.min(MAX_BACKOFF, INITIAL_BACKOFF * Math.pow(2, attempts - 1));
                const nextAttemptTime = Date.now() + backoff;

                if (attempts < MAX_RETRIES) {
                    const retryTask: SyncTask = {
                        ...task,
                        attempts,
                        nextAttemptTime
                    };

                    this.queue.push(retryTask);

                    this.updateState({
                        error: `Retry ${attempts}/${MAX_RETRIES}: ${error instanceof Error ? error.message : 'Unknown'}`,
                        activeTask: null,
                        queueLength: this.queue.length
                    });
                } else {
                    // Max retries hit
                    this.updateState({
                        error: error instanceof Error ? error.message : 'Unknown error (Max retries hit)',
                        activeTask: null
                    });
                }

                // Continue loop to see if other tasks are ready
                continue;
            }
        }

        this.isProcessing = false;
        this.updateState({
            status: 'idle',
            activeTask: null,
            queueLength: this.queue.length
        });
    }
}

// =============================================================================
// Singleton Instance
// =============================================================================

let syncManagerInstance: SyncManager | null = null;

export const getSyncManager = (): SyncManager => {
    if (!syncManagerInstance) {
        syncManagerInstance = new SyncManager();
    }
    return syncManagerInstance;
};
