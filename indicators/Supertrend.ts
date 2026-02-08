import { IndicatorPlugin, LineStyle } from '../types/Indicator';
import { calculateSupertrend } from './lib/supertrend';

const Supertrend: IndicatorPlugin = {
    metadata: {
        id: 'std-supertrend',
        name: 'Supertrend',
        description: 'Trend Following Indicator',
        group: 'Trend',
        version: '1.0.0',
        defaultPane: 'overlay'
    },
    inputSchema: [
        { id: 'period', label: 'ATR Period', type: 'number', defaultValue: 10, min: 1 },
        { id: 'factor', label: 'ATR Factor', type: 'number', defaultValue: 3.0, min: 0.1 },
        {
            id: 'upStyle',
            label: 'Up Trend',
            type: 'style',
            defaultValue: { color: '#00C853', lineWidth: 2, lineStyle: LineStyle.Solid }
        },
        {
            id: 'downStyle',
            label: 'Down Trend',
            type: 'style',
            defaultValue: { color: '#FF5252', lineWidth: 2, lineStyle: LineStyle.Solid }
        }
    ],
    scope: 'symbol',
    calculate: (ctx) => {
        const period = ctx.inputs['period'] || 10;
        const factor = ctx.inputs['factor'] || 3.0;
        const upStyle = ctx.inputs['upStyle'] || { color: '#00C853', lineWidth: 2, lineStyle: LineStyle.Solid };
        const downStyle = ctx.inputs['downStyle'] || { color: '#FF5252', lineWidth: 2, lineStyle: LineStyle.Solid };

        const high = ctx.mainSeries.map(d => d.high);
        const low = ctx.mainSeries.map(d => d.low);
        const close = ctx.mainSeries.map(d => d.close);

        const { supertrend, direction } = calculateSupertrend(high, low, close, factor, period);

        // Split into Up/Down series for coloring
        const series = [];

        for (let i = 0; i < supertrend.length; i++) {
            if (isNaN(supertrend[i])) continue;

            // Determine color based on direction (1 = Up/Green, -1 = Down/Red)
            // My lib: 1=Up, -1=Down. 
            // Docs/Pine: -1=Up (Green), 1=Down (Red).
            // Logic is consistent if we map correctly.
            const color = direction[i] === 1 ? upStyle.color : downStyle.color;

            series.push({
                time: ctx.mainSeries[i].time,
                value: supertrend[i],
                color: color
            });
        }

        return [
            {
                type: 'line',
                title: 'Supertrend',
                // Base style (width/style) from upStyle, ignoring color as it's per-point
                style: {
                    color: upStyle.color, // Fallback
                    lineWidth: upStyle.lineWidth,
                    lineStyle: upStyle.lineStyle
                },
                series: series
            }
        ];
    }
};

export default Supertrend;
