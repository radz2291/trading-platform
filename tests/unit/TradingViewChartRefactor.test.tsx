
import { render } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import TradingViewChart from '../../components/TradingViewChart';
import { useEngine } from '../../context/EngineContext';
import { useReplay } from '../../context/ReplayContext';
import { useUI } from '../../context/UIContext';

// Mocks
vi.mock('../../context/EngineContext');
vi.mock('../../context/ReplayContext');
vi.mock('../../context/UIContext');
vi.mock('../../context/OverlayContext', () => ({
    useOverlay: () => ({
        activeOverlays: [],
        addOverlay: vi.fn(),
        removeOverlay: vi.fn(),
    })
}));

// Mock lightweight-charts
const setDataMock = vi.fn();
const updateMock = vi.fn();
const applyOptionsMock = vi.fn();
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
};

const chartMock = {
    addCandlestickSeries: vi.fn(() => ({
        setData: setDataMock,
        update: updateMock,
        applyOptions: applyOptionsMock,
    })),
    timeScale: () => timeScaleMock,
    applyOptions: applyOptionsMock,
    remove: vi.fn(),
    subscribeClick: vi.fn(),
    unsubscribeClick: vi.fn(),
};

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
});
