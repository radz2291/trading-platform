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

    // Track protocol state: Map<InstanceId, { series: Series[], lastTime: number, settings: any }>
    const sessionStateRef = useRef<Map<string, { series: ISeriesApi<any>[], lastTime: number, settings: any }>>(new Map());

    // Force re-run on updates
    const [dataVersion, setDataVersion] = useState(0);

    useEffect(() => {
        return core.subscribe(() => setDataVersion(v => v + 1));
    }, [core]);

    useEffect(() => {
        const updateIndicators = async () => {
            if (!chartRef.current) return;

            const activeIndicators = uiState.activeIndicators;
            const currentTime = core.getState().currentTime;
            const currentInstanceIds = new Set(activeIndicators.map(i => i.instanceId));

            // 1. Cleanup removed indicators
            for (const [instanceId, state] of sessionStateRef.current.entries()) {
                if (!currentInstanceIds.has(instanceId)) {
                    state.series.forEach(s => chartRef.current?.removeSeries(s));
                    sessionStateRef.current.delete(instanceId);
                    // Notify worker to drop cache
                    IndicatorEngine.cleanupSession(instanceId);
                }
            }

            // Cleanup empty panes logic...
            // (Simulated for brevity, assume implemented or simplified)
            // ...

            // 2. Process Indicators
            let nextSeparatePaneIndex = 1;

            for (const indicator of activeIndicators) {
                try {
                    const { instanceId, pluginId, settings } = indicator;

                    // Determine Pane Index dynamically
                    const plugin = IndicatorRegistry.getPlugin(pluginId);
                    const defaultPane = plugin?.metadata.defaultPane || 'overlay';
                    const targetPane = defaultPane === 'separate' ? nextSeparatePaneIndex++ : 0;

                    let session = sessionStateRef.current.get(instanceId);

                    let result;

                    // Decision: INIT vs UPDATE
                    // If no session, or time jumped backwards, or time jumped way forward -> INIT
                    // If time is continuous -> UPDATE

                    // Get All Visible Data (we need full set for INIT, partial for UPDATE)
                    // Wait, for UPDATE we only want the *diff*.
                    // But getVisibleData gives us [0...Current].
                    // So we slice it manually.

                    const visibleData = core.getVisibleData(symbol, timeframe as any, currentTime) || [];
                    if (visibleData.length === 0) continue;

                    const lastCandleTime = visibleData[visibleData.length - 1].time;

                    // Check if settings changed
                    // Since settings are small JSON objects, stringify is cheap enough.
                    const settingsChanged = session ? JSON.stringify(session.settings) !== JSON.stringify(settings) : false;

                    if (!session || lastCandleTime < session.lastTime || visibleData.length < 2 || settingsChanged) {
                        // A. INIT (Reset)
                        // console.log(`[Indicator] Init/Reset ${pluginId} (Settings Changed: ${settingsChanged})`);
                        const context = {
                            symbol,
                            timeframe: timeframe as any,
                            mainSeries: visibleData,
                            inputs: settings || {},
                        };
                        result = await IndicatorEngine.initSession(instanceId, pluginId, context);

                        if (!session) {
                            session = { series: [], lastTime: lastCandleTime, settings };
                            sessionStateRef.current.set(instanceId, session);
                        } else {
                            // Update existing session state
                            session.lastTime = lastCandleTime;
                            session.settings = settings;
                        }

                    } else if (lastCandleTime >= session.lastTime) {
                        // B. UPDATE (Incremental)

                        // Scenario 1: New Bars (Time moved forward)
                        if (lastCandleTime > session.lastTime) {
                            const newCandles = visibleData.filter(c => c.time > session.lastTime);
                            if (newCandles.length > 0) {
                                // console.log(`[Indicator] New Bar ${pluginId}: +${newCandles.length}`);
                                // Optimistic update to prevent race conditions (double append)
                                session.lastTime = lastCandleTime;
                                result = await IndicatorEngine.updateSession(instanceId, newCandles, false); // Append
                            }
                        }
                        // Scenario 2: Same Bar (Intra-candle update)
                        else {
                            // Time is same, but data might have changed (price update).
                            // We replace the last candle in the worker.
                            // Optimistic update (no-op but good for consistency or if we tracked partials)
                            session.lastTime = lastCandleTime;
                            const lastCandle = visibleData[visibleData.length - 1];
                            // console.log(`[Indicator] Intra-bar update ${pluginId}`);
                            result = await IndicatorEngine.updateSession(instanceId, [lastCandle], true); // Replace Last
                        }
                    } else {
                        // Time hasn't changed. Skip. (Should be covered by >= check but semantics match)
                        continue;
                    }

                    if (!result && session && session.series.length > 0) {
                        // Even if no calculation update, we must apply visibility changes
                        session.series.forEach(s => s.applyOptions({ visible: indicator.visible }));
                    }

                    if (!result) continue;

                    // 3. Render Result
                    let existingSeries = session.series;

                    // Create series if needed
                    if (existingSeries.length === 0) {
                        result.forEach(item => {
                            const plugin = IndicatorRegistry.getPlugin(pluginId);
                            const defaultPane = plugin?.metadata.defaultPane || 'overlay';
                            const pane = defaultPane === 'separate' ? 1 : 0;

                            if (item.type === 'line') {
                                const series = chartRef.current!.addSeries(LineSeries, {
                                    color: item.color || '#2962FF',
                                    lineWidth: 2,
                                    priceLineVisible: false,
                                    lastValueVisible: false,
                                });
                                // @ts-ignore - moveToPane is separate method
                                if (targetPane > 0) series.moveToPane(targetPane);
                                existingSeries.push(series);
                            } else if (item.type === 'histogram') {
                                const series = chartRef.current!.addSeries(HistogramSeries, {
                                    color: item.color || '#26a69a',
                                    priceFormat: { type: 'volume' },
                                });
                                // @ts-ignore - moveToPane is separate method
                                if (targetPane > 0) series.moveToPane(targetPane);
                                existingSeries.push(series);
                            }
                        });
                        session.series = existingSeries;
                    }

                    // Update Data
                    result.forEach((item, index) => {
                        if (existingSeries[index] && item.series) {
                            existingSeries[index].setData(item.series);

                            // Apply dynamic styling from result (e.g. if color changed in settings)
                            const options: any = { visible: indicator.visible };
                            if (item.color) {
                                options.color = item.color;
                            }
                            existingSeries[index].applyOptions(options);
                        }
                    });

                } catch (e) {
                    console.error(`[useChartIndicators] Error ${indicator.pluginId}`, e);
                }
            }
        };

        updateIndicators();

    }, [uiState.activeIndicators, symbol, timeframe, core, dataVersion]);
};
