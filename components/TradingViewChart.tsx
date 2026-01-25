import React, { useEffect, useRef } from 'react';
import { createChart, ColorType, CrosshairMode, IChartApi, ISeriesApi } from 'lightweight-charts';
import { Candle, IndicatorType, Timeframe } from '../types';
import { theme } from '../config/theme';
import { useReplay } from '../context/ReplayContext';
import { useEngine } from '../context/EngineContext';
import { useUI } from '../context/UIContext';
import { ChartOverlay } from './ChartOverlay';
import { useChartBehavior } from '../hooks/useChartBehavior';
import { ChartViewState } from '../services/engine/TradingEngineCore';

interface TradingViewChartProps {
  symbol: string;
  timeframe: Timeframe;
}

const TradingViewChart: React.FC<TradingViewChartProps> = ({ symbol, timeframe }) => {
  const { state: replayState, seek, setIsSelectBarMode } = useReplay();
  const { state: uiState, setFollowMode } = useUI();
  const { core } = useEngine();

  const chartContainerRef = useRef<HTMLDivElement>(null);
  const chartRef = useRef<IChartApi | null>(null);
  const candlestickSeriesRef = useRef<ISeriesApi<'Candlestick'> | null>(null);
  // indicatorSeriesRef removed
  // savedRangeRef and savedCountRef removed for Passive View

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
    // Use Core Accessor instead of Array.length
    const currentDataLength = core.getDataLength(symbol, timeframe);

    const currentTf = timeframe;
    const isMajorChange = symbol !== prevSymbolRef.current || currentTf !== prevTfRef.current;

    const canMaintainRange = uiState.chartSettings.timeframeStrategy === 'maintain-range' && !uiState.followMode;
    const canMaintainCount = uiState.chartSettings.timeframeStrategy === 'maintain-count' && !uiState.followMode;

    // Unified Passive View Logic (Live & Replay)
    // The Core determines the instruction based on our last known state (refs)
    // FIX: If major change (symbol/TF), we use forceUpdate=true to ensure SET helps even if empty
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

    const instruction = core.getChartInstruction(
      symbol,
      timeframe,
      prevLastTimeRef.current,
      prevDataLengthRef.current,
      isMajorChange, // forceUpdate
      viewState,
      uiState.chartSettings
    );

    if (instruction.type === 'SET' && instruction.data) {
      candlestickSeriesRef.current.setData(instruction.data);
      const last = instruction.data[instruction.data.length - 1];
      if (last) prevLastTimeRef.current = last.time;
      prevDataLengthRef.current = instruction.data.length;
    } else if (instruction.type === 'UPDATE' && instruction.data) {
      candlestickSeriesRef.current.update(instruction.data);
      prevLastTimeRef.current = instruction.data.time;
      // For accurate length tracking without fetching full array
      prevDataLengthRef.current = core.getDataLength(symbol, timeframe);
    }

    // Apply Viewport Instruction
    if (instruction.viewport && chartRef.current) {
      chartRef.current.timeScale().setVisibleLogicalRange(instruction.viewport);
    }

    // Restore Position Logic REMOVED - Handled by instruction.viewport above

    // Update tracking refs
    prevSymbolRef.current = symbol;
    prevTfRef.current = currentTf;

    // Follow Mode
    if (uiState.followMode) {
      chartRef.current?.timeScale().scrollToPosition(0, false);
    }
  }, [replayState.isReplayMode, replayState.currentTime, symbol, uiState.followMode, timeframe, core]);

  // Indicators removed


  return (
    <div className="w-full h-full relative overflow-hidden" style={{ backgroundColor: theme.chart.background }}>
      <div ref={chartContainerRef} className="w-full h-full" />
      <ChartOverlay messages={overlayMessages} />
    </div>
  );
};

export default TradingViewChart;
