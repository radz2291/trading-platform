import { UniversalScannerPlugin } from '../types/Scanner';

/**
 * PingScanner v2.0
 * A test plugin for the Universal Scanner Engine.
 */
const PingScanner: UniversalScannerPlugin = {
    metadata: {
        id: 'ping-scanner',
        name: 'System Ping (v2)',
        description: 'Verifies the Universal Scanner Engine v2 pipeline.',
        configSchema: [
            { id: 'interval', type: 'number', label: 'Ping Every (ticks)', default: 1 }
        ]
    },
    run: async (api) => {
        const watchlist = api.getWatchlist();

        // Muscles Verification: Fetch data for each symbol
        for (const symbol of watchlist) {
            const candles = api.getCandles(symbol, '1h', 5);
            if (candles.length > 0) {
                api.emit({
                    instanceId: api.instanceId,
                    symbol,
                    timeframe: '1h',
                    value: candles[candles.length - 1].close,
                    signal: 'NEUTRAL',
                    detail: `Muscles Live: ${candles.length} candles synced`,
                    timestamp: api.currentTime
                });
            }
        }
    }
};

export default PingScanner;
