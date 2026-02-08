import { Candle, Timeframe } from '../types';

export type MainRowMode = 'standard_grid' | 'signal_only' | 'numeric_focus' | string;
export type ExpandedMode = 'history' | 'checklist' | 'gauge' | 'summary' | string;

export interface ScannerMetadata {
    id: string;
    name: string;
    description: string;
    version: string;
    timeframes?: Timeframe[];
    defaultSettings?: Record<string, any>;
    configSchema?: ConfigField[];

    // Modular Display Expression
    displayConfig?: {
        mainRowMode?: MainRowMode;
        expandedMode?: ExpandedMode;
        columnLabels?: {
            value?: string;
            detail?: string;
        };
    };
}

export type ConfigFieldType = 'number' | 'string' | 'boolean' | 'select' | 'symbol_list';

export interface ConfigField {
    id: string;
    type: ConfigFieldType;
    label: string;
    default: any;
    options?: string[];
}

export interface ScannerAPI {
    instanceId: string;
    settings: Record<string, any>;
    currentTime: number;
    getCandles: (symbol: string, timeframe: Timeframe, count: number) => Candle[];
    getWatchlist: () => string[];
    emit: (results: ScannerResult | ScannerResult[]) => void;
    utils: {
        sma: (data: number[], period: number) => number[];
        ema: (data: number[], period: number) => number[];
        rsi: (data: number[], period: number) => number[];
    };
}

export interface UniversalScannerPlugin {
    metadata: ScannerMetadata;
    run: (api: ScannerAPI) => Promise<void>;
}

// Core scanner state and result types
export interface ActiveScanner {
    instanceId: string;
    pluginId: string;
    settings: Record<string, any>;
    timeframes?: Timeframe[];
}

export type ScannerSignal = 'BULLISH' | 'BEARISH' | 'NEUTRAL';

export interface ScannerResult {
    instanceId: string;
    symbol: string;
    timeframe: Timeframe;
    value: number;
    signal: ScannerSignal;
    detail?: string;
    timestamp: number;
    ext?: Record<string, any>; // Arbitrary data for flexible plugins
}
