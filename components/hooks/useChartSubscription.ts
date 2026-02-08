import React, { useEffect, useRef } from 'react';
import { IChartApi, ISeriesApi } from 'lightweight-charts';
import type { TradingEngineCore, ChartViewState } from '../../services/engine/TradingEngineCore';
import { Timeframe } from '../../types';
import { ChartSettings } from '../../services/SettingsService';

interface UseChartSubscriptionParams {
    core: TradingEngineCore;
    chartRef: React.MutableRefObject<IChartApi | null>;
    seriesRef: React.MutableRefObject<ISeriesApi<"Candlestick"> | null>;
    symbol: string;
    timeframe: Timeframe;
    replayState: {
        isReplayMode: boolean;
        currentTime: number;
    };
    uiState: {
        chartSettings: Omit<ChartSettings, 'followMode'>; // Assuming UIState structure
        followMode: boolean;
    };
    isChartReady: boolean;
}

export const useChartSubscription = ({
    core,
    chartRef,
    seriesRef,
    symbol,
    timeframe,
    replayState,
    uiState,
    isChartReady,
    prevSymbolRef,
    prevTfRef,
    prevDataLengthRef,
    prevLastTimeRef
}: UseChartSubscriptionParams & {
    prevSymbolRef: React.MutableRefObject<string>;
    prevTfRef: React.MutableRefObject<Timeframe | undefined>;
    prevDataLengthRef: React.MutableRefObject<number>;
    prevLastTimeRef: React.MutableRefObject<number>;
}) => {
    // Internal refs removed in favor of passed refs


    const [renderVersion, redraw] = React.useReducer(x => x + 1, 0);

    // 1. Core Subscription: Trigger redraw when engine state changes (e.g. hydration complete)
    useEffect(() => {
        return core.subscribe(() => {
            redraw();
        });
    }, [core]);

    React.useLayoutEffect(() => {
        if (!isChartReady || !chartRef.current || !seriesRef.current) return;

        // Use Core Accessor instead of Array.length
        // This might cause double-read if this effect runs frequently, but it's cheap (array lookup).
        const currentDataLength = core.getDataLength(symbol, timeframe);

        const currentTf = timeframe;
        const isMajorChange = symbol !== prevSymbolRef.current || currentTf !== prevTfRef.current;

        // Prepare ViewState for Core
        let viewState: ChartViewState | undefined = undefined;
        if (chartRef.current) {
            const timeScale = chartRef.current.timeScale();
            const tr = timeScale.getVisibleRange();
            const lr = timeScale.getVisibleLogicalRange();
            viewState = {
                timeRange: tr ? { from: tr.from as number, to: tr.to as number } : null,
                logicalRange: lr ? { from: lr.from, to: lr.to } : null
            };
        }

        const settings: ChartSettings = {
            ...uiState.chartSettings,
            followMode: uiState.followMode
        };

        const instruction = core.getChartInstruction(
            symbol,
            timeframe,
            prevLastTimeRef.current,
            prevDataLengthRef.current,
            isMajorChange, // forceUpdate
            viewState,
            settings
        );

        const series = seriesRef.current;

        // FIX: If major change (timeframe/symbol switch) and no data returned (NONE),
        // we MUST clear the chart to prevent stale data from being displayed.
        if (isMajorChange && instruction.type === 'NONE') {
            series.setData([]);
            prevLastTimeRef.current = 0;
            prevDataLengthRef.current = 0;
        }
        else if (instruction.type === 'SET' && instruction.data) {
            series.setData(instruction.data);
            const last = instruction.data[instruction.data.length - 1];
            if (last) prevLastTimeRef.current = last.time;
            prevDataLengthRef.current = instruction.data.length;
        } else if (instruction.type === 'UPDATE' && instruction.data) {
            series.update(instruction.data);
            prevLastTimeRef.current = instruction.data.time;
            // For accurate length tracking without fetching full array
            prevDataLengthRef.current = core.getDataLength(symbol, timeframe);
        }

        // Apply Viewport Instruction
        if (instruction.viewport && chartRef.current) {
            chartRef.current.timeScale().setVisibleLogicalRange(instruction.viewport);
        }

        // Update tracking refs
        prevSymbolRef.current = symbol;
        prevTfRef.current = currentTf;

        // Follow Mode - Strict Snapping
        // If Live Mode is ON, we force the chart to the latest bar.
        if (uiState.followMode) {
            chartRef.current?.timeScale().scrollToPosition(0, false);
        }
    }, [
        replayState.isReplayMode,
        replayState.currentTime,
        symbol,
        uiState.followMode,
        timeframe,
        core,
        isChartReady,
        renderVersion
    ]);
};
