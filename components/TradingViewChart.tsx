
import React, { useEffect, useRef } from 'react';
import { createChart, ColorType, CrosshairMode, IChartApi, ISeriesApi } from 'lightweight-charts';
import { Candle, IndicatorType } from '../types';
import { theme } from '../config/theme';

interface TradingViewChartProps {
  data: Candle[];
  symbol: string;
  activeIndicators: IndicatorType[];
}

const TradingViewChart: React.FC<TradingViewChartProps> = ({ data, symbol, activeIndicators }) => {
  const chartContainerRef = useRef<HTMLDivElement>(null);
  const chartRef = useRef<IChartApi | null>(null);
  const areaSeriesRef = useRef<ISeriesApi<'Area'> | null>(null);
  const indicatorSeriesRef = useRef<Map<string, ISeriesApi<'Line'>>>(new Map());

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
        visible: false,
        borderVisible: false,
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
    (chartRef as any).current.mainSeries = candlestickSeries;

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

  // Update Main Data
  useEffect(() => {
    const mainSeries = (chartRef as any).current?.mainSeries;
    if (!mainSeries || !data.length) return;

    mainSeries.setData(data);

    // Auto-scroll to latest if in replay mode or simple view
    chartRef.current?.timeScale().fitContent();
  }, [data]);

  // Update Indicators
  useEffect(() => {
    if (!chartRef.current || !data.length) return;

    // Remove existing indicator series
    indicatorSeriesRef.current.forEach(series => chartRef.current?.removeSeries(series));
    indicatorSeriesRef.current.clear();

    activeIndicators.forEach(type => {
      const period = parseInt(type.split('_')[1] || '20');
      const series = chartRef.current!.addLineSeries({
        color: theme.indicators[type],
        lineWidth: 1,
        priceLineVisible: false,
        lastValueVisible: false,
      });

      const indicatorData = data.map((cand, idx) => {
        if (idx < period) return null;
        const slice = data.slice(idx - period, idx);
        const avg = slice.reduce((sum, c) => sum + c.close, 0) / period;
        return { time: cand.time, value: avg };
      }).filter(d => d !== null);

      series.setData(indicatorData as any);
      indicatorSeriesRef.current.set(type, series);
    });
  }, [activeIndicators, data]);

  return (
    <div className="w-full h-full relative overflow-hidden" style={{ backgroundColor: theme.chart.background }}>
      <div ref={chartContainerRef} className="w-full h-full" />
    </div>
  );
};

export default TradingViewChart;
