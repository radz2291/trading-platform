import { IndicatorPlugin, LineStyle } from '../types/Indicator';
import { calculateATR } from './lib/atr';

const ATR: IndicatorPlugin = {
    metadata: {
        id: 'std-atr',
        name: 'Average True Range',
        description: 'Volatility Indicator',
        group: 'Volatility',
        version: '1.0.0',
        defaultPane: 'separate'
    },
    inputSchema: [
        { id: 'period', label: 'Period', type: 'number', defaultValue: 14, min: 1 },
        {
            id: 'style',
            label: 'Style',
            type: 'style',
            defaultValue: { color: '#B71C1C', lineWidth: 2, lineStyle: LineStyle.Solid }
        }
    ],
    scope: 'symbol',
    calculate: (ctx) => {
        const period = ctx.inputs['period'] || 14;
        const style = ctx.inputs['style'];

        const high = ctx.mainSeries.map(d => d.high);
        const low = ctx.mainSeries.map(d => d.low);
        const close = ctx.mainSeries.map(d => d.close);

        const atr = calculateATR(high, low, close, period);

        const series = ctx.mainSeries.map((d, i) => ({
            time: d.time,
            value: atr[i]
        })).filter(d => !isNaN(d.value));

        return [
            {
                type: 'line',
                title: `ATR(${period})`,
                style: style,
                precision: 5,
                series: series
            }
        ];
    }
};

export default ATR;
