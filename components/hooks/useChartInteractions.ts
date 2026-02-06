import React, { useEffect } from 'react';
import { IChartApi, ISeriesApi } from 'lightweight-charts';
import { Timeframe } from '../../types';

interface UseChartInteractionsParams {
    chartRef: React.MutableRefObject<IChartApi | null>;
    seriesRef: React.MutableRefObject<ISeriesApi<"Candlestick"> | null>;
    uiState: {
        pickingPriceFor: string | null;
    };
    replayState: {
        isSelectBarMode: boolean;
    };
    seek: (time: number, tf: Timeframe) => void;
    setIsSelectBarMode: (val: boolean) => void;
    setFollowMode: (val: boolean) => void;
    timeframe: Timeframe;
}

export const useChartInteractions = ({
    chartRef,
    seriesRef,
    uiState,
    replayState,
    seek,
    setIsSelectBarMode,
    setFollowMode,
    timeframe
}: UseChartInteractionsParams) => {

    useEffect(() => {
        if (!chartRef.current) return;
        const chart = chartRef.current;

        const handleChartClick = (param: any) => {
            if (!param.point) return;

            // Priority 1: Price Picking Mode
            if (uiState.pickingPriceFor && seriesRef.current) {
                const price = seriesRef.current.coordinateToPrice(param.point.y);
                if (price !== null) {
                    window.dispatchEvent(new CustomEvent('chart-price-selected', { detail: { price } }));
                    return; // Exit - don't jump if picking price
                }
            }

            // Priority 2: Replay Jump Mode
            if (param.time && replayState.isSelectBarMode) {
                const time = param.time as number;
                console.log(`[Chart] One-shot jump to: ${new Date(time * 1000).toISOString()}`);
                seek(time, timeframe);
                setIsSelectBarMode(false);
                setFollowMode(false);
            }
        };

        chart.subscribeClick(handleChartClick);
        return () => chart.unsubscribeClick(handleChartClick);
    }, [
        chartRef, // Hook depends on ref usage? Chart instance is stable usually.
        // We really depend on state values:
        uiState.pickingPriceFor,
        replayState.isSelectBarMode,
        seek,
        timeframe,
        setIsSelectBarMode,
        setFollowMode
    ]);
};
