import { useEffect, useRef, useState } from 'react';
import { useEngine } from '../../context/EngineContext';
import { useUI } from '../../context/UIContext';
import { IndicatorEngine } from '../../services/indicators/IndicatorEngine';
import { IndicatorResultItem } from '../../types/Indicator';

interface SessionState {
    lastTime: number;
    timeframe: string;
    settings: any;
    results: IndicatorResultItem[]; // Store the LATEST calculation result
}

export const useIndicatorSession = (symbol: string, timeframe: string) => {
    const { state: uiState } = useUI();
    const { core } = useEngine();

    // Map<InstanceId, SessionState>
    const sessionRef = useRef<Map<string, SessionState>>(new Map());

    // We need a way to notify the renderer that new results are ready.
    // A simple state increment is enough to trigger a re-render in the consumer.
    const [resultVersion, setResultVersion] = useState(0);

    // Force re-run on engine updates (new candles)
    const [dataVersion, setDataVersion] = useState(0);

    useEffect(() => {
        return core.subscribe(() => setDataVersion(v => v + 1));
    }, [core]);

    useEffect(() => {
        const processIndicators = async () => {
            const activeIndicators = uiState.activeIndicators;
            const currentTime = core.getState().currentTime;

            // 1. Cleanup removed sessions
            const currentInstanceIds = new Set(activeIndicators.map(i => i.instanceId));
            for (const [id] of sessionRef.current.entries()) {
                if (!currentInstanceIds.has(id)) {
                    sessionRef.current.delete(id);
                    IndicatorEngine.cleanupSession(id);
                }
            }

            // 2. Process each indicator
            const visibleData = core.getVisibleData(symbol, timeframe as any, currentTime) || [];
            if (visibleData.length === 0) return;

            const lastCandleTime = visibleData[visibleData.length - 1].time;
            let hasUpdates = false;

            for (const indicator of activeIndicators) {
                const { instanceId, pluginId, settings } = indicator;
                let session = sessionRef.current.get(instanceId);
                let result: IndicatorResultItem[] | undefined;

                const settingsChanged = session ? JSON.stringify(session.settings) !== JSON.stringify(settings) : false;

                const timeframeChanged = session ? session.timeframe !== timeframe : false;

                // A. INIT (Reset)
                if (!session || lastCandleTime < session.lastTime || visibleData.length < 2 || settingsChanged || timeframeChanged) {
                    const context = {
                        symbol,
                        timeframe: timeframe as any,
                        mainSeries: visibleData,
                        inputs: settings || {},
                    };
                    result = await IndicatorEngine.initSession(instanceId, pluginId, context);

                    if (!session) {
                        session = { lastTime: lastCandleTime, timeframe, settings, results: [] };
                        sessionRef.current.set(instanceId, session);
                    } else {
                        session.lastTime = lastCandleTime;
                        session.timeframe = timeframe;
                        session.settings = settings;
                    }
                }
                // B. UPDATE (Incremental)
                else if (lastCandleTime >= session.lastTime) {
                    if (lastCandleTime > session.lastTime) {
                        const newCandles = visibleData.filter(c => c.time > session.lastTime);
                        if (newCandles.length > 0) {
                            session.lastTime = lastCandleTime;
                            result = await IndicatorEngine.updateSession(instanceId, newCandles, false); // Append
                        }
                    } else {
                        // Intra-bar
                        session.lastTime = lastCandleTime;
                        const lastCandle = visibleData[visibleData.length - 1];
                        result = await IndicatorEngine.updateSession(instanceId, [lastCandle], true); // Replace Last
                    }
                }

                if (result) {
                    session.results = result; // Update cache
                    hasUpdates = true;
                }
            }

            if (hasUpdates) {
                setResultVersion(v => v + 1);
            }
        };

        processIndicators();
    }, [uiState.activeIndicators, symbol, timeframe, dataVersion, core]);

    // Filter out sessions that don't match the current timeframe
    // This prevents stale data from the previous timeframe being displayed while the new one is calculating
    const validSessions = new Map<string, SessionState>();
    for (const [id, session] of sessionRef.current.entries()) {
        if (session.timeframe === timeframe) {
            validSessions.set(id, session);
        }
    }

    return {
        sessions: validSessions,
        version: resultVersion
    };
};
