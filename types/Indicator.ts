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

// ... (Existing IndicatorMetadata)

// ... (Existing CalculationContext)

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

    // ... rest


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
