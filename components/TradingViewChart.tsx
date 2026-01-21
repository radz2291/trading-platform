
import React, { useEffect, useRef, useMemo } from 'react';
import { createChart, ColorType, CrosshairMode, IChartApi, ISeriesApi } from 'lightweight-charts';
import { Candle, IndicatorType, Timeframe } from '../types';
import { theme } from '../config/theme';
import { useReplay, ReplayEngine, TF_SECONDS } from '../context/ReplayContext';
import { ChartOverlay, ChartOverlayMessage } from './ChartOverlay';

interface TradingViewChartProps {
  data: Candle[]; // Full buffered history
  symbol: string;
  activeIndicators: IndicatorType[];
}

const TradingViewChart: React.FC<TradingViewChartProps> = ({ data, symbol, activeIndicators }) => {
  const { state: replayState } = useReplay();

  const chartContainerRef = useRef<HTMLDivElement>(null);
  const chartRef = useRef<IChartApi | null>(null);
  const candlestickSeriesRef = useRef<ISeriesApi<'Candlestick'> | null>(null);
  const indicatorSeriesRef = useRef<Map<string, ISeriesApi<'Line'>>>(new Map());

  // Replay Engine Instance (persists between renders)
  const engine = useMemo(() => new ReplayEngine(replayState.allHistories), [replayState.allHistories]);

  useEffect(() => {
    if (!chartContainerRef.current) return;
    const container = chartContainerRef.current;

    const chart = createChart(container, {
      width: container.clientWidth,
      height: container.clientHeight,
      layout: {
        background: { type: ColorType.Solid, color: theme.chart.background },
        textColor: theme.chart.textColor,
        fontSize: theme.chart.fontSize,
        fontFamily: theme.chart.fontFamily,
      },
      grid: {
        vertLines: theme.chart.grid.vertLines,
        horzLines: theme.chart.grid.horzLines,
      },
      crosshair: {
        mode: CrosshairMode.Normal,
        vertLine: { color: theme.chart.crosshair.lineColor, width: theme.chart.crosshair.lineWidth, labelVisible: false },
        horzLine: { color: theme.chart.crosshair.lineColor, width: theme.chart.crosshair.lineWidth, labelVisible: true },
      },
      timeScale: {
        visible: true, // Re-enable for professional feel
        borderVisible: false,
        timeVisible: true,
        secondsVisible: false,
      },
      rightPriceScale: {
        borderVisible: false,
      }
    });

    const candlestickSeries = chart.addCandlestickSeries({
      upColor: theme.chart.candles.upColor,
      downColor: theme.chart.candles.downColor,
      borderVisible: theme.chart.candles.borderVisible,
      wickUpColor: theme.chart.candles.upColor,
      wickDownColor: theme.chart.candles.downColor,
    });

    chartRef.current = chart;
    candlestickSeriesRef.current = candlestickSeries;

    const resizeObserver = new ResizeObserver(entries => {
      if (entries.length === 0 || !entries[0].contentRect) return;
      const { width, height } = entries[0].contentRect;
      chart.applyOptions({ width, height });
    });

    resizeObserver.observe(container);

    return () => {
      resizeObserver.disconnect();
      chart.remove();
    };
  }, []);

  // Tracking refs for optimized rendering
  const prevSymbolRef = useRef<string>(symbol);
  const prevTfRef = useRef<string | undefined>(undefined);
  const prevDataLengthRef = useRef<number>(0);
  const prevLastTimeRef = useRef<number>(0);

  // Update Data based on Replay State
  useEffect(() => {
    if (!candlestickSeriesRef.current || !data.length) return;

    const currentTf = replayState.currentTimeframe || '1m';
    const isMajorChange = symbol !== prevSymbolRef.current || currentTf !== prevTfRef.current;

    if (!replayState.isReplayMode) {
      candlestickSeriesRef.current.setData(data);
      prevDataLengthRef.current = data.length;
      if (data.length > 0) prevLastTimeRef.current = data[data.length - 1].time;
    } else {
      const visible = engine.getVisibleHistory(currentTf, replayState.currentTime);
      const lastCandle = visible.length > 0 ? visible[visible.length - 1] : null;

      // TEMPORAL GUARD (Review 008 Section E): 
      // Lightweight-charts throws if updating with an older timestamp.
      const isReverseJump = lastCandle && lastCandle.time < prevLastTimeRef.current;
      const needsFullRefresh = isMajorChange || isReverseJump || Math.abs(visible.length - prevDataLengthRef.current) > 1;

      if (needsFullRefresh) {
        candlestickSeriesRef.current.setData(visible);
      } else if (lastCandle) {
        // Safe monotonic update
        candlestickSeriesRef.current.update(lastCandle);
      }

      if (lastCandle) prevLastTimeRef.current = lastCandle.time;
      prevDataLengthRef.current = visible.length;
    }

    // Update tracking refs
    prevSymbolRef.current = symbol;
    prevTfRef.current = currentTf;

    // Auto-scroll to latest
    chartRef.current?.timeScale().scrollToPosition(0, false);
  }, [data, replayState.isReplayMode, replayState.currentTime, replayState.currentTimeframe, engine, symbol]);

  // Update Indicators
  useEffect(() => {
    if (!chartRef.current || !candlestickSeriesRef.current) return;

    const currentTf = replayState.currentTimeframe || '1m';
    const isMajorChange = symbol !== prevSymbolRef.current || currentTf !== prevTfRef.current;

    // Get the currently visible data (same as chart)
    const visibleData = replayState.isReplayMode
      ? engine.getVisibleHistory(currentTf, replayState.currentTime)
      : data;

    if (isMajorChange) {
      // Full rebuild on major change
      indicatorSeriesRef.current.forEach(series => chartRef.current?.removeSeries(series));
      indicatorSeriesRef.current.clear();
    }

    activeIndicators.forEach(type => {
      let series = indicatorSeriesRef.current.get(type);
      const period = parseInt(type.split('_')[1] || '20');

      if (!series) {
        series = chartRef.current!.addLineSeries({
          color: theme.indicators[type] || '#C1B4FF',
          lineWidth: 1,
          priceLineVisible: false,
          lastValueVisible: false,
        });
        indicatorSeriesRef.current.set(type, series);

        // Initial full data load for new series
        const indicatorData = visibleData.map((cand, idx) => {
          if (idx < period) return null;
          const slice = visibleData.slice(idx - period + 1, idx + 1);
          const avg = slice.reduce((sum, c) => sum + c.close, 0) / period;
          return { time: cand.time, value: avg };
        }).filter(d => d !== null);
        series.setData(indicatorData as any);
      } else if (isMajorChange) {
        // Full data refresh on major change even if series existed
        const indicatorData = visibleData.map((cand, idx) => {
          if (idx < period) return null;
          const slice = visibleData.slice(idx - period + 1, idx + 1);
          const avg = slice.reduce((sum, c) => sum + c.close, 0) / period;
          return { time: cand.time, value: avg };
        }).filter(d => d !== null);
        series.setData(indicatorData as any);
      } else {
        // OPTIMIZATION: Just update the latest point
        if (visibleData.length >= period) {
          const idx = visibleData.length - 1;
          const slice = visibleData.slice(idx - period + 1, idx + 1);
          const avg = slice.reduce((sum, c) => sum + c.close, 0) / period;
          series.update({ time: visibleData[idx].time, value: avg } as any);
        }
      }
    });

    // Handle removed indicators
    indicatorSeriesRef.current.forEach((series, type) => {
      if (!activeIndicators.includes(type as any)) {
        chartRef.current?.removeSeries(series);
        indicatorSeriesRef.current.delete(type);
      }
    });
  }, [activeIndicators, data, replayState.currentTime, replayState.isReplayMode, replayState.currentTimeframe, engine, symbol]);

  // Compute overlay messages based on state
  const overlayMessages = useMemo<ChartOverlayMessage[]>(() => {
    const msgs: ChartOverlayMessage[] = [];

    if (!data || data.length === 0) {
      msgs.push({ type: 'warning', text: `No data for ${symbol}` });
    }

    if (replayState.isReplayMode) {
      const m1Data = replayState.allHistories?.['1m'] || [];
      const currentTf = replayState.currentTimeframe;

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

      // Check for Skip Gap jumps (Review 009)
      const jumpThreshold = TF_SECONDS[currentTf] * 2;
      const actualDiff = replayState.currentTime - prevLastTimeRef.current;
      if (replayState.isPlaying && prevLastTimeRef.current > 0 && actualDiff > jumpThreshold) {
        const hours = Math.floor(actualDiff / 3600);
        const mins = Math.floor((actualDiff % 3600) / 60);
        const gapText = hours > 0 ? `${hours}h ${mins}m` : `${mins}m`;
        msgs.push({ type: 'warning', text: `Skipping Gap: ${gapText}` });
      }
    }

    return msgs;
  }, [data, symbol, replayState.isReplayMode, replayState.allHistories, replayState.currentTimeframe, replayState.currentTime]);

  return (
    <div className="w-full h-full relative overflow-hidden" style={{ backgroundColor: theme.chart.background }}>
      <div ref={chartContainerRef} className="w-full h-full" />
      <ChartOverlay messages={overlayMessages} />
    </div>
  );
};

export default TradingViewChart;
