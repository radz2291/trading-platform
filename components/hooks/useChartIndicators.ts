import { useEffect, useRef } from 'react';
import { IChartApi, ISeriesApi, LineSeries, HistogramSeries } from 'lightweight-charts';
import { useEngine } from '../../context/EngineContext';
import { useUI } from '../../context/UIContext';
import { IndicatorEngine } from '../../services/indicators/IndicatorEngine';
import { IndicatorRegistry } from '../../services/indicators/IndicatorRegistry';
import { IndicatorResultItem } from '../../types/Indicator';

interface UseChartIndicatorsProps {
    chartRef: React.MutableRefObject<IChartApi | null>;
    symbol: string;
    timeframe: string;
}

export const useChartIndicators = ({ chartRef, symbol, timeframe }: UseChartIndicatorsProps) => {
    const { state: uiState } = useUI();
    const { core } = useEngine();

    // Track series instances by indicator ID
    // Map<IndicatorID, SeriesApi[]>
    const indicatorSeriesRef = useRef<Map<string, ISeriesApi<any>[]>>(new Map());

    useEffect(() => {
        const updateIndicators = async () => {
            if (!chartRef.current) return;

            const activeIds = uiState.activeIndicators;

            // 1. Cleanup removed indicators
            const currentIds = new Set(activeIds);
            for (const [id, seriesList] of indicatorSeriesRef.current.entries()) {
                if (!currentIds.has(id)) {
                    seriesList.forEach(s => chartRef.current?.removeSeries(s));
                    indicatorSeriesRef.current.delete(id);
                }
            }

            // 2. Update/Add active indicators
            for (const id of activeIds) {
                try {
                    // Extract Data from Core
                    const candles = core.getAllData(symbol, timeframe as any) || [];

                    const context = {
                        symbol,
                        timeframe: timeframe as any,
                        mainSeries: candles,
                        inputs: {}, // TODO: Get from UI config
                    };

                    const result = await IndicatorEngine.runIndicator(id, context);

                    if (!result) continue;

                    // existing series for this indicator
                    let existingSeries = indicatorSeriesRef.current.get(id);

                    // If no series exist (first load), create them
                    if (!existingSeries) {
                        existingSeries = [];

                        result.forEach(item => {
                            // Determine pane from metadata
                            const plugin = IndicatorRegistry.getPlugin(id);
                            const defaultPane = plugin?.metadata.defaultPane || 'overlay';
                            const pane = defaultPane === 'separate' ? 1 : 0;

                            if (item.type === 'line') {
                                const series = chartRef.current!.addSeries(LineSeries, {
                                    color: item.color || '#2962FF',
                                    title: item.title || id,
                                    lineWidth: 2,
                                    priceLineVisible: false,
                                    lastValueVisible: false,
                                    // pane, // Try option first
                                });
                                // Explicitly move to pane to match User's working example preference
                                if (pane > 0) {
                                    // @ts-ignore - moveToPane is valid in runtime v5
                                    series.moveToPane(pane);
                                    // Also set price scale logic if needed, but defaults are usually fine for separate pane
                                }
                                existingSeries!.push(series);
                            } else if (item.type === 'histogram') {
                                const series = chartRef.current!.addSeries(HistogramSeries, {
                                    color: item.color || '#26a69a',
                                    title: item.title || id,
                                    priceFormat: { type: 'volume' },
                                    // pane,
                                });
                                if (pane > 0) {
                                    // @ts-ignore
                                    series.moveToPane(pane);
                                }
                                existingSeries!.push(series);
                            }
                        });

                        indicatorSeriesRef.current.set(id, existingSeries);
                    }

                    // Update data for each series
                    result.forEach((item, index) => {
                        if (existingSeries && existingSeries[index] && item.series) {
                            existingSeries[index].setData(item.series);
                        }
                    });

                } catch (e) {
                    console.error(`[useChartIndicators] Failed to update ${id}`, e);
                }
            }
        };

        updateIndicators();

    }, [uiState.activeIndicators, symbol, timeframe, core]); // Re-run when inputs change
};
