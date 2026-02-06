import { useEffect, useRef, useState } from 'react';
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
    // Track series instances by indicator ID
    // Map<IndicatorID, SeriesApi[]>
    const indicatorSeriesRef = useRef<Map<string, ISeriesApi<any>[]>>(new Map());

    // Force re-run when engine updates (e.g. data loaded, new tick)
    const [dataVersion, setDataVersion] = useState(0);

    useEffect(() => {
        return core.subscribe(() => {
            // We could optimize this to only update on relevant changes,
            // but for now, we want to react to everything (ticks, loads).
            // Using functional update to avoid stale closures if we used that, 
            // though here we just increment.
            setDataVersion(v => v + 1);
        });
    }, [core]);

    useEffect(() => {
        const updateIndicators = async () => {
            if (!chartRef.current) return;

            const activeIndicators = uiState.activeIndicators;

            // 1. Cleanup removed indicators
            const currentInstanceIds = new Set(activeIndicators.map(i => i.instanceId));
            let removedAny = false;

            for (const [instanceId, seriesList] of indicatorSeriesRef.current.entries()) {
                if (!currentInstanceIds.has(instanceId)) {
                    seriesList.forEach(s => chartRef.current?.removeSeries(s));
                    indicatorSeriesRef.current.delete(instanceId);
                    removedAny = true;
                }
            }

            // Hack: Clean up empty panes if no separate-pane indicators remain
            // Lightweight Charts sometimes leaves an empty pane 1 if the heater series is removed.
            if (removedAny) {
                const hasSeparatePaneIndicators = activeIndicators.some(ind => {
                    const plugin = IndicatorRegistry.getPlugin(ind.pluginId);
                    return plugin?.metadata.defaultPane === 'separate';
                });

                if (!hasSeparatePaneIndicators) {
                    try {
                        // Attempt strict cleanup of Pane 1 if it persists
                        // @ts-ignore - Internal or extended API check
                        if (typeof chartRef.current.removePane === 'function') {
                            // @ts-ignore
                            chartRef.current.removePane(1);
                        }
                    } catch (e) {
                        // ignore
                    }
                }
            }

            // 2. Update/Add active indicators
            for (const indicator of activeIndicators) {
                try {
                    const { instanceId, pluginId, settings } = indicator;

                    // Extract Data from Core - RESPECTING REPLAY TIME
                    // We use getVisibleData which handles "Intra-Candle Synthesis"
                    // This ensures indicators calculate on the *partial* last candle, not the completed future one.
                    const currentTime = core.getState().currentTime;
                    const candles = core.getVisibleData(symbol, timeframe as any, currentTime) || [];

                    // Simple guard: if no data, we can't really calculate indicators effectively
                    if (candles.length === 0) continue;

                    const context = {
                        symbol,
                        timeframe: timeframe as any,
                        mainSeries: candles,
                        inputs: settings || {}, // Pass user settings
                    };

                    const result = await IndicatorEngine.runIndicator(pluginId, context);

                    if (!result) continue;

                    // existing series for this indicator INSTANCE
                    let existingSeries = indicatorSeriesRef.current.get(instanceId);

                    // If no series exist (first load), create them
                    if (!existingSeries) {
                        existingSeries = [];

                        result.forEach(item => {
                            // Determine pane from metadata
                            const plugin = IndicatorRegistry.getPlugin(pluginId);
                            const defaultPane = plugin?.metadata.defaultPane || 'overlay';
                            const pane = defaultPane === 'separate' ? 1 : 0;

                            if (item.type === 'line') {
                                const series = chartRef.current!.addSeries(LineSeries, {
                                    color: item.color || '#2962FF',
                                    title: item.title || pluginId,
                                    lineWidth: 2,
                                    priceLineVisible: false,
                                    lastValueVisible: false,
                                    // pane, // Try option first
                                });
                                // Explicitly move to pane to match User's working example preference
                                if (pane > 0) {
                                    // @ts-ignore - moveToPane is valid in runtime v5
                                    series.moveToPane(pane);
                                }
                                existingSeries!.push(series);
                            } else if (item.type === 'histogram') {
                                const series = chartRef.current!.addSeries(HistogramSeries, {
                                    color: item.color || '#26a69a',
                                    title: item.title || pluginId,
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

                        indicatorSeriesRef.current.set(instanceId, existingSeries);
                    }

                    // Update data for each series
                    result.forEach((item, index) => {
                        if (existingSeries && existingSeries[index] && item.series) {
                            existingSeries[index].setData(item.series);

                            // Also update style if changed (e.g. color from settings)
                            // Ideally, we binding settings to style options here
                            if (item.color) {
                                existingSeries[index].applyOptions({ color: item.color });
                            }
                        }
                    });

                } catch (e) {
                    console.error(`[useChartIndicators] Failed to update ${indicator.pluginId}`, e);
                }
            }
        };

        updateIndicators();

    }, [uiState.activeIndicators, symbol, timeframe, core, dataVersion]); // Re-run when inputs change or data updates
};
