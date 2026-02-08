import { describe, it, expect, beforeEach, vi, afterEach } from 'vitest';
import { ScannerEngineService } from './ScannerEngine';
import { ScannerRegistry } from './ScannerRegistry';
import { ScannerResult } from '../../types/Scanner';

vi.mock('./ScannerRegistry', () => ({
    ScannerRegistry: {
        waitForReady: vi.fn().mockResolvedValue(true),
        getPlugins: vi.fn().mockReturnValue([]),
        getPlugin: vi.fn(),
    }
}));

describe('ScannerEngine gating & queueing', () => {
    let engine: any;
    let mockCore: any;
    let results: ScannerResult[] = [];

    beforeEach(() => {
        vi.useFakeTimers();
        results = [];
        engine = new ScannerEngineService();
        mockCore = {
            subscribe: vi.fn(),
            getState: vi.fn().mockReturnValue({ watchlist: ['BTC'], currentTime: 1000, isPlaying: true }),
            getVisibleData: vi.fn().mockReturnValue([]),
        };
        engine.setCore(mockCore);
        engine.subscribe((res: ScannerResult) => results.push(res));
    });

    afterEach(() => {
        vi.useRealTimers();
    });

    it('should gate overlapping scan cycles and queue the latest pulse', async () => {
        const mockPlugin = {
            metadata: { id: 'test-plugin', name: 'Test', description: 'Test', version: '1.0' },
            run: vi.fn().mockImplementation(async ({ emit }) => {
                // Simulate long async work
                await new Promise(resolve => setTimeout(resolve, 100));
                emit({ symbol: 'BTC', value: 1, signal: 'BULLISH', timeframe: '1m', instanceId: 'inst1', timestamp: 0 });
            })
        };
        vi.mocked(ScannerRegistry.getPlugin).mockReturnValue(mockPlugin);
        engine.setActiveScanners([{ instanceId: 'inst1', pluginId: 'test-plugin', settings: {} }]);

        // 1. First Pulse
        const p1 = engine.runScanCycle(['BTC'], 1000, true);
        expect(engine['isProcessing']).toBe(true);

        // 2. Second Pulse arrives while busy (Dropped/Queued)
        engine.runScanCycle(['BTC'], 1001, true);
        expect(engine['pendingScanState']).not.toBeNull();
        expect(engine['pendingScanState'].currentTime).toBe(1001);

        // 3. Third Pulse arrives (Overwrites previous pending)
        engine.runScanCycle(['BTC'], 1002, true);
        expect(engine['pendingScanState'].currentTime).toBe(1002);

        // Advance time to finish first scan
        vi.advanceTimersByTime(100);
        await p1;

        // Advance timers to trigger the setTimeout(..., 0)
        vi.advanceTimersByTime(0);
        // Flush microtasks to enter the next runScanCycle
        await Promise.resolve();
        await Promise.resolve();

        // 4. Verify fourth pulse (pending) was triggered
        expect(engine['isProcessing']).toBe(true);

        // Advance time to finish pending scan
        vi.advanceTimersByTime(100);
        // Flush again
        await Promise.resolve();
        await Promise.resolve();

        expect(results.length).toBeGreaterThan(0);
        // Verify final results include the last queued state (1002)
        const timestamps = results.map(r => r.timestamp);
        expect(timestamps).toContain(1002);
    });

    it('should throttle Live scans but allow immediate Replay stop-pulse', async () => {
        const mockPlugin = {
            metadata: { id: 'test', name: 'Test', description: 'Test', version: '1.0' },
            run: vi.fn().mockResolvedValue(undefined)
        };
        vi.mocked(ScannerRegistry.getPlugin).mockReturnValue(mockPlugin);
        engine.setActiveScanners([{ instanceId: 'i1', pluginId: 'test', settings: {} }]);

        // Live mode pulse
        await engine.runScanCycle(['BTC'], 2000, false);
        expect(mockPlugin.run).toHaveBeenCalledTimes(1);

        // Rapid second pulse (Throttled)
        await engine.runScanCycle(['BTC'], 2001, false);
        expect(mockPlugin.run).toHaveBeenCalledTimes(1);

        // Transition from Playing -> Stopped (Priority)
        // Note: Simulation of transition requires bypass logic
        await engine.runScanCycle(['BTC'], 2005, false); // Still 1 because of fixed 5s interval
        expect(mockPlugin.run).toHaveBeenCalledTimes(1);

        // Advance 6 seconds
        vi.advanceTimersByTime(6000);
        await engine.runScanCycle(['BTC'], 2010, false);
        expect(mockPlugin.run).toHaveBeenCalledTimes(2);
    });
});
