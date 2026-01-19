
export interface Candle {
  time: number;
  open: number;
  high: number;
  low: number;
  close: number;
  volume?: number;
}

export type Timeframe = '1m' | '5m' | '15m' | '30m' | '1h' | '4h' | '1d' | '1w' | '1mn';

export enum TradeType {
  BUY = 'BUY',
  SELL = 'SELL'
}

export enum TradeStatus {
  OPEN = 'OPEN',
  CLOSED = 'CLOSED'
}

export interface Trade {
  id: string;
  symbol: string;
  type: TradeType;
  entryPrice: number;
  exitPrice?: number;
  quantity: number;
  entryTime: number;
  exitTime?: number;
  status: TradeStatus;
  pnl: number;
  stopLoss?: number;
  takeProfit?: number;
}

export interface TradingStats {
  winRate: number;
  profitFactor: number;
  maxDrawdown: number;
  sharpeRatio: number;
  totalTrades: number;
  netProfit: number;
}

export type IndicatorType = 'SMA_20' | 'EMA_50' | 'EMA_200' | 'VWAP';

export type DrawingTool =
  | 'cursor'
  | 'trendline'
  | 'fibonacci'
  | 'rectangle'
  | 'text'
  | 'position'
  | 'ruler'
  | 'magnet'
  | 'eraser';

export interface Asset {
  id: string;
  name: string;
  symbol: string;
  price: number;
  change: number;
}

export interface AppState {
  currentSymbol: string;
  currentTimeframe: Timeframe;
  isReplayMode: boolean;
  replayIndex: number;
  replaySpeed: number;
  isPlaying: boolean;
  paperBalance: number;
  activeTrades: Trade[];
  tradeHistory: Trade[];
  activeIndicators: IndicatorType[];
  activeDrawingTool: DrawingTool;
  availableAssets: Asset[];
  isAssetsLoading: boolean;
  watchlist: string[]; // List of symbol IDs to sync
  syncProgress: number; // 0-100 percentage of watchful sync
}
