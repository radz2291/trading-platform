import React, { useEffect, useRef } from 'react';
import { createChart, ColorType, CrosshairMode, IChartApi, ISeriesApi, CandlestickSeries } from 'lightweight-charts';
import { Candle, IndicatorType, Timeframe } from '../types';
import { theme } from '../config/theme';
import { useReplay } from '../context/ReplayContext';
import { useEngine } from '../context/EngineContext';
import { useUI } from '../context/UIContext';
import { ChartOverlay } from './ChartOverlay';
import { useChartBehavior } from '../hooks/useChartBehavior';
import { useTradeVisuals } from './hooks/useTradeVisuals';
import { useChartInteractions } from './hooks/useChartInteractions';
import { useChartSubscription } from './hooks/useChartSubscription';
import { useChartIndicators } from './hooks/useChartIndicators';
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
  const prevTfRef = useRef<Timeframe | undefined>(undefined);
  const prevDataLengthRef = useRef<number>(0);
  const prevLastTimeRef = useRef<number>(0);

  // Trade Lines Overlay Canvas
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const [isChartReady, setIsChartReady] = React.useState(false);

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
        panes: {
          enableResize: true,
        },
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

    const candlestickSeries = chart.addSeries(CandlestickSeries, {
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
    setIsChartReady(true);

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

  // 3. Interactions Hook
  useChartInteractions({
    chartRef,
    seriesRef: candlestickSeriesRef,
    uiState,
    replayState,
    seek,
    setIsSelectBarMode,
    setFollowMode,
    timeframe
  });

  // 2. Data/Visuals Hook
  // We pass 'isChartReady' as a key dependency implicitly via re-render logic,
  // but to be explicit we could pass it. The hook checks strict readiness.
  useTradeVisuals({
    core,
    chartRef,
    seriesRef: candlestickSeriesRef,
    canvasRef,
    chartContainerRef,
    symbol,
    isChartReady
  });

  // Setup Subscription ONCE - Removed as handled by hooks? 
  // Wait, useTradeVisuals handles Trade Lines. 
  // What about "onScroll" for other things? 
  // The old code had:
  // if (chartContainerRef.current && (chartContainerRef.current as any).__drawTradeLines)
  // This was purely for the trade lines. So we can remove it.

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

  // 4. Data Subscription Hook (Passive View Sync)
  useChartSubscription({
    core,
    chartRef,
    seriesRef: candlestickSeriesRef,
    symbol,
    timeframe,
    replayState,
    uiState: {
      chartSettings: uiState.chartSettings,
      followMode: uiState.followMode
    },
    isChartReady,
    prevSymbolRef,
    prevTfRef,
    prevDataLengthRef,
    prevLastTimeRef
  });

  // 5. Indicators Hook
  useChartIndicators({
    chartRef,
    symbol,
    timeframe
  });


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
