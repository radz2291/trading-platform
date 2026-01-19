
import React, { useEffect, useRef, useMemo } from 'react';
import { createChart, ColorType, CrosshairMode, IChartApi, ISeriesApi } from 'lightweight-charts';
import { Candle, IndicatorType, Timeframe } from '../types';
import { theme } from '../config/theme';
import { useReplay, ReplayEngine } from '../context/ReplayContext';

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
  const engine = useMemo(() => new ReplayEngine({ [replayState.currentTimeframe || '1m']: data }), [data, replayState.currentTimeframe]);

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

  // Update Data based on Replay State
  useEffect(() => {
    if (!candlestickSeriesRef.current || !data.length) return;

    if (!replayState.isReplayMode) {
      candlestickSeriesRef.current.setData(data);
    } else {
      // Professional MTF Filtering & Formation logic
      // Note: We need the 1m history to build forming candles
      // For this phase, we assume the 'data' passed is for the current timeframe
      // In a real MTF setup, the engine would need the 1m buffer too
      const visible = engine.getVisibleHistory(replayState.currentTimeframe || '1m', replayState.currentTime);

      // Use setData for the bulk, then we could use update for the VERY last if it's changing fast
      candlestickSeriesRef.current.setData(visible);
    }

    // Auto-scroll to latest
    chartRef.current?.timeScale().scrollToPosition(0, false);
  }, [data, replayState.isReplayMode, replayState.currentTime, replayState.currentTimeframe, engine]);

  // Update Indicators
  useEffect(() => {
    if (!chartRef.current || !candlestickSeriesRef.current) return;

    // Remove existing indicator series
    indicatorSeriesRef.current.forEach(series => chartRef.current?.removeSeries(series));
    indicatorSeriesRef.current.clear();

    // Get the currently visible data (same as chart)
    const visibleData = replayState.isReplayMode
      ? engine.getVisibleHistory(replayState.currentTimeframe || '1m', replayState.currentTime)
      : data;

    activeIndicators.forEach(type => {
      const period = parseInt(type.split('_')[1] || '20');
      const series = chartRef.current!.addLineSeries({
        color: theme.indicators[type] || '#C1B4FF',
        lineWidth: 1,
        priceLineVisible: false,
        lastValueVisible: false,
      });

      const indicatorData = visibleData.map((cand, idx) => {
        if (idx < period) return null;
        const slice = visibleData.slice(idx - period, idx);
        const avg = slice.reduce((sum, c) => sum + c.close, 0) / period;
        return { time: cand.time, value: avg };
      }).filter(d => d !== null);

      series.setData(indicatorData as any);
      indicatorSeriesRef.current.set(type, series);
    });
  }, [activeIndicators, data, replayState.currentTime, replayState.isReplayMode, replayState.currentTimeframe, engine]);

  return (
    <div className="w-full h-full relative overflow-hidden" style={{ backgroundColor: theme.chart.background }}>
      <div ref={chartContainerRef} className="w-full h-full" />
    </div>
  );
};

export default TradingViewChart;
