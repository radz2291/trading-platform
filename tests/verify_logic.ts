
interface Candle {
    time: number;
    open: number;
    high: number;
    low: number;
    close: number;
    volume?: number;
}

type Timeframe = '1m' | '5m' | '15m' | '30m' | '1h' | '4h' | '1d' | '1w' | '1mn';

const TF_SECONDS: Record<Timeframe, number> = {
    '1m': 60,
    '5m': 300,
    '15m': 900,
    '30m': 1800,
    '1h': 3600,
    '4h': 14400,
    '1d': 86400,
    '1w': 604800,
    '1mn': 2592000,
};

class ReplayEngine {
    constructor(private history: Record<string, Candle[]> = {}) { }

    getVisibleHistory(timeframe: Timeframe, currentTime: number): Candle[] {
        const data = this.history[timeframe] || [];
        const dur = TF_SECONDS[timeframe];
        const closed = data.filter(c => c.time + dur <= currentTime);

        if (timeframe === '1m') {
            const current1m = (this.history['1m'] || []).find(c => c.time === currentTime);
            if (current1m) return [...closed, current1m];
            return closed;
        }

        const tfs: Timeframe[] = ['1m', '5m', '15m', '30m', '1h', '4h', '1d', '1w', '1mn'];
        const currentIdx = tfs.indexOf(timeframe);
        const subTfs = tfs.slice(0, currentIdx).reverse();

        const periodStart = Math.floor(currentTime / dur) * dur;

        for (const subTf of subTfs) {
            const subData = this.history[subTf] || [];
            const ticks = subData.filter(c => c.time >= periodStart && c.time <= currentTime);

            if (ticks.length > 0) {
                const forming: Candle = {
                    time: periodStart,
                    open: ticks[0].open,
                    high: Math.max(...ticks.map(t => t.high)),
                    low: Math.min(...ticks.map(t => t.low)),
                    close: ticks[ticks.length - 1].close,
                    volume: ticks.reduce((sum, t) => sum + (t.volume || 0), 0)
                };
                return [...closed, forming];
            }
        }

        return closed;
    }
}

// TEST CASE
const m15Data: Candle[] = [
    { time: 3600, open: 100, high: 105, low: 95, close: 102 },
    { time: 4500, open: 102, high: 110, low: 100, close: 108 }
];
const complexHistory = {
    '1h': [{ time: 3600, open: 100, high: 120, low: 80, close: 110 }],
    '15m': m15Data
};

const engine = new ReplayEngine(complexHistory);
const visible = engine.getVisibleHistory('1h', 4800);

console.log('Test: Build 1h from M15 when M1 is missing');
if (visible.length === 1 && visible[0].time === 3600 && visible[0].close === 108 && visible[0].high === 110) {
    console.log('✅ PASS');
} else {
    console.log('❌ FAIL');
    console.log('Result:', JSON.stringify(visible, null, 2));
    process.exit(1);
}
