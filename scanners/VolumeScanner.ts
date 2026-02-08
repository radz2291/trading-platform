import { UniversalScannerPlugin } from '../types/Scanner';

/**
 * Volume Spike Scanner v2.0
 * Upgraded to Universal Engine architecture.
 */
const VolumeScanner: UniversalScannerPlugin = {
    metadata: {
        id: 'volume-scanner',
        name: 'Volume Spike',
        description: 'Analyzes volume relative to a 30-bar moving average to detect anomalies.',
        version: '2.0.0',
        configSchema: [
            { id: 'lookback', type: 'number', label: 'Lookback Period', default: 30 },
            { id: 'threshold', type: 'number', label: 'Spike Multiplier', default: 2.0 }
        ],
        displayConfig: {
            mainRowMode: 'standard_grid',
            expandedMode: 'history',
            columnLabels: {
                value: 'Volume',
                detail: 'Anomaly Detail'
            }
        }
    },
    run: async (api) => {
        const watchlist = api.getWatchlist();
        const lookback = api.settings.lookback || 30;
        const threshold = api.settings.threshold || 2.0;

        for (const symbol of watchlist) {
            // Monitor multiple timeframes
            const tfs = ['1m', '5m', '15m', '1h'];

            for (const tf of tfs) {
                const candles = api.getCandles(symbol, tf as any, lookback + 1);
                if (candles.length < lookback) continue;

                const volumes = candles.map(c => c.volume || 0);
                const latestVol = volumes[volumes.length - 1];

                // Calculate average volume excluding the latest candle
                const sum = volumes.slice(0, -1).reduce((acc, v) => acc + v, 0);
                const avgVol = sum / (volumes.length - 1);

                const ratio = latestVol / avgVol;
                const isSpike = ratio > threshold;

                api.emit({
                    instanceId: api.instanceId,
                    symbol,
                    timeframe: tf as any,
                    value: latestVol,
                    signal: isSpike ? 'BULLISH' : 'NEUTRAL',
                    detail: isSpike
                        ? `Spike Detected: ${(ratio).toFixed(1)}x Avg`
                        : `Normal: ${(ratio).toFixed(1)}x Avg`,
                    timestamp: api.currentTime,
                    ext: {
                        avgVolume: avgVol,
                        ratio: ratio
                    }
                });
            }
        }
    }
};

export default VolumeScanner;
