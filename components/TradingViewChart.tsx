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

  // Trade Lines Overlay Canvas
  const canvasRef = useRef<HTMLCanvasElement>(null);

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

    // Apply specific options for cursor
    if (uiState.pickingPriceFor) {
      chart.applyOptions({
        crosshair: {
          vertLine: { style: 0 }, // Solid line for picker
          horzLine: { style: 0 },
        },
        localization: {
          priceFormatter: (p: number) => p.toFixed(uiState.chartSettings.pricePrecision)
        }
      });
      // We can't easily change the system cursor for the canvas via API, 
      // but we can toggle a class on the container.
      container.style.cursor = 'crosshair';
    } else {
      container.style.cursor = 'default';
    }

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

  // Unified Click Handler (Handles Jumping & Price Picking)
  useEffect(() => {
    if (!chartRef.current) return;
    const chart = chartRef.current;

    const handleChartClick = (param: any) => {
      if (!param.point) return;

      // Priority 1: Price Picking Mode
      if (uiState.pickingPriceFor && candlestickSeriesRef.current) {
        const price = candlestickSeriesRef.current.coordinateToPrice(param.point.y);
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
  }, [uiState.pickingPriceFor, replayState.isSelectBarMode, seek, timeframe, setIsSelectBarMode, setFollowMode]);

  // Render Order/Position Levels
  const priceLinesRef = useRef<any[]>([]);
  const [lastEngineUpdate, setLastEngineUpdate] = React.useState(0);

  useEffect(() => {
    const handleEngineUpdate = () => setLastEngineUpdate(prev => prev + 1);
    const unsubscribe = core.subscribe(handleEngineUpdate);
    return unsubscribe;
  }, [core]);

  useEffect(() => {
    if (!candlestickSeriesRef.current) return;
    const series = candlestickSeriesRef.current;

    // Clear existing lines
    priceLinesRef.current.forEach(line => series.removePriceLine(line));
    priceLinesRef.current = [];

    const engineState = core.getState();
    const activePositions = engineState.portfolio.positions;
    const pendingOrders = engineState.pendingOrders;

    // Draw Positions
    activePositions.forEach(pos => {
      if (pos.symbol !== symbol) return;

      // Entry Price
      const entryLine = series.createPriceLine({
        price: pos.entryPrice,
        color: pos.type === 'BUY' ? '#2EB886' : '#E03C31',
        lineWidth: 2,
        lineStyle: 2, // Dashed (Matches request for "subtle dash" but stronger width vs SL/TP)
        axisLabelVisible: true,
        title: `${pos.type} ${pos.quantity}`,
      });
      priceLinesRef.current.push(entryLine);

      // Stop Loss
      if (pos.stopLoss) {
        const slLine = series.createPriceLine({
          price: pos.stopLoss,
          color: '#FF5252',
          lineWidth: 1,
          lineStyle: 2, // Dashed
          axisLabelVisible: true,
          title: `SL ${pos.quantity}`,
        });
        priceLinesRef.current.push(slLine);
      }

      // Take Profit
      if (pos.takeProfit) {
        const tpLine = series.createPriceLine({
          price: pos.takeProfit,
          color: '#00E676',
          lineWidth: 1,
          lineStyle: 2, // Dashed
          axisLabelVisible: true,
          title: `TP ${pos.quantity}`,
        });
        priceLinesRef.current.push(tpLine);
      }
    });

    // Draw Pending Orders
    pendingOrders.forEach(order => {
      if (order.symbol !== symbol) return;
      const line = series.createPriceLine({
        price: order.price,
        color: order.side === 'BUY' ? '#2EB886' : '#E03C31',
        lineWidth: 1,
        lineStyle: 2, // Dashed
        axisLabelVisible: true,
        title: `LIMIT ${order.side} ${order.quantity}`,
      });
      priceLinesRef.current.push(line);
    });

    // Debug Export for E2E Tests
    (window as any).__CHART_DEBUG__ = {
      priceLinesCount: priceLinesRef.current.length,
      coordinateToPrice: (y: number) => series.coordinateToPrice(y),
      priceToCoordinate: (p: number) => series.priceToCoordinate(p)
    };

    // Render Trade Markers (Native Simulation Support)
    // We combine Active Positions (Entries) and History (Entries + Exits)
    const markers: any[] = [];
    const history = engineState.portfolio.history || [];

    // 1. Historical Trades (Entries and Exits)
    history.forEach(trade => {
      if (trade.symbol !== symbol) return;

      if (trade.entryTime) {
        markers.push({
          time: trade.entryTime,
          position: trade.type === 'BUY' ? 'belowBar' : 'aboveBar',
          color: '#FF9800', // Orange
          shape: trade.type === 'BUY' ? 'arrowUp' : 'arrowDown',
          text: 'IN'
        });
      }
      if (trade.exitTime) {
        markers.push({
          time: trade.exitTime,
          position: trade.type === 'BUY' ? 'aboveBar' : 'belowBar',
          color: '#FF9800', // Orange
          shape: trade.type === 'BUY' ? 'arrowDown' : 'arrowUp',
          text: 'OUT'
        });
      }
    });

    // 2. Active Positions (Entries only)
    activePositions.forEach(trade => {
      if (trade.symbol !== symbol) return;

      markers.push({
        time: trade.entryTime,
        position: trade.type === 'BUY' ? 'belowBar' : 'aboveBar',
        color: '#FF9800', // Orange
        shape: trade.type === 'BUY' ? 'arrowUp' : 'arrowDown',
        text: 'IN'
      });
    });

    // Sort markers by time as required by Lightweight Charts
    markers.sort((a, b) => (a.time as number) - (b.time as number));
    series.setMarkers(markers);

    // --- DRAW TRADE LINES (Dashed Connections) ---
    const drawLines = () => {
      if (!canvasRef.current || !chartRef.current || !candlestickSeriesRef.current) return;
      const canvas = canvasRef.current;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      // Sync canvas size
      const { clientWidth, clientHeight } = chartContainerRef.current!;
      if (canvas.width !== clientWidth || canvas.height !== clientHeight) {
        canvas.width = clientWidth;
        canvas.height = clientHeight;
        // Scale for retina if needed, but keeping simple for now
      }

      ctx.clearRect(0, 0, canvas.width, canvas.height);

      const chart = chartRef.current;
      const timeScale = chart.timeScale();
      const series = candlestickSeriesRef.current;

      history.forEach(trade => {
        if (trade.symbol !== symbol || !trade.entryTime || !trade.exitTime) return;

        // Convert Time -> X
        // timeToCoordinate expects time in seconds (as number in our case)
        const x1 = timeScale.timeToCoordinate(trade.entryTime as number);
        const x2 = timeScale.timeToCoordinate(trade.exitTime as number);

        // Convert Price -> Y
        const y1 = series.priceToCoordinate(trade.entryPrice);
        const y2 = series.priceToCoordinate(trade.exitPrice!);

        // If any coordinate is null, it means it's off-screen or invalid
        // However, Lightweight charts returns null if out of viewport? 
        // Actually it returns null if time is not in the data set usually.
        // But we should check.
        if (x1 === null || x2 === null || y1 === null || y2 === null) return;

        // Draw Dashed Line
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
        ctx.strokeStyle = '#FF9800';
        ctx.lineWidth = 1.5;
        ctx.setLineDash([5, 5]); // Dashed
        ctx.stroke();
      });
    };

    // Draw immediately
    requestAnimationFrame(drawLines);

    // Subscribe to time scale changes to re-draw
    const timeScale = chartRef.current.timeScale();
    const handleVisibleTimeRangeChange = () => {
      requestAnimationFrame(drawLines);
    };

    timeScale.subscribeVisibleTimeRangeChange(handleVisibleTimeRangeChange);

    // Also need to unbind when effect depends changed or component unmounts
    // But this effect runs on 'lastEngineUpdate'. 
    // We should clean up subscriptions? 
    // Wait, the chart instance is stable in chartRef, but we trigger this effect often.
    // If we re-subscribe every render, we get duplicate listeners. 
    // Ideally drawing logic should be in a separate effect that depends on [history] 
    // and one effect that sets up the subscription.
    // Reducing Scope: We will just call drawLines here and rely on the frequent updates for now,
    // BUT strictly we need to hook into the scrolling.

    // Better Approach:
    // Store drawLines function in a Ref so the subscription (set up once) can call it.
    (chartContainerRef.current as any).__drawTradeLines = drawLines;

  }, [core, symbol, prevDataLengthRef.current, lastEngineUpdate]); // Re-render when engine state or data length changes

  // Setup Subscription ONCE
  useEffect(() => {
    if (!chartRef.current) return;
    const onScroll = () => {
      if (chartContainerRef.current && (chartContainerRef.current as any).__drawTradeLines) {
        (chartContainerRef.current as any).__drawTradeLines();
      }
    };
    chartRef.current.timeScale().subscribeVisibleTimeRangeChange(onScroll);
    chartRef.current.timeScale().subscribeVisibleLogicalRangeChange(onScroll); // smoother
    return () => {
      // cleanup
    }
  }, []);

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

  // Handle Cursor Style for Price Picking
  useEffect(() => {
    if (!chartContainerRef.current) return;
    chartContainerRef.current.style.cursor = uiState.pickingPriceFor ? 'crosshair' : 'default';
  }, [uiState.pickingPriceFor]);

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

    // Follow Mode - Strict Snapping
    // If Live Mode is ON, we force the chart to the latest bar.
    if (uiState.followMode) {
      chartRef.current?.timeScale().scrollToPosition(0, false);
    }
  }, [replayState.isReplayMode, replayState.currentTime, symbol, uiState.followMode, timeframe, core]);

  // Indicators removed


  return (
    <div className="w-full h-full relative overflow-hidden" style={{ backgroundColor: theme.chart.background }}>
      <div ref={chartContainerRef} className="w-full h-full" />
      <canvas
        ref={canvasRef}
        className="absolute inset-0 pointer-events-none z-10"
      />
      <ChartOverlay messages={overlayMessages} />
    </div>
  );
};

export default TradingViewChart;
