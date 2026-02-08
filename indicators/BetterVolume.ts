import { IndicatorPlugin, LineStyle } from '../types/Indicator';
import { calculateBetterVolume } from './lib/better_volume';

const BetterVolume: IndicatorPlugin = {
    metadata: {
        id: 'custom-better-volume',
        name: 'Better Volume 1.5',
        description: 'Volume Analysis by Eemini-Watch',
        group: 'Volume',
        version: '1.5.0',
        defaultPane: 'separate'
    },
    inputSchema: [
        { id: 'lookback', label: 'Lookback', type: 'number', defaultValue: 20 },
        { id: 'maPeriod', label: 'MA Period', type: 'number', defaultValue: 14 },
        {
            id: 'maStyle',
            label: 'MA Style',
            type: 'style',
            defaultValue: { color: '#FF8C00', lineWidth: 2, lineStyle: LineStyle.Solid }
        }
    ],
    scope: 'symbol',
    calculate: (ctx) => {
        const lookback = ctx.inputs['lookback'] || 20;
        const maPeriod = ctx.inputs['maPeriod'] || 14;
        const maStyle = ctx.inputs['maStyle'];

        const h = ctx.mainSeries.map(d => d.high);
        const l = ctx.mainSeries.map(d => d.low);
        const c = ctx.mainSeries.map(d => d.close);
        const v = ctx.mainSeries.map(d => d.volume);

        const { volume, colors, ma } = calculateBetterVolume(c, h, l, v, lookback, maPeriod);

        // Prepare Histogram Series
        // The charting library needs explicit colors per bar if they differ
        // We map each bar to an item with a color override if supported, 
        // or we return multiple series if the library requires it.
        // Assuming the `IndicatorResultItem` supports a single series where `extra` props or `color` can be per-point?
        // Checking types/Indicator.ts... verify if we can pass array of colors or if we need a custom "histogram-colored" type.
        // For now, mapping to standard histogram. To support multi-color, we'll use a series of objects 
        // that include the color property if the charting engine supports it.
        // If not, we might need a custom renderer. 
        // Safe bet: We emit multiple histogram series, one for each color type, stacked? No, they don't stack.
        // Better: Assuming our Charting engine (likely Lightweight Charts or similar) supports `color` field in data point.

        const volSeries = ctx.mainSeries.map((d, i) => ({
            time: d.time,
            value: volume[i],
            color: colors[i] // Passing color directly to the point
        })).filter(d => !isNaN(d.value));

        const maSeries = ctx.mainSeries.map((d, i) => ({
            time: d.time,
            value: ma[i]
        })).filter(d => !isNaN(d.value));

        return [
            {
                type: 'histogram',
                title: 'Volume',
                // Default color if point color fails
                style: { color: '#E6E6FA' },
                showLastValue: false,
                series: volSeries
            },
            {
                type: 'line',
                title: `Vol MA(${maPeriod})`,
                style: maStyle,
                series: maSeries
            }
        ];
    }
};

export default BetterVolume;
