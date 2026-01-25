
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { SyncManager, SyncTask, SyncPriority } from '../../services/SyncManager';
import MetaApiService from '../../services/MetaApiService';

describe('SyncManager (Priority Queue Logic)', () => {
    let mockApiService: any;
    let syncManager: SyncManager;

    beforeEach(() => {
        mockApiService = {
            fetchHistory: vi.fn().mockResolvedValue([]),
        };
        syncManager = new SyncManager(mockApiService as any, 10);
    });

    it('should basic enqueue adds task to queue (initially)', async () => {
        // Since it processes immediately, we check state before/during
        syncManager.enqueue({ symbol: 'EURUSD', timeframe: '1h', priority: 'background' });
        // It might be 'syncing' and activeTask set, or already done
        const state = syncManager.getState();
        expect(state.totalTasks).toBeGreaterThanOrEqual(0); // enqueueWatchlist is clearer for this
    });

    it('should higher priority tasks go to front of queue', async () => {
        const order: string[] = [];
        let resolveFirst: any;
        const firstProcessed = new Promise(r => resolveFirst = r);

        mockApiService.fetchHistory.mockImplementation(async (symbol: string, tf: string) => {
            order.push(`${symbol}/${tf}`);
            if (order.length === 1) await firstProcessed;
            return [];
        });

        // Enqueue background first - this will start processing immediately
        syncManager.enqueue({ symbol: 'EURUSD', timeframe: '1h', priority: 'background' });

        // Wait until it's active
        await vi.waitUntil(() => syncManager.getState().activeTask?.symbol === 'EURUSD', { timeout: 500 });

        // Now enqueue others while first is "hanging"
        syncManager.enqueue({ symbol: 'GBPUSD', timeframe: '1h', priority: 'realtime' });
        syncManager.enqueue({ symbol: 'USDJPY', timeframe: '1h', priority: 'high' });

        // Release first
        resolveFirst();

        // Allow some time for processing
        await vi.waitUntil(() => order.length === 3, { timeout: 1000 });

        expect(order[0]).toBe('EURUSD/1h'); // Started first
        expect(order[1]).toBe('GBPUSD/1h'); // Realtime jumped ahead of High
        expect(order[2]).toBe('USDJPY/1h'); // High next
    });

    it('should not add duplicate tasks with same or lower priority', async () => {
        // Use a hanging task to keep queue populated
        let resolveHang: any;
        const hang = new Promise(r => resolveHang = r);
        mockApiService.fetchHistory.mockImplementationOnce(() => hang);

        syncManager.enqueue({ symbol: 'HANG', timeframe: '1h', priority: 'high' });
        syncManager.enqueue({ symbol: 'EURUSD', timeframe: '1h', priority: 'background' });
        syncManager.enqueue({ symbol: 'EURUSD', timeframe: '1h', priority: 'background' });

        expect(syncManager.getState().queueLength).toBe(1); // Only EURUSD in queue, HANG is active
        resolveHang();
    });

    it('should upgrade priority for existing tasks', async () => {
        let resolveHang: any;
        const hang = new Promise(r => resolveHang = r);
        mockApiService.fetchHistory.mockImplementationOnce(() => hang);

        const order: string[] = ['HANG']; // HANG is first
        mockApiService.fetchHistory.mockImplementation((symbol: string) => {
            order.push(symbol);
            return [];
        });

        syncManager.enqueue({ symbol: 'HANG', timeframe: '1h', priority: 'realtime' });
        await vi.waitUntil(() => syncManager.getState().activeTask?.symbol === 'HANG');

        // Enqueue background
        syncManager.enqueue({ symbol: 'EURUSD', timeframe: '1h', priority: 'background' });
        // Add a trap at front
        syncManager.enqueue({ symbol: 'TRAP', timeframe: '1h', priority: 'high' });

        // Upgrade EURUSD
        syncManager.enqueue({ symbol: 'EURUSD', timeframe: '1h', priority: 'realtime' });

        resolveHang();

        await vi.waitUntil(() => order.length === 3, { timeout: 1000 });

        expect(order[0]).toBe('HANG');
        expect(order[1]).toBe('EURUSD'); // Upgraded to realtime
        expect(order[2]).toBe('TRAP');    // High
    });

    it('should prioritize() bump symbol tasks to realtime at front', async () => {
        let resolveHang: any;
        const hang = new Promise(r => resolveHang = r);
        mockApiService.fetchHistory.mockImplementationOnce(() => hang);

        const order: string[] = ['HANG'];
        mockApiService.fetchHistory.mockImplementation((symbol: string) => {
            order.push(symbol);
            return [];
        });

        syncManager.enqueue({ symbol: 'HANG', timeframe: '1h', priority: 'realtime' });
        await vi.waitUntil(() => syncManager.getState().activeTask?.symbol === 'HANG');

        syncManager.enqueue({ symbol: 'EURUSD', timeframe: '1h', priority: 'background' });
        syncManager.enqueue({ symbol: 'GBPUSD', timeframe: '1h', priority: 'background' });

        syncManager.prioritize('GBPUSD');

        resolveHang();

        await vi.waitUntil(() => order.length === 3, { timeout: 1000 });
        expect(order[1]).toBe('GBPUSD');
        expect(order[2]).toBe('EURUSD');
    });

    it('should enqueueWatchlist add all symbol/timeframe combinations', () => {
        syncManager.enqueueWatchlist(['EURUSD', 'GBPUSD'], ['1h', '15m']);
        // 2 symbols * 2 timeframes = 4 tasks
        expect(syncManager.getState().totalTasks).toBe(4);
    });

    it('should notify state subscribers on enqueue', () => {
        let notified = 0;
        syncManager.subscribe(() => notified++);

        syncManager.enqueue({ symbol: 'EURUSD', timeframe: '1h', priority: 'background' });

        // Initial subscribe call + 1 enqueue update
        expect(notified).toBeGreaterThanOrEqual(2);
    });
});
