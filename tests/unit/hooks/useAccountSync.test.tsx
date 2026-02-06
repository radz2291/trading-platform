import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { useAccountSync } from '../../../hooks/useAccountSync';
import { useEngine } from '../../../context';

// Mock context
vi.mock('../../../context', () => ({
    useEngine: vi.fn()
}));

describe('useAccountSync', () => {
    let mockCore: any;
    let unsubscribeMock: any;
    let subscribeCallback: any;

    beforeEach(() => {
        unsubscribeMock = vi.fn();
        mockCore = {
            getState: vi.fn(() => ({ portfolio: { balance: 105000 } })),
            subscribe: vi.fn((cb) => {
                subscribeCallback = cb;
                return unsubscribeMock;
            })
        };

        (useEngine as any).mockReturnValue({ core: mockCore });
    });

    it('should subscribe to engine on mount and unsubscribe on unmount', () => {
        const currentAccount = { id: 1, data: { balance: 100000 } };
        const { unmount } = renderHook(() => useAccountSync(currentAccount as any));

        expect(mockCore.subscribe).toHaveBeenCalledTimes(1);
        unmount();
        expect(unsubscribeMock).toHaveBeenCalledTimes(1);
    });

    it('should return null if no account is provided', () => {
        const { result } = renderHook(() => useAccountSync(null));
        expect(result.current).toBeNull();
    });

    it('should update liveBalance when engine ticks', async () => {
        const currentAccount = { id: 1, data: { balance: 100000 } };
        const { result } = renderHook(() => useAccountSync(currentAccount as any));

        // Initial balance should be from currentAccount's data until first tick? 
        // Or immediately from getState?
        // Let's say it starts with account balance.
        expect(result.current).toBe(100000);

        // Simulate engine tick
        await act(async () => {
            subscribeCallback();
        });

        expect(result.current).toBe(105000);
    });

    it('should reset balance when account changes', () => {
        const account1 = { id: 1, data: { balance: 100000 } };
        const account2 = { id: 2, data: { balance: 200000 } };

        const { result, rerender } = renderHook(({ acc }) => useAccountSync(acc), {
            initialProps: { acc: account1 as any }
        });

        expect(result.current).toBe(100000);

        rerender({ acc: account2 as any });
        expect(result.current).toBe(200000);
    });
});
