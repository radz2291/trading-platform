import { IndicatorPlugin } from '../types/Indicator';

const DemoSMA: IndicatorPlugin = {
    metadata: {
        id: 'demo-sma',
        name: 'Demo SMA',
        description: 'A simple Moving Average for demonstration.',
        group: 'Trend',
        version: '1.0.0'
    },
    inputSchema: [
        { id: 'period', label: 'Length', type: 'number', defaultValue: 14, min: 1, max: 200 },
        { id: 'source', label: 'Source', type: 'source', defaultValue: 'close' }
    ],
    scope: 'symbol',
    calculate: (ctx) => {
        const period = ctx.inputs['period'] || 14;
        const source = ctx.inputs['source'] || 'close';

        // Helper for simple SMA
        const calculateSMA = (data: any[], count: number) => {
            const result = [];
            for (let i = 0; i < data.length; i++) {
                if (i < count - 1) {
                    // Not enough data
                    // result.push({ time: data[i].time, value: NaN }); // Optional: explicit NaN or skip
                    continue;
                }

                let sum = 0;
                for (let j = 0; j < count; j++) {
                    sum += data[i - j][source];
                }
                result.push({ time: data[i].time, value: sum / count });
            }
            return result;
        };

        const smaData = calculateSMA(ctx.mainSeries, period);

        return [{
            type: 'line',
            title: `SMA ${period}`,
            color: '#2962FF',
            series: smaData
        }];
    }
};

export default DemoSMA;
