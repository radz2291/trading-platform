
export interface Candle {
  time: number;
  open: number;
  high: number;
  low: number;
  close: number;
  volume?: number;
}

export interface EnginePrice {
  price: number;
  open: number;
  high: number;
  low: number;
  close: number;
  time: number;
}

export type Timeframe = '1m' | '5m' | '15m' | '30m' | '1h' | '4h' | '1d' | '1w' | '1mn';

export const TF_SECONDS: Record<Timeframe, number> = {
  '1m': 60,
  '5m': 300,
  '15m': 900,
  '30m': 1800,
  '1h': 3600,
  '4h': 14400,
  '1d': 86400,
  '1w': 604800,
  '1mn': 2592000
};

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

// =============================================================================
// Engine Types (Moved from Engines to prevent circular deps)
// =============================================================================

export enum OrderType {
  MARKET = 'MARKET',
  LIMIT = 'LIMIT',
  STOP = 'STOP'
}

export enum Side {
  BUY = 'BUY',
  SELL = 'SELL'
}

export interface Order {
  id: string;
  symbol: string;
  type: OrderType;
  side: Side;
  quantity: number;
  price?: number; // Entry price for Limit/Stop
  stopLoss?: number;
  takeProfit?: number;
}

export interface PortfolioState {
  balance: number;
  equity: number;
  positions: Trade[];
  history?: Trade[];
}

// =============================================================================
// Persistence Types
// =============================================================================

export interface SerializedEngineState {
  currentLogicTime: number; // The internal time of the engine
  balance: number;
  equity: number;
  positions: Trade[];
  history: Trade[];
  pendingOrders: Order[];
  initialBalance: number;
  watchlist: string[];

}

export interface Account {
  id?: number; // Auto-incremented by Dexie
  name: string;
  data: SerializedEngineState;
  updatedAt: number;
}
