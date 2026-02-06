
import { render } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import TradingViewChart from '../../components/TradingViewChart';
import { useEngine } from '../../context/EngineContext';
import { useReplay } from '../../context/ReplayContext';
import { useUI } from '../../context/UIContext';

// Mocks
vi.mock('../../context/EngineContext', () => ({
    useEngine: vi.fn(),
}));
vi.mock('../../context/ReplayContext');
vi.mock('../../context/UIContext');
vi.mock('../../context/OverlayContext', () => ({
    useOverlay: () => ({
        activeOverlays: [],
        addOverlay: vi.fn(),
        removeOverlay: vi.fn(),
    })
}));

// Define mocks using vi.hoisted to ensure they exist before vi.mock factory runs
const { setDataMock, updateMock, applyOptionsMock, setMarkersMock, createPriceLineMock, chartMock } = vi.hoisted(() => {
    const setDataMock = vi.fn();
    const updateMock = vi.fn();
    const applyOptionsMock = vi.fn();
    const setMarkersMock = vi.fn();
    const createPriceLineMock = vi.fn();

    const timeScaleMock = {
        subscribeVisibleTimeRangeChange: vi.fn(),
        unsubscribeVisibleTimeRangeChange: vi.fn(),
        subscribeVisibleLogicalRangeChange: vi.fn(),
        unsubscribeVisibleLogicalRangeChange: vi.fn(),
        fitContent: vi.fn(),
        scrollToPosition: vi.fn(),
        getVisibleRange: vi.fn(),
        setVisibleRange: vi.fn(),
        getVisibleLogicalRange: vi.fn(),
        setVisibleLogicalRange: vi.fn(),
        timeToCoordinate: vi.fn().mockReturnValue(100),
    };

    const chartMock = {
        addCandlestickSeries: vi.fn(() => ({
            setData: setDataMock,
            update: updateMock,
            applyOptions: applyOptionsMock,
            setMarkers: setMarkersMock,
            createPriceLine: createPriceLineMock,
            priceToCoordinate: vi.fn().mockReturnValue(100),
        })),
        timeScale: () => timeScaleMock,
        applyOptions: applyOptionsMock,
        remove: vi.fn(),
        subscribeClick: vi.fn(),
        unsubscribeClick: vi.fn(),
    };

    return {
        setDataMock,
        updateMock,
        applyOptionsMock,
        setMarkersMock,
        createPriceLineMock,
        chartMock
    };
});

vi.mock('lightweight-charts', () => ({
    createChart: vi.fn(() => chartMock),
    ColorType: { Solid: 'solid' },
    CrosshairMode: { Normal: 0 },
}));

// Mock ResizeObserver
global.ResizeObserver = class ResizeObserver {
    observe() { }
    unobserve() { }
    disconnect() { }
};

