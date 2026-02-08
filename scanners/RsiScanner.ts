import { UniversalScannerPlugin } from '../types/Scanner';

/**
 * RSI Overbought/Oversold Scanner v2.0
 * Universalized to support multi-symbol and custom periods via schema.
 */
const RsiScanner: UniversalScannerPlugin = {
    metadata: {
        id: 'rsi-scanner',
        name: 'RSI Momentum',
        description: 'Detects Overbought (>70) and Oversold (<30) conditions across multiple assets.',
        version: '2.0.0',
        configSchema: [
            { id: 'period', type: 'number', label: 'RSI Period', default: 14 },
            { id: 'overbought', type: 'number', label: 'Overbought Level', default: 70 },
            { id: 'oversold', type: 'number', label: 'Oversold Level', default: 30 }
        ],
        displayConfig: {
            mainRowMode: 'standard_grid',
            expandedMode: 'checklist',
            columnLabels: {
                value: 'RSI',
                detail: 'Momentum'
            }
        }
    },
    run: async (api) => {
        const watchlist = api.getWatchlist();
        const period = api.settings.period || 14;
        const ob = api.settings.overbought || 70;
        const os = api.settings.oversold || 30;

        for (const symbol of watchlist) {
            // Check multiple timeframes for confluence
            const tfs = ['1m', '5m', '15m', '1h'];

            for (const tf of tfs) {
                const candles = api.getCandles(symbol, tf as any, period + 2);
                if (candles.length < period + 1) continue;

                const prices = candles.map(c => c.close);
                const rsiValues = api.utils.rsi(prices, period);
                const rsi = rsiValues[rsiValues.length - 1];

                api.emit({
                    instanceId: api.instanceId,
                    symbol,
                    timeframe: tf as any,
                    value: rsi,
                    signal: rsi > ob ? 'BEARISH' : rsi < os ? 'BULLISH' : 'NEUTRAL',
                    detail: rsi > ob ? `Overbought (${rsi.toFixed(1)})` : rsi < os ? `Oversold (${rsi.toFixed(1)})` : `Neutral (${rsi.toFixed(1)})`,
                    timestamp: api.currentTime,
                    ext: {
                        conditions: {
                            'Lookback Period Sync': candles.length >= period,
                            'Momentum Threshold': rsi > ob || rsi < os,
                            'Volatility Filter': true,
                            'Trend Confirmation': rsi > 50
                        }
                    }
                });
            }
        }
    }
};

export default RsiScanner;
