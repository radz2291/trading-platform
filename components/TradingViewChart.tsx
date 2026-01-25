import React, { useEffect, useRef } from 'react';
import { createChart, ColorType, CrosshairMode, IChartApi, ISeriesApi } from 'lightweight-charts';
import { Candle, IndicatorType, Timeframe } from '../types';
import { theme } from '../config/theme';
import { useReplay } from '../context/ReplayContext';
import { useEngine } from '../context/EngineContext';
import { useUI } from '../context/UIContext';
import { ChartOverlay } from './ChartOverlay';
import { useChartBehavior } from '../hooks/useChartBehavior';

interface TradingViewChartProps {
  // data: Candle[]; // REMOVED: Triple State Severed
  visibleData: Candle[]; // Still used for Replay Mode stream (Phase 1 Refactor scope limiting)
  symbol: string;
  timeframe: Timeframe;
  activeIndicators: IndicatorType[];
}

const TradingViewChart: React.FC<TradingViewChartProps> = ({ visibleData, symbol, timeframe, activeIndicators }) => {
  const { state: replayState, seek, setIsSelectBarMode } = useReplay();
  const { state: uiState, setFollowMode } = useUI();
  const { core } = useEngine();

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
        visible: true,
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
    // data removed
    symbol,
    timeframe,
    prevDataLengthRef,
    prevLastTimeRef
  );

  // Click Bar to Jump Handler
  useEffect(() => {
    if (!chartRef.current || !replayState.isSelectBarMode) return;
    const chart = chartRef.current;

    const handleChartClick = (param: any) => {
      if (!param.time) return;

      const time = param.time as number;
      console.log(`[Chart] One-shot jump to: ${new Date(time * 1000).toISOString()}`);

      seek(time, timeframe);
      setIsSelectBarMode(false);
      setFollowMode(false);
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
    if (!candlestickSeriesRef.current) return;

    // Use Core Accessor instead of Array.length
    const currentDataLength = core.getDataLength(symbol, timeframe);

    const currentTf = timeframe;
    const isMajorChange = symbol !== prevSymbolRef.current || currentTf !== prevTfRef.current;

    const canMaintainRange = uiState.chartSettings.timeframeStrategy === 'maintain-range' && !uiState.followMode;
    const canMaintainCount = uiState.chartSettings.timeframeStrategy === 'maintain-count' && !uiState.followMode;

    if (isMajorChange) {
      if (chartRef.current) {
        const timeScale = chartRef.current.timeScale();
        if (canMaintainRange) {
          const range = timeScale.getVisibleRange();
          if (range) savedRangeRef.current = range as { from: number, to: number };
        } else if (canMaintainCount) {
          const logicalRange = timeScale.getVisibleLogicalRange();
          const timeRange = timeScale.getVisibleRange();
          if (logicalRange && timeRange) {
            const visibleCount = logicalRange.to - logicalRange.from;
            let anchorTime = timeRange.to;
            if (uiState.chartSettings.anchorPoint === 'center') anchorTime = (timeRange.from + timeRange.to) / 2;
            else if (uiState.chartSettings.anchorPoint === 'left') anchorTime = timeRange.from;
            savedCountRef.current = { visibleCount, anchorTime };
          }
        }
      }
    }

    if (!replayState.isReplayMode) {
      // Direct Data fetch from Core for Live Mode (Full History)
      const fullData = core.getAllData(symbol, timeframe);
      // NOTE: lightweight-charts copies this data internally. It is efficient over time if we just Update,
      // but setData is heavy. However, this only happens on symbol/tf change or sync.
      candlestickSeriesRef.current.setData(fullData);
      prevDataLengthRef.current = fullData.length;
      if (fullData.length > 0) prevLastTimeRef.current = fullData[fullData.length - 1].time;
    } else {
      // Replay Mode still uses visibleData stream
      const lastCandle = visibleData.length > 0 ? visibleData[visibleData.length - 1] : null;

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

    // Restore Position Logic (Using Core Search)
    if (isMajorChange && !uiState.followMode) {
      requestAnimationFrame(() => {
        if (!chartRef.current) return;
        const timeScale = chartRef.current.timeScale();

        if (savedRangeRef.current && canMaintainRange) {
          timeScale.setVisibleRange(savedRangeRef.current);
          savedRangeRef.current = null;
        } else if (savedCountRef.current && canMaintainCount) {
          const { visibleCount, anchorTime } = savedCountRef.current;
          // Use Core Binary Search instead of array.findIndex
          let newAnchorIdx = core.getDataIndex(symbol, timeframe, anchorTime);

          // If exact not found, we might get -1. Logic handling?
          // getDataIndex currently returns -1 if not exact. 
          // We need a "closest" or we assume exact for now.
          // If -1, jump to end.
          const totalLen = core.getDataLength(symbol, timeframe);
          if (newAnchorIdx === -1) newAnchorIdx = totalLen - 1;

          let newFrom, newTo;
          if (uiState.chartSettings.anchorPoint === 'center') {
            newFrom = newAnchorIdx - (visibleCount / 2);
            newTo = newAnchorIdx + (visibleCount / 2);
          } else if (uiState.chartSettings.anchorPoint === 'left') {
            newFrom = newAnchorIdx;
            newTo = newAnchorIdx + visibleCount;
          } else {
            newTo = newAnchorIdx;
            newFrom = newAnchorIdx - visibleCount;
          }

          timeScale.setVisibleLogicalRange({ from: newFrom, to: newTo });
          savedCountRef.current = null;
        }
      });
    }

    // Update tracking refs
    prevSymbolRef.current = symbol;
    prevTfRef.current = currentTf;

    // Follow Mode
    if (uiState.followMode) {
      chartRef.current?.timeScale().scrollToPosition(0, false);
    }
  }, [visibleData, replayState.isReplayMode, replayState.currentTime, symbol, uiState.followMode, timeframe, core]);

  // Update Indicators
  useEffect(() => {
    if (!chartRef.current || !candlestickSeriesRef.current) return;
    const currentTf = timeframe;
    const isMajorChange = symbol !== prevSymbolRef.current || currentTf !== prevTfRef.current;

    if (isMajorChange) {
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

        const indicatorData = visibleData.map((cand, idx) => {
          if (idx < period) return null;
          const slice = visibleData.slice(idx - period + 1, idx + 1);
          const avg = slice.reduce((sum, c) => sum + c.close, 0) / period;
          return { time: cand.time, value: avg };
        }).filter(d => d !== null);
        series.setData(indicatorData as any);
      } else if (isMajorChange) {
        const indicatorData = visibleData.map((cand, idx) => {
          if (idx < period) return null;
          const slice = visibleData.slice(idx - period + 1, idx + 1);
          const avg = slice.reduce((sum, c) => sum + c.close, 0) / period;
          return { time: cand.time, value: avg };
        }).filter(d => d !== null);
        series.setData(indicatorData as any);
      } else {
        if (visibleData.length >= period) {
          const idx = visibleData.length - 1;
          const slice = visibleData.slice(idx - period + 1, idx + 1);
          const avg = slice.reduce((sum, c) => sum + c.close, 0) / period;
          series.update({ time: visibleData[idx].time, value: avg } as any);
        }
      }
    });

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
