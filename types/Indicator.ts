import { Candle, Timeframe } from '../types';

/**
 * Definition of a user-configurable input for the indicator.
 */
export interface InputSchema {
    id: string;
    label: string;
    type: 'number' | 'string' | 'boolean' | 'color' | 'select' | 'source';
    defaultValue: any;
    options?: string[] | { label: string; value: any }[]; // For 'select' type
    min?: number;
    max?: number;
}

/**
 * Metadata exposed by the indicator plugin.
 */
export interface IndicatorMetadata {
    id: string;          // concise-id (e.g., 'std-sma')
    name: string;        // Human readable name (e.g., 'Simple Moving Average')
    description: string;
    group: 'Trend' | 'Oscillator' | 'Volume' | 'System' | 'Overlay' | 'Custom';
    version: string;
    defaultPane?: 'overlay' | 'separate'; // V0.4: Hint for UI where to render
}

/**
 * The Context passed to the indicator's calculate function.
 */
export interface CalculationContext {
    symbol: string;
    timeframe: Timeframe;
    mainSeries: Candle[];

    // The 'inputs' object contains the user-configured values keyed by InputSchema.id
    inputs: Record<string, any>;

    // Toolbelt for common calculations (to avoid duplicating math code)
    utils: {
        sma: (data: number[], period: number) => number[];
        ema: (data: number[], period: number) => number[];
        stddev: (data: number[], period: number) => number[];
    };

    /**
     * Request access to data for other symbols.
     * NOTE: This is async-like in nature, but in the worker it might be sync if pre-loaded.
     * For v0.1/v0.2, we assume synchronous access to pre-buffered data.
     */
    getData: (symbol: string, timeframe: Timeframe) => Candle[] | undefined;
}

/**
 * Visual Output Types
 */
export type IndicatorResultType = 'line' | 'histogram' | 'box' | 'text' | 'line-segment';

export interface IndicatorResultItem {
    type: IndicatorResultType;
    // Common properties
    color?: string;
    title?: string;

    // Line / Histogram specific:
    series?: { time: number; value: number }[];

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
