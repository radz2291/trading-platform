import { IndicatorPlugin } from '../types/Indicator';

const DemoRSI: IndicatorPlugin = {
    metadata: {
        id: 'demo-rsi',
        name: 'Demo RSI',
        description: 'Relative Strength Index',
        group: 'Oscillator',
        version: '1.0.0',
        defaultPane: 'separate'
    },
    inputSchema: [
        { id: 'period', label: 'Length', type: 'number', defaultValue: 14, min: 1, max: 100 },
        { id: 'source', label: 'Source', type: 'source', defaultValue: 'close' }
    ],
    scope: 'symbol',
    calculate: (ctx) => {
        const period = ctx.inputs['period'] || 14;
        const source = ctx.inputs['source'] || 'close';

        // Calculates RSI
        // 1. Calculate Change (Current - Prev)
        // 2. Separate Gains and Losses
        // 3. Calculate avg Gain/Loss (Smoothed)
        // 4. RS = AvgGain / AvgLoss
        // 5. RSI = 100 - (100 / (1 + RS))

        const data = ctx.mainSeries;
        const result = [];

        let avgGain = 0;
        let avgLoss = 0;

        // Initialize First Avg Gain/Loss
        for (let i = 1; i <= period; i++) {
            const change = data[i][source] - data[i - 1][source];
            if (change > 0) avgGain += change;
            else avgLoss += Math.abs(change);
        }
        avgGain /= period;
        avgLoss /= period;

        // First RSI
        let rs = avgGain / avgLoss;
        let rsi = 100 - (100 / (1 + rs));
        result.push({ time: data[period].time, value: rsi });

        // Subsequent measurements (Smoothed)
        for (let i = period + 1; i < data.length; i++) {
            const change = data[i][source] - data[i - 1][source];
            let gain = change > 0 ? change : 0;
            let loss = change < 0 ? Math.abs(change) : 0;

            avgGain = ((avgGain * (period - 1)) + gain) / period;
            avgLoss = ((avgLoss * (period - 1)) + loss) / period;

            rs = avgGain / avgLoss;
            rsi = 100 - (100 / (1 + rs));

            result.push({ time: data[i].time, value: rsi });
        }

        return [{
            type: 'line', // For V0.3 we plot as line on main chart or overlay
            title: `RSI ${period}`,
            color: '#7E57C2',
            series: result
        }];
    }
};

export default DemoRSI;
