
import { Trade, TradeStatus, TradeType } from '../../types';

export interface PortfolioState {
    balance: number;
    equity: number;
    positions: Trade[];
}

export class PortfolioEngine {
    private balance: number;
    private positions: Trade[] = [];

    constructor(initialBalance: number = 10000) {
        this.balance = initialBalance;
    }

    addPosition(trade: Trade): void {
        this.positions.push(trade);
    }

    updatePrice(symbol: string, price: number): void {
        for (const trade of this.positions) {
            if (trade.symbol === symbol && trade.status === TradeStatus.OPEN) {
                const diff = trade.type === TradeType.BUY
                    ? price - trade.entryPrice
                    : trade.entryPrice - price;
                trade.pnl = diff * trade.quantity;
            }
        }
    }

    closePosition(trade: Trade): void {
        const index = this.positions.findIndex(p => p.id === trade.id);
        if (index !== -1) {
            const closingTrade = this.positions[index];
            closingTrade.status = TradeStatus.CLOSED;
            closingTrade.exitPrice = trade.exitPrice;
            closingTrade.exitTime = trade.exitTime;

            if (closingTrade.exitPrice !== undefined) {
                const diff = closingTrade.type === TradeType.BUY
                    ? closingTrade.exitPrice - closingTrade.entryPrice
                    : closingTrade.entryPrice - closingTrade.exitPrice;
                closingTrade.pnl = diff * closingTrade.quantity;
            }

            this.balance += (closingTrade.pnl || 0);
            this.positions.splice(index, 1);
        }
    }

    getState(): PortfolioState {
        const unrealizedPnL = this.positions.reduce((sum, p) => sum + (p.pnl || 0), 0);
        return {
            balance: this.balance,
            equity: this.balance + unrealizedPnL,
            positions: [...this.positions]
        };
    }
}
