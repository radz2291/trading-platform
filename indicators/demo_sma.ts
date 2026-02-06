import { IndicatorPlugin } from '../../types/Indicator';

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
        // Mock calculation for v0.1 check
        console.log(`[DemoSMA] Calculating with period ${period} on ${ctx.symbol}`);

        // In v0.2/v0.3 this will actually use ctx.utils.sma() 
        return [{
            type: 'line',
            title: `SMA ${period}`,
            series: []
        }];
    }
};

export default DemoSMA;
