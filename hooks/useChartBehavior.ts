import { useEffect, useMemo, useRef } from 'react';
import { IChartApi, ISeriesApi } from 'lightweight-charts';
import { useUI } from '../context/UIContext';
import { useReplay } from '../context/ReplayContext';
import { useEngine } from '../context/EngineContext';
import { Candle, Timeframe, TF_SECONDS } from '../types';
import { ChartOverlayMessage } from '../components/ChartOverlay';

export const useChartBehavior = (
    chartRef: React.MutableRefObject<IChartApi | null>,
    candlestickSeriesRef: React.MutableRefObject<ISeriesApi<'Candlestick'> | null>,
    symbol: string,
    timeframe: Timeframe,
    prevDataLengthRef: React.MutableRefObject<number>,
    prevLastTimeRef: React.MutableRefObject<number>
) => {
    const { state: uiState, setFollowMode } = useUI();
    const { state: replayState } = useReplay();
    const { core } = useEngine();

    // 1. Manual Navigation Guard (Follow Mode)
    useEffect(() => {
        if (!chartRef.current) return;
        const timeScale = chartRef.current.timeScale();

        const headGuard = () => {
            if (!uiState.followMode || !candlestickSeriesRef.current) return;

            const range = timeScale.getVisibleLogicalRange();
            if (!range) return;

            // The 'head' in logical coordinates is the index of the last bar.
            const lastIndex = prevDataLengthRef.current - 1;

            if (range.to < lastIndex - 3) {
                setFollowMode(false);
            }
        };

        timeScale.subscribeVisibleLogicalRangeChange(headGuard);
        return () => timeScale.unsubscribeVisibleLogicalRangeChange(headGuard);
    }, [uiState.followMode, setFollowMode, prevDataLengthRef]);

    // 2. Overlay Messages Calculation
    const overlayMessages = useMemo<ChartOverlayMessage[]>(() => {
        const msgs: ChartOverlayMessage[] = [];
        const dataLength = core.getDataLength(symbol, timeframe);

        if (dataLength === 0) {
            msgs.push({ type: 'warning', text: `No data for ${symbol}` });
        }

        if (replayState.isReplayMode) {
            msgs.push({ type: 'info', text: 'Headless Replay Active' });

            // Check for end of data
            if (dataLength > 0) {
                const lastCandle = core.getCandleAt(symbol, timeframe, dataLength - 1);
                const tfSeconds = TF_SECONDS[timeframe];
                if (lastCandle && replayState.currentTime >= lastCandle.time + tfSeconds) {
                    msgs.push({ type: 'warning', text: 'End of available data' });
                }
            }

            // Check for Skip Gap jumps
            const jumpThreshold = TF_SECONDS[timeframe] * 2;
            const actualDiff = replayState.currentTime - prevLastTimeRef.current;
            if (replayState.isPlaying && actualDiff > jumpThreshold && prevLastTimeRef.current !== 0) {
                const hours = Math.floor(actualDiff / 3600);
                const mins = Math.floor((actualDiff % 3600) / 60);
                const gapText = hours > 0 ? `${hours}h ${mins}m` : `${mins}m`;
                msgs.push({ type: 'warning', text: `Skipping Gap: ${gapText}` });
            }
        }

        if (!uiState.followMode) {
            msgs.push({
                type: 'interactive',
                text: 'Manual Navigation',
                actionLabel: 'Resume',
                onAction: () => setFollowMode(true)
            });
        }

        return msgs;
    }, [symbol, replayState.isReplayMode, timeframe, replayState.currentTime, uiState.followMode, setFollowMode, prevLastTimeRef, replayState.isPlaying, core, core.getDataLength(symbol, timeframe)]);
    // ^ Dependency on core.getDataLength might be weird if it's not reactive. 
    // Ideally we subscribe to engine updates. But useChartBehavior re-runs when parent re-renders?
    // Parent Re-renders on replayState.currentTime change. 
    // And EngineState change triggers ReplayContext change.
    // So this should be fine.

    return { overlayMessages };
};
