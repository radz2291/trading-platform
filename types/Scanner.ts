import { Candle, Timeframe } from '../types';

export interface ScannerMetadata {
    id: string;
    name: string;
    description: string;
    version: string;
    timeframes?: Timeframe[]; // Optional: restrict plugin to specific timeframes
}

export interface ScannerContext {
    symbol: string;
    timeframe: Timeframe;
    candles: Candle[];
    // Shared utilities like math functions
    utils: {
        sma: (data: number[], period: number) => number[];
        ema: (data: number[], period: number) => number[];
        rsi: (data: number[], period: number) => number[];
    };
}

export type ScannerSignal = 'BULLISH' | 'BEARISH' | 'NEUTRAL';

export interface ScannerResult {
    symbol: string;
    timeframe: Timeframe; // Added for MTF
    value: number;
    signal: ScannerSignal;
    timestamp: number;
}

export interface ScannerPlugin {
    metadata: ScannerMetadata;
    calculate: (context: ScannerContext) => ScannerSignal | { value: number; signal: ScannerSignal };
}
