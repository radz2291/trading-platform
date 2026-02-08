import React, { useLayoutEffect, useRef } from 'react';
import { IChartApi, ISeriesApi, LineSeries, HistogramSeries } from 'lightweight-charts';
import { IndicatorRegistry } from '../../services/indicators/IndicatorRegistry';
import { IndicatorResultItem } from '../../types/Indicator';

interface IndicatorSessionState {
    settings: any;
    results: IndicatorResultItem[];
}

export const useIndicatorRenderer = (
    chartRef: React.MutableRefObject<IChartApi | null>,
    activeIndicators: any[],
    sessions: Map<string, IndicatorSessionState>,
    version: number
) => {
    // Map<InstanceId, ISeriesApi<any>[]>
    const rendererState = useRef<Map<string, ISeriesApi<any>[]>>(new Map());

    React.useLayoutEffect(() => {
        if (!chartRef.current) return;

        const currentInstanceIds = new Set(activeIndicators.map(i => i.instanceId));

        // 1. Cleanup Removed Series
        for (const [id, seriesList] of rendererState.current.entries()) {
            if (!currentInstanceIds.has(id)) {
                seriesList.forEach(s => chartRef.current?.removeSeries(s));
                rendererState.current.delete(id);
            }
        }

        // 2. Render / Update Logic
        let nextSeparatePaneIndex = 1;

        activeIndicators.forEach(indicator => {
            const { instanceId, pluginId, visible } = indicator;

            // Determine Pane
            const plugin = IndicatorRegistry.getPlugin(pluginId);
            const defaultPane = plugin?.metadata.defaultPane || 'overlay';
            const targetPane = defaultPane === 'separate' ? nextSeparatePaneIndex++ : 0;

            const session = sessions.get(instanceId);
            // If no results yet (worker busy or filtered out), clear existing series to prevent stale data
            if (!session || !session.results) {
                const existingSeries = rendererState.current.get(instanceId);
                if (existingSeries) {
                    existingSeries.forEach(s => s.setData([]));
                }
                return;
            }

            let existingSeries = rendererState.current.get(instanceId);

            // A. Create Series (if missing)
            if (!existingSeries || existingSeries.length === 0) {
                existingSeries = [];
                session.results.forEach(item => {
                    let series: ISeriesApi<any> | undefined;

                    if (item.type === 'line') {
                        series = chartRef.current!.addSeries(LineSeries, {
                            color: item.color || '#2962FF',
                            lineWidth: 2,
                            priceLineVisible: false,
                            lastValueVisible: false,
                            priceFormat: {
                                type: 'price',
                                precision: item.precision || 2,
                                minMove: 1 / Math.pow(10, item.precision || 2),
                            }
                        });
                    } else if (item.type === 'histogram') {
                        series = chartRef.current!.addSeries(HistogramSeries, {
                            color: item.color || '#26a69a',
                            priceFormat: { type: 'volume' },
                        });
                    }

                    if (series) {
                        // @ts-ignore - moveToPane valid in v5
                        if (targetPane > 0) series.moveToPane(targetPane);
                        existingSeries!.push(series);
                    }
                });
                rendererState.current.set(instanceId, existingSeries);
            }

            // B. Update Data & Styles
            session.results.forEach((item, index) => {
                if (existingSeries && existingSeries[index] && item.series) {
                    const s = existingSeries[index];

                    // Optimization: Only setData if length changed or new bar? 
                    // LWC setData handles diffing reasonably well, or we can trust the 'version' trigger.
                    s.setData(item.series);

                    // Dynamic Options
                    const options: any = { visible };

                    if (item.style) {
                        options.color = item.style.color;
                        options.lineWidth = item.style.lineWidth;
                        options.lineStyle = item.style.lineStyle;
                    } else if (item.color) {
                        options.color = item.color;
                    }

                    if (item.precision !== undefined) {
                        // LWC v4/v5: priceFormat cannot be updated via applyOptions usually, 
                        // but let's try or we might need to recreate series if precision changes.
                        // Actually, applyOptions DOES support priceFormat in some versions, but often it's static.
                        // If it fails, we might need a stricter Check. 
                        // For now, let's assume it's set on creation. If we need dynamic update, we'll need to check the docs.
                        // Lightweight Charts 4.0+ allows updating priceFormat via applyOptions.
                        options.priceFormat = {
                            type: 'price',
                            precision: item.precision,
                            minMove: 1 / Math.pow(10, item.precision),
                        };
                    }

                    s.applyOptions(options);
                }
            });
        });

    }, [chartRef, activeIndicators, sessions, version]);
};
