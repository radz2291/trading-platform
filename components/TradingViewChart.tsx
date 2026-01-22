
import React, { useEffect, useRef } from 'react';
import { createChart, ColorType, CrosshairMode, IChartApi, ISeriesApi } from 'lightweight-charts';
import { Candle, IndicatorType, Timeframe } from '../types';
import { theme } from '../config/theme';
import { useReplay } from '../context/ReplayContext';
import { TF_SECONDS } from '../services/ReplayEngine';
import { useUI } from '../context/UIContext';
import { ChartOverlay } from './ChartOverlay';
import { useChartBehavior } from '../hooks/useChartBehavior';

interface TradingViewChartProps {
  data: Candle[]; // Full buffered history (used for timeframe switching logic)
  visibleData: Candle[]; // Data to render on chart (from ReplayContext)
  symbol: string;
  timeframe: Timeframe;
  activeIndicators: IndicatorType[];
}

const TradingViewChart: React.FC<TradingViewChartProps> = ({ data, visibleData, symbol, timeframe, activeIndicators }) => {
  const { state: replayState, seek, setIsSelectBarMode } = useReplay();
  const { state: uiState, setFollowMode } = useUI();

  const chartContainerRef = useRef<HTMLDivElement>(null);
  const chartRef = useRef<IChartApi | null>(null);
  const candlestickSeriesRef = useRef<ISeriesApi<'Candlestick'> | null>(null);
  const indicatorSeriesRef = useRef<Map<string, ISeriesApi<'Line'>>>(new Map());
  const savedRangeRef = useRef<{ from: number, to: number } | null>(null);
  const savedCountRef = useRef<{ visibleCount: number, anchorTime: number } | null>(null);

  // Tracking refs for optimized rendering
  const prevSymbolRef = useRef<string>(symbol);
  const prevTfRef = useRef<string | undefined>(undefined);
  const prevDataLengthRef = useRef<number>(0);
  const prevDataRef = useRef<Candle[]>([]);
  const prevLastTimeRef = useRef<number>(0);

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
        vertLine: { color: theme.chart.crosshair.lineColor, width: theme.chart.crosshair.lineWidth, labelVisible: true },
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
        autoScale: true,
      }
    });

    const candlestickSeries = chart.addCandlestickSeries({
      upColor: theme.chart.candles.upColor,
      downColor: theme.chart.candles.downColor,
      borderVisible: theme.chart.candles.borderVisible,
      wickUpColor: theme.chart.candles.upColor,
      wickDownColor: theme.chart.candles.downColor,
      priceFormat: {
        type: 'price',
        precision: uiState.chartSettings.pricePrecision,
        minMove: 1 / Math.pow(10, uiState.chartSettings.pricePrecision),
      }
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

  // 1. Behavior Hook (Handles Head Guard & Overlays)
  const { overlayMessages } = useChartBehavior(
    chartRef,
    candlestickSeriesRef,
    data,
    symbol,
    timeframe,
    prevDataLengthRef,
    prevLastTimeRef
  );

  // Click Bar to Jump Handler (One-Shot)
  useEffect(() => {
    if (!chartRef.current || !replayState.isSelectBarMode) return;
    const chart = chartRef.current;

    const handleChartClick = (param: any) => {
      if (!param.time) return;

      const time = param.time as number;
      console.log(`[Chart] One-shot jump to: ${new Date(time * 1000).toISOString()}`);

      seek(time, timeframe);
      setIsSelectBarMode(false);
      setFollowMode(false); // Ensure we don't snap back immediately
    };

    chart.subscribeClick(handleChartClick);
    return () => chart.unsubscribeClick(handleChartClick);
  }, [replayState.isSelectBarMode, seek, timeframe, setIsSelectBarMode, setFollowMode]);

  // Handle Dynamic Settings Updates
  useEffect(() => {
    if (!chartRef.current || !candlestickSeriesRef.current) return;

    chartRef.current.applyOptions({
      crosshair: {
        vertLine: { labelVisible: true }
      },
      rightPriceScale: {
        autoScale: true
      }
    });

    candlestickSeriesRef.current.applyOptions({
      priceFormat: {
        type: 'price',
        precision: uiState.chartSettings.pricePrecision,
        minMove: 1 / Math.pow(10, uiState.chartSettings.pricePrecision),
      }
    });
  }, [uiState.chartSettings]);

  // Update Data based on Replay State
  useEffect(() => {
    if (!candlestickSeriesRef.current || !data.length) return;

    const currentTf = timeframe;
    const isMajorChange = symbol !== prevSymbolRef.current || currentTf !== prevTfRef.current;

    // Capture visible range before major changes (like timeframe switch)
    // to support "Maintain Time Range" (Implementation Plan Item 3)
    const canMaintainRange = uiState.chartSettings.timeframeStrategy === 'maintain-range' && !uiState.followMode;
    const canMaintainCount = uiState.chartSettings.timeframeStrategy === 'maintain-count' && !uiState.followMode;

    if (isMajorChange) {
      const timeScale = chartRef.current.timeScale();

      if (canMaintainRange) {
        const range = timeScale.getVisibleRange();
        if (range) {
          savedRangeRef.current = range as { from: number, to: number };
          console.log(`[Chart] PRE-SWITCH (Range): ${currentTf}, Range: ${range.from}-${range.to}`);
        }
      } else if (canMaintainCount) {
        const logicalRange = timeScale.getVisibleLogicalRange();
        const timeRange = timeScale.getVisibleRange();

        if (logicalRange && timeRange) {
          const visibleCount = logicalRange.to - logicalRange.from;

          let anchorTime = timeRange.to; // Default Right
          if (uiState.chartSettings.anchorPoint === 'center') {
            anchorTime = (timeRange.from + timeRange.to) / 2;
          } else if (uiState.chartSettings.anchorPoint === 'left') {
            anchorTime = timeRange.from;
          }

          savedCountRef.current = { visibleCount, anchorTime };
          const timeStr = new Date(anchorTime * 1000).toISOString();
          console.log(`[Chart] PRE-SWITCH (Count/TEMPORAL): ${currentTf}, Bars: ${visibleCount.toFixed(1)}, AnchorTime: ${timeStr}`);
        }
      }
    }

    if (!replayState.isReplayMode) {
      candlestickSeriesRef.current.setData(visibleData);
      prevDataLengthRef.current = visibleData.length;
      if (visibleData.length > 0) prevLastTimeRef.current = visibleData[visibleData.length - 1].time;
    } else {
      // In replay mode, visibleData is already calculated by ReplayContext
      const lastCandle = visibleData.length > 0 ? visibleData[visibleData.length - 1] : null;

      // TEMPORAL GUARD (Review 008 Section E)
      const isReverseJump = lastCandle && lastCandle.time < prevLastTimeRef.current;
      const needsFullRefresh = isMajorChange || isReverseJump || Math.abs(visibleData.length - prevDataLengthRef.current) > 1;

      if (needsFullRefresh) {
        candlestickSeriesRef.current.setData(visibleData);
      } else if (lastCandle) {
        candlestickSeriesRef.current.update(lastCandle);
      }

      if (lastCandle) prevLastTimeRef.current = lastCandle.time;
      prevDataLengthRef.current = visibleData.length;
    }

    // Apply saved range/count after TF switch if not following head
    const shouldRestoreRange = uiState.chartSettings.timeframeStrategy === 'maintain-range' && !uiState.followMode;
    const shouldRestoreCount = uiState.chartSettings.timeframeStrategy === 'maintain-count' && !uiState.followMode;

    if (isMajorChange && !uiState.followMode) {
      const timeScale = chartRef.current?.timeScale();
      if (!timeScale) return;

      // DEFENSIVE: Wait for next frame to ensure series data is processed
      requestAnimationFrame(() => {
        if (!chartRef.current || !candlestickSeriesRef.current) return;

        // Only restore if we have data to anchor to, otherwise it crashes with "Value is null"
        if (prevDataLengthRef.current === 0) return;

        if (savedRangeRef.current && shouldRestoreRange) {
          try {
            timeScale.setVisibleRange(savedRangeRef.current);
            console.log(`[Chart] POST-SWITCH (Range): Restored to ${savedRangeRef.current.from}-${savedRangeRef.current.to}`);
            savedRangeRef.current = null;
          } catch (e) {
            console.warn('[Chart] Range restoration failed:', e);
          }
        } else if (savedCountRef.current && shouldRestoreCount) {
          const { visibleCount, anchorTime } = savedCountRef.current;

          // Find closest candle index for the saved time
          let newAnchorIdx = data.findIndex(c => c.time >= anchorTime);
          if (newAnchorIdx === -1) newAnchorIdx = data.length - 1;

          let newFrom, newTo;

          if (uiState.chartSettings.anchorPoint === 'center') {
            newFrom = newAnchorIdx - (visibleCount / 2);
            newTo = newAnchorIdx + (visibleCount / 2);
          } else if (uiState.chartSettings.anchorPoint === 'left') {
            newFrom = newAnchorIdx;
            newTo = newAnchorIdx + visibleCount;
          } else { // Right
            newTo = newAnchorIdx;
            newFrom = newAnchorIdx - visibleCount;
          }

          try {
            timeScale.setVisibleLogicalRange({ from: newFrom, to: newTo });
            const timeStr = new Date(anchorTime * 1000).toISOString();
            console.log(`[Chart] POST-SWITCH (Count/TEMPORAL): AnchorTime: ${timeStr}, FoundIndex: ${newAnchorIdx}, Range: ${newFrom.toFixed(1)} to ${newTo.toFixed(1)}`);
            savedCountRef.current = null;
          } catch (e) {
            console.warn('[Chart] Logical range restoration failed:', e);
          }
        }
      });
    }

    // Update tracking refs
    prevSymbolRef.current = symbol;
    prevTfRef.current = currentTf;
    if (visibleData.length > 0) {
      prevDataRef.current = visibleData;
    }

    // Auto-scroll to latest (FOLLOW MODE)
    if (uiState.followMode) {
      chartRef.current?.timeScale().scrollToPosition(0, false);
    }
  }, [data, visibleData, replayState.isReplayMode, replayState.currentTime, symbol, uiState.followMode, timeframe]);

  // Update Indicators
  useEffect(() => {
    if (!chartRef.current || !candlestickSeriesRef.current) return;

    const currentTf = timeframe;
    const isMajorChange = symbol !== prevSymbolRef.current || currentTf !== prevTfRef.current;

    // Use visibleData directly (now passed as prop from ReplayContext)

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
  }, [activeIndicators, visibleData, replayState.currentTime, replayState.isReplayMode, symbol, timeframe]);



  return (
    <div className="w-full h-full relative overflow-hidden" style={{ backgroundColor: theme.chart.background }}>
      <div ref={chartContainerRef} className="w-full h-full" />
      <ChartOverlay messages={overlayMessages} />
    </div>
  );
};

export default TradingViewChart;
