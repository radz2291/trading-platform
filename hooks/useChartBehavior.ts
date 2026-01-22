
import { useEffect, useMemo, useRef } from 'react';
import { IChartApi, ISeriesApi } from 'lightweight-charts';
import { useUI } from '../context/UIContext';
import { useReplay } from '../context/ReplayContext';
import { TF_SECONDS } from '../services/ReplayEngine';
import { Candle, Timeframe } from '../types';
import { ChartOverlayMessage } from '../components/ChartOverlay';

export const useChartBehavior = (
    chartRef: React.MutableRefObject<IChartApi | null>,
    candlestickSeriesRef: React.MutableRefObject<ISeriesApi<'Candlestick'> | null>,
    data: Candle[],
    symbol: string,
    timeframe: Timeframe,
    prevDataLengthRef: React.MutableRefObject<number>,
    prevLastTimeRef: React.MutableRefObject<number>
) => {
    const { state: uiState, setFollowMode } = useUI();
    const { state: replayState } = useReplay();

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

            // If the right-most visible bar is more than 3 bars away from the head, 
            // the user has likely panned back.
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

        if (!data || data.length === 0) {
            msgs.push({ type: 'warning', text: `No data for ${symbol}` });
        }

        if (replayState.isReplayMode) {
            const m1Data = replayState.allHistories?.['1m'] || [];
            const currentTf = timeframe;

            // Check if we're using M1 for live building
            if (currentTf !== '1m' && m1Data.length === 0) {
                msgs.push({ type: 'info', text: 'Market Static: No granular data available' });
            } else if (currentTf !== '1m' && m1Data.length > 0) {
                msgs.push({ type: 'info', text: 'Live Building' });
            }

            // Check for end of data
            if (data.length > 0) {
                const lastCandle = data[data.length - 1];
                const tfSeconds = TF_SECONDS[currentTf];
                if (replayState.currentTime >= lastCandle.time + tfSeconds) {
                    msgs.push({ type: 'warning', text: 'End of available data' });
                }
            }

            // Check for Skip Gap jumps
            const jumpThreshold = TF_SECONDS[currentTf] * 2;
            const actualDiff = replayState.currentTime - prevLastTimeRef.current;
            // Precision skip: only show if difference is significant and we are playing
            if (replayState.isPlaying && actualDiff > jumpThreshold && prevLastTimeRef.current !== 0) {
                const hours = Math.floor(actualDiff / 3600);
                const mins = Math.floor((actualDiff % 3600) / 60);
                const gapText = hours > 0 ? `${hours}h ${mins}m` : `${mins}m`;
                msgs.push({ type: 'warning', text: `Skipping Gap: ${gapText}` });
            }
        }

        // Universal Chart Controls (Follow Mode)
        if (!uiState.followMode) {
            msgs.push({
                type: 'interactive',
                text: 'Manual Navigation',
                actionLabel: 'Resume',
                onAction: () => setFollowMode(true)
            });
        }

        return msgs;
    }, [data, symbol, replayState.isReplayMode, replayState.allHistories, timeframe, replayState.currentTime, uiState.followMode, setFollowMode, prevLastTimeRef, replayState.isPlaying]);

    return { overlayMessages };
};
