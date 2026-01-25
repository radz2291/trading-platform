
import { EnginePrice } from './MarketEngine';
import { Trade, TradeStatus, TradeType } from '../../types';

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

export class OrderEngine {
    /**
     * Processes price updates and matches pending orders.
     * Returns newly filled or closed trades.
     */
    processPriceUpdate(symbol: string, price: EnginePrice, orders: Order[]): Trade[] {
        const results: Trade[] = [];

        for (const order of orders) {
            if (order.symbol !== symbol) continue;

            let entryPrice: number | null = null;

            // 1. Check Entry Condition
            if (order.type === OrderType.MARKET) {
                entryPrice = price.close;
            } else if (order.type === OrderType.LIMIT) {
                if (order.side === Side.BUY && price.low <= order.price!) {
                    entryPrice = order.price!;
                } else if (order.side === Side.SELL && price.high >= order.price!) {
                    entryPrice = order.price!;
                }
            } else if (order.type === OrderType.STOP) {
                if (order.side === Side.BUY && price.high >= order.price!) {
                    entryPrice = order.price!;
                } else if (order.side === Side.SELL && price.low <= order.price!) {
                    entryPrice = order.price!;
                }
            }

            if (entryPrice !== null) {
                const trade: Trade = {
                    id: `t_${order.id}`,
                    symbol: order.symbol,
                    type: order.side === Side.BUY ? TradeType.BUY : TradeType.SELL,
                    entryPrice,
                    quantity: order.quantity,
                    entryTime: price.time,
                    status: TradeStatus.OPEN,
                    pnl: 0,
                    stopLoss: order.stopLoss,
                    takeProfit: order.takeProfit
                };

                // 2. Check Atomic SL/TP
                this.checkExits(trade, price);
                results.push(trade);
            }
        }

        return results;
    }

    /**
     * Checks if a trade hits its SL or TP based on the current price candle.
     * Returns true if closed.
     */
    checkExits(trade: Trade, price: EnginePrice): boolean {
        const isBuy = trade.type === TradeType.BUY;

        // Check Stop Loss
        if (trade.stopLoss) {
            const hit = isBuy ? (price.low <= trade.stopLoss) : (price.high >= trade.stopLoss);
            if (hit) {
                trade.exitPrice = trade.stopLoss;
                trade.exitTime = price.time;
                trade.status = TradeStatus.CLOSED;
                return true;
            }
        }

        // Check Take Profit
        if (trade.takeProfit) {
            const hit = isBuy ? (price.high >= trade.takeProfit) : (price.low <= trade.takeProfit);
            if (hit) {
                trade.exitPrice = trade.takeProfit;
                trade.exitTime = price.time;
                trade.status = TradeStatus.CLOSED;
                return true;
            }
        }

        return false;
    }
}