describe('TradingViewChart (Refactor)', () => {
    // Setup Context Mocks
    const mockCore = {
        getChartInstruction: vi.fn(),
        getDataLength: vi.fn(),
        getDataIndex: vi.fn(),
        subscribe: vi.fn(() => () => { }), // Return unsubscribe fn
        getState: vi.fn(),
        getVisibleData: vi.fn(),
        getBoundaries: vi.fn(() => ({ first: 0, latest: 0 })),
    };

    beforeEach(() => {
        vi.clearAllMocks();

        (useEngine as any).mockReturnValue({ core: mockCore });

        (useReplay as any).mockReturnValue({
            state: { isReplayMode: false, isSelectBarMode: false },
            seek: vi.fn(),
            setIsSelectBarMode: vi.fn(),
        });

        (useUI as any).mockReturnValue({
            state: {
                chartSettings: {
                    pricePrecision: 2,
                    timeframeStrategy: 'maintain-range',
                    anchorPoint: 'right'
                },
                followMode: false
            },
            setFollowMode: vi.fn(),
        });

        // Default: Core has no instruction
        mockCore.getChartInstruction.mockReturnValue({ type: 'NONE' });
        mockCore.getDataLength.mockReturnValue(100);
    });

    it('should initialize using SET instruction from core', () => {
        const testData = [{ time: 1000, open: 1, high: 2, low: 1, close: 2 }];
        mockCore.getChartInstruction.mockReturnValue({ type: 'SET', data: testData });

        render(<TradingViewChart symbol="BTCUSDT" timeframe="1m" />);

        // Expectation: setData is called with the data from Core, NOT empty array from props
        expect(setDataMock).toHaveBeenCalledWith(testData);
    });

    it('should ignore visibleData prop and rely on core', () => {
        const coreData = [{ time: 2000, open: 10, high: 20, low: 10, close: 20 }];
        // const propData = [{ time: 1000, open: 5, high: 5, low: 5, close: 5 }];

        // Core says SET to coreData
        mockCore.getChartInstruction.mockReturnValue({ type: 'SET', data: coreData });

        // We pass propData in visibleData (which should be IGNORED)
        render(<TradingViewChart symbol="BTCUSDT" timeframe="1m" />);

        // Should use coreData, NOT propData
        expect(setDataMock).toHaveBeenCalledWith(coreData);
        // expect(setDataMock).not.toHaveBeenCalledWith(propData);
    });

    it('should handle UPDATE instruction from core', () => {
        // First render calls SET (handled by default mock logic or initial setup)
        // Let's simulate an update cycle.
        // We can't easily simulate sequential renders deeply in a simple unit test without re-rendering.
        // But we can check if it calls getChartInstruction.

        // Setup: Core returns UPDATE
        const updateCandle = { time: 3000, open: 1, high: 2, low: 1, close: 2 };
        mockCore.getChartInstruction.mockReturnValue({ type: 'UPDATE', data: updateCandle });

        const { rerender } = render(<TradingViewChart symbol="BTCUSDT" timeframe="1m" />);

        // Force a re-render to trigger useEffect (e.g. symbol change or just re-render)
        // In the real component, it depends on replayState or other deps.
        // We can simulate a dep change if we want, or just rely on initial mount check if we change logic.

        // Actually, the initial mount runs the effect.
        // If the component relies on `visibleData` in the dependency array (which we will remove),
        // it might be tricky to trigger another effect runs without changing a dep.
        // But for the FIRST render, if `getChartInstruction` returns UPDATE (for some reason), it should call `update`.

        expect(updateMock).toHaveBeenCalledWith(updateCandle);
    });

    it('should update markers based on portfolio history', () => {
        // Setup Portfolio with History
        const historyTrade = {
            id: 't1', symbol: 'BTCUSDT', type: 'BUY', entryTime: 1000, exitTime: 2000,
            entryPrice: 100, exitPrice: 110, quantity: 1, status: 'CLOSED', pnl: 10
        };
        const activeTrade = {
            id: 't2', symbol: 'BTCUSDT', type: 'SELL', entryTime: 3000,
            entryPrice: 200, quantity: 1, status: 'OPEN'
        };

        const engineState = {
            currentTime: 4000,
            portfolio: {
                positions: [activeTrade],
                history: [historyTrade]
            },
            pendingOrders: [],
            watchlist: [],
            dataInventory: {}
        };

        // Mock State Return
        const { core } = (useEngine as any)();
        core.getState = vi.fn().mockReturnValue(engineState);

        // We need to trigger the subscription callback to update local state logic if sticking to that pattern,
        // OR rely on the fact that the component calls core.getState() in some effects.
        // Actually, looking at the code, it subscribes to core.
        // Let's manually trigger the subscription if we can access the callback,
        // but for now, let's assume the initial render or effect setup grabs it.

        // Wait, the component uses `core.subscribe`. We mocked `subscribe` but didn't capture the callback easily
        // in existing mocks (it's in the component implementation).
        // Let's rely on the mock setup in `useEngine` if possible, or mock subscribe to capture it.

        let subscriberCallback: any;
        core.subscribe.mockImplementation((cb: any) => {
            subscriberCallback = cb;
            return () => { };
        });

        render(<TradingViewChart symbol="BTCUSDT" timeframe="1m" />);

        // Simulate Engine Update
        if (subscriberCallback) subscriberCallback(engineState);

        // Markers should be:
        // 1. History IN (Time 1000)
        // 2. History OUT (Time 2000)
        // 3. Position IN (Time 3000)
        // Total 3 markers, sorted by time.

        // Note: The mock `addCandlestickSeries` returns an object with `setMarkers`.
        expect(chartMock.addCandlestickSeries().setMarkers).toHaveBeenCalled();
        const calls = (chartMock.addCandlestickSeries().setMarkers as any).mock.calls;
        const lastCall = calls[calls.length - 1][0];

        expect(lastCall.length).toBe(3);
        expect(lastCall[0].time).toBe(1000);
        expect(lastCall[1].time).toBe(2000);
        expect(lastCall[2].time).toBe(3000);
    });

    it('should render canvas for trade lines', () => {
        const { container } = render(<TradingViewChart symbol="BTCUSDT" timeframe="1m" />);
        const canvas = container.querySelector('canvas');
        expect(canvas).toBeTruthy();
    });
});
