import { IndicatorPlugin } from '../types/Indicator';

const MovingAverage: IndicatorPlugin = {
    metadata: {
        id: 'std-ma',
        name: 'Moving Average',
        description: 'Simple or Exponential Moving Average',
        group: 'Trend',
        version: '1.0.0',
        defaultPane: 'overlay'
    },
    inputSchema: [
        { id: 'period', label: 'Length', type: 'number', defaultValue: 20, min: 1 },
        { id: 'source', label: 'Source', type: 'source', defaultValue: 'close' },
        {
            id: 'method',
            label: 'Method',
            type: 'select',
            defaultValue: 'SMA',
            options: ['SMA', 'EMA']
        },
        { id: 'color', label: 'Color', type: 'color', defaultValue: '#2962FF' }
    ],
    scope: 'symbol',
    calculate: (ctx) => {
        const period = ctx.inputs['period'] || 20;
        const sourceKey = ctx.inputs['source'] || 'close';
        const method = ctx.inputs['method'] || 'SMA';
        const color = ctx.inputs['color'] || '#2962FF';

        const data = ctx.mainSeries.map(c => c[sourceKey]);

        let maValues: number[] = [];

        if (method === 'EMA') {
            maValues = ctx.utils.ema(data, period);
        } else {
            maValues = ctx.utils.sma(data, period);
        }

        // Map back to time/value series
        const series = ctx.mainSeries.map((c, i) => ({
            time: c.time,
            value: maValues[i]
        })).filter(d => !isNaN(d.value));

        return [{
            type: 'line',
            title: `${method} ${period}`,
            color: color,
            series: series
        }];
    }
};

export default MovingAverage;
