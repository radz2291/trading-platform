import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { useSyncStatus } from '../../../hooks/useSyncStatus';
import { SyncState } from '../../../services/SyncManager';


// Mock SyncManager
// Mock State and Listeners for the hook to use
let currentState: SyncState = {
    status: 'idle',
    lastSync: null,
    error: null,
    activeTask: null,
    queueLength: 0,
    completedTasks: 0,
    totalTasks: 0,
};
let subscribers: Array<(state: SyncState) => void> = [];

const mockSyncManager = {
    getState: vi.fn(() => currentState),
    subscribe: vi.fn((listener: (state: SyncState) => void) => {
        subscribers.push(listener);
        return () => {
            subscribers = subscribers.filter(l => l !== listener);
        };
    }),
};

vi.mock('../../../context', () => ({
    useEngine: () => ({
        core: {
            syncManager: mockSyncManager
        }
    })
}));

describe('useSyncStatus', () => {
    beforeEach(() => {
        vi.clearAllMocks();
        // Reset local mock state
        subscribers = [];
        currentState = {
            status: 'idle',
            lastSync: null,
            error: null,
            activeTask: null,
            queueLength: 0,
            completedTasks: 0,
            totalTasks: 0,
        };
    });

    it('should return initial state', () => {
        const { result } = renderHook(() => useSyncStatus());
        expect(result.current.status).toBe('idle');
        expect(result.current.queueLength).toBe(0);
    });

    it('should update on state changes', () => {
        const { result } = renderHook(() => useSyncStatus());

        act(() => {
            // Simulate state update
            currentState = { ...currentState, status: 'syncing', queueLength: 5 };
            subscribers.forEach(l => l(currentState));
        });

        expect(result.current.status).toBe('syncing');
        expect(result.current.queueLength).toBe(5);
    });

    it('should unsubscribe on unmount', () => {
        const { unmount } = renderHook(() => useSyncStatus());

        unmount();
        expect(subscribers).toHaveLength(0);
        expect(mockSyncManager.subscribe).toHaveBeenCalled();
    });
});
