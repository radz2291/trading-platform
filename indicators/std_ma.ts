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
            options: ['SMA', 'EMA'] // Keep simple string options for now to match current file
        },
        {
            id: 'style',
            label: 'Style',
            type: 'style',
            defaultValue: { color: '#2962FF', lineWidth: 2, lineStyle: 0 }
        }
    ],
    scope: 'symbol',
    calculate: (ctx) => {
        const period = ctx.inputs['period'] || 20;
        const sourceKey = ctx.inputs['source'] || 'close';
        const method = ctx.inputs['method'] || 'SMA';
        const style = ctx.inputs['style'] || { color: '#2962FF', lineWidth: 2, lineStyle: 0 };

        const data = ctx.mainSeries.map(c => (c as any)[sourceKey]);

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
            style: style,
            series: series
        }];
    }
};

export default MovingAverage;
