
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { SyncManager, SyncTask } from '../../services/SyncManager';
import { metaApiService } from '../../services/MetaApiService';

vi.mock('../../services/MetaApiService', () => ({
    metaApiService: vi.fn(),
}));

describe('SyncManager Hardening', () => {
    let mockFetchHistory: any;
    let syncManager: SyncManager;

    beforeEach(() => {
        vi.useFakeTimers();
        mockFetchHistory = vi.fn();
        (metaApiService as any).mockReturnValue({
            fetchHistory: mockFetchHistory
        });
        syncManager = new SyncManager(10);
    });

    afterEach(() => {
        syncManager.reset();
        vi.clearAllTimers();
        vi.useRealTimers();
    });

    it('should handle the full retry and backoff lifecycle', async () => {
        mockFetchHistory.mockRejectedValue(new Error('Persistent Error'));

        const task: SyncTask = {
            symbol: 'TESTUSD',
            timeframe: '1h',
            priority: 'high'
        };

        syncManager.enqueue(task);

        // 1st Attempt (Immediate microtask)
        // We just need to let the async fetchHistory fail and catch block run
        await vi.advanceTimersByTimeAsync(10);
        expect(mockFetchHistory).toHaveBeenCalledTimes(1);

        // Advance 500ms (Should NOT trigger 2nd attempt, backoff is 1000ms)
        await vi.advanceTimersByTimeAsync(500);
        expect(mockFetchHistory).toHaveBeenCalledTimes(1);

        // Advance past 1st backoff (1000ms)
        // Total time now ~1510ms. Prev was 510ms. 
        // 2nd attempt should have fired at T+1000ms.
        await vi.advanceTimersByTimeAsync(1000);
        expect(mockFetchHistory).toHaveBeenCalledTimes(2);

        // 3rd attempt: backoff is 2000ms.
        // Total time ~1510 + 2000 = 3510ms.
        await vi.advanceTimersByTimeAsync(2100);
        expect(mockFetchHistory).toHaveBeenCalledTimes(3);

        // 4th attempt check (max retries hit)
        await vi.advanceTimersByTimeAsync(4100);
        expect(mockFetchHistory).toHaveBeenCalledTimes(3);

        const state = syncManager.getState();
        expect(state.error).toBe('Persistent Error');
        expect(state.status).toBe('idle');
    });
});
