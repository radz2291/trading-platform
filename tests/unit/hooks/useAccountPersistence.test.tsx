import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { renderHook } from '@testing-library/react';
import { useAccountPersistence } from '../../../hooks/useAccountPersistence';

describe('useAccountPersistence', () => {
    let saveMock: any;

    beforeEach(() => {
        vi.useFakeTimers();
        saveMock = vi.fn().mockResolvedValue(undefined);
    });

    afterEach(() => {
        vi.useRealTimers();
    });

    it('should trigger save on interval', () => {
        renderHook(() => useAccountPersistence(saveMock, 1000));

        // Advance time by 1000ms
        vi.advanceTimersByTime(1000);
        expect(saveMock).toHaveBeenCalledTimes(1);

        // Advance another 1000ms
        vi.advanceTimersByTime(1000);
        expect(saveMock).toHaveBeenCalledTimes(2);
    });

    it('should not set interval if intervalMs is 0', () => {
        renderHook(() => useAccountPersistence(saveMock, 0));

        vi.advanceTimersByTime(5000);
        expect(saveMock).not.toHaveBeenCalled();
    });

    it('should clear interval on unmount', () => {
        const { unmount } = renderHook(() => useAccountPersistence(saveMock, 1000));

        unmount();
        vi.advanceTimersByTime(5000);
        expect(saveMock).not.toHaveBeenCalled();
    });
});
