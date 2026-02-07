import { IndicatorPlugin } from '../types/Indicator';

const Volume: IndicatorPlugin = {
    metadata: {
        id: 'std-volume',
        name: 'Volume',
        description: 'Trading Volume',
        group: 'Volume',
        version: '1.0.0',
        defaultPane: 'separate'
    },
    inputSchema: [
        { id: 'col_up', label: 'Up Color', type: 'color', defaultValue: '#26A69A' },
        { id: 'col_down', label: 'Down Color', type: 'color', defaultValue: '#EF5350' }
    ],
    scope: 'symbol',
    calculate: (ctx) => {
        const colUp = ctx.inputs['col_up'] || '#26A69A';
        const colDown = ctx.inputs['col_down'] || '#EF5350';

        const series = ctx.mainSeries.map(candle => ({
            time: candle.time,
            value: candle.volume,
            color: candle.close >= candle.open ? colUp : colDown
        }));

        return [{
            type: 'histogram',
            title: 'Volume',
            series: series
        }];
    }
};

export default Volume;
