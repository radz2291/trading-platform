import { Candle, Timeframe } from '../types';

/**
 * Advanced Styling for Lines/Histograms
 */
export enum LineStyle {
    Solid = 0,
    Dotted = 1,
    Dashed = 2,
    LargeDashed = 3,
    SparseDotted = 4,
}

export interface IndicatorStyle {
    color: string;
    lineWidth?: number; // 1-4
    lineStyle?: LineStyle;
}

/**
 * Definition of a user-configurable input for the indicator.
 */
export interface InputSchema {
    id: string;
    label: string;
    type: 'number' | 'string' | 'boolean' | 'color' | 'select' | 'source' | 'style';
    defaultValue: any;
    options?: string[] | { label: string; value: any }[]; // For 'select' type
    min?: number;
    max?: number;
}

export interface IndicatorMetadata {
    id: string;
    name: string;
    description?: string;
    group?: string; // e.g., 'Trend', 'Oscillator'
    version: string;
    defaultPane: 'overlay' | 'separate';
}

export interface CalculationContext {
    symbol: string;
    timeframe: Timeframe;
    // The main data series (Open, High, Low, Close, Volume)
    mainSeries: Candle[];
    // User settings/inputs
    inputs: Record<string, any>;
    // Utils injected by the engine
    utils: {
        sma: (data: number[], period: number) => number[];
        ema: (data: number[], period: number) => number[];
        stddev?: (data: number[], period: number) => number[];
    };
    // Access to other data (for global scope indicators)
    getData?: (symbol: string, timeframe: string) => Promise<Candle[]>;
}

/**
 * Visual Output Types
 */
export type IndicatorResultType = 'line' | 'histogram' | 'box' | 'text' | 'line-segment';

export interface IndicatorResultItem {
    type: IndicatorResultType;
    // Common properties
    color?: string; // Legacy: Keep for backward compatibility or simple cases
    style?: IndicatorStyle; // New: Advanced styling
    title?: string;
    showLastValue?: boolean; // Controls the visibility of the data label on the price scale
    precision?: number; // Explicit precision for formatting

    // ... rest


    // Line / Histogram specific:
    series?: { time: number; value: number; color?: string }[];

    // Primitives specific:
    x1?: number; // Time (unix)
    x2?: number; // Time (unix)
    y1?: number; // Price
    y2?: number; // Price
    text?: string;
}

export type IndicatorResult = IndicatorResultItem[];

/**
 * The Standard Plugin Interface.
 * Every .ts file in src/indicators/ must export a default object complying with this.
 */
export interface IndicatorPlugin {
    metadata: IndicatorMetadata;
    inputSchema: InputSchema[];
    scope: 'symbol' | 'global';
    calculate: (context: CalculationContext) => IndicatorResult;
}
