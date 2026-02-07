import { ScannerPlugin, ScannerContext } from '../types/Scanner';

const RsiScanner: ScannerPlugin = {
    metadata: {
        id: 'rsi_scanner',
        name: 'RSI Divergence',
        description: 'Scans for RSI oversold (<30) or overbought (>70) conditions.',
        version: '1.0.0',
        timeframes: ['1m', '5m', '15m', '1h']
    },
    calculate: (context: ScannerContext) => {
        const prices = context.candles.map(c => c.close);
        if (prices.length < 14) return 'NEUTRAL';

        const rsiValues = context.utils.rsi(prices, 14);
        const lastRsi = rsiValues[rsiValues.length - 1];

        if (lastRsi > 70) return { value: lastRsi, signal: 'BEARISH' };
        if (lastRsi < 30) return { value: lastRsi, signal: 'BULLISH' };

        return { value: lastRsi, signal: 'NEUTRAL' };
    }
};

export default RsiScanner;
