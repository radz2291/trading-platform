
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { SyncManager, SyncTask } from '../../services/SyncManager';

describe('SyncManager Hardening', () => {
    let mockApiService: any;
    let syncManager: SyncManager;

    beforeEach(() => {
        vi.useFakeTimers();
        mockApiService = {
            fetchHistory: vi.fn()
        };
        // Use a longer throttle for testing retry logic to ensure timers trigger correctly
        syncManager = new SyncManager(mockApiService as any, 500);
    });

    afterEach(() => {
        syncManager.reset();
        vi.clearAllTimers();
        vi.useRealTimers();
    });

    it('should handle the full retry and backoff lifecycle', async () => {
        mockApiService.fetchHistory.mockRejectedValue(new Error('Persistent Error'));

        const task: SyncTask = {
            symbol: 'TESTUSD',
            timeframe: '1h',
            priority: 'high'
        };

        syncManager.enqueue(task);

        // 1st Attempt (Immediate microtask)
        await vi.advanceTimersByTimeAsync(10);
        expect(mockApiService.fetchHistory).toHaveBeenCalledTimes(1);

        // Advance 500ms (Should NOT trigger 2nd attempt, backoff is 1000ms)
        await vi.advanceTimersByTimeAsync(500);
        expect(mockApiService.fetchHistory).toHaveBeenCalledTimes(1);

        // Advance past 1st backoff (1000ms)
        await vi.advanceTimersByTimeAsync(1000);
        expect(mockApiService.fetchHistory).toHaveBeenCalledTimes(2);

        // 3rd attempt: backoff is 2000ms.
        await vi.advanceTimersByTimeAsync(2100);
        expect(mockApiService.fetchHistory).toHaveBeenCalledTimes(3);

        // 4th attempt check (max retries hit at 3 attempts in current implementation)
        await vi.advanceTimersByTimeAsync(4100);
        expect(mockApiService.fetchHistory).toHaveBeenCalledTimes(3);

        const state = syncManager.getState();
        expect(state.error).toContain('Persistent Error');
        expect(state.status).toBe('idle');
    });
});
