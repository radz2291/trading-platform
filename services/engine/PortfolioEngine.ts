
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
        const multiplier = this.getContractSize(symbol);
        for (const trade of this.positions) {
            if (trade.symbol === symbol && trade.status === TradeStatus.OPEN) {
                const diff = trade.type === TradeType.BUY
                    ? price - trade.entryPrice
                    : trade.entryPrice - price;
                trade.pnl = diff * trade.quantity * multiplier;
            }
        }
    }

    private getContractSize(symbol: string): number {
        // Standard Forex Lot is 100,000 units. 
        // We detect common forex patterns (e.g., EURUSD, BTC/USD, etc.)
        const forexSymbols = ['EURUSD', 'GBPUSD', 'USDJPY', 'AUDUSD', 'USDCAD', 'USDCHF', 'NZDUSD'];
        const isForex = forexSymbols.includes(symbol) || symbol.includes('/') || symbol.length >= 6;

        // If it looks like a stock (short symbol like AAPL, TSLA), use 1 or 100.
        // For our MVP, we assume Forex-style multipliers for 6+ char symbols.
        return isForex ? 100000 : 1;
    }

    closePosition(trade: Trade): void {
        const index = this.positions.findIndex(p => p.id === trade.id);
        if (index !== -1) {
            const closingTrade = this.positions[index];
            const multiplier = this.getContractSize(closingTrade.symbol);
            closingTrade.status = TradeStatus.CLOSED;
            closingTrade.exitPrice = trade.exitPrice;
            closingTrade.exitTime = trade.exitTime;

            if (closingTrade.exitPrice !== undefined) {
                const diff = closingTrade.type === TradeType.BUY
                    ? closingTrade.exitPrice - closingTrade.entryPrice
                    : closingTrade.entryPrice - closingTrade.exitPrice;
                closingTrade.pnl = diff * closingTrade.quantity * multiplier;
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

    setState(state: PortfolioState): void {
        this.balance = state.balance;
        this.positions = [...state.positions];
        // Equity is derived, so we don't need to set it explicitly, 
        // but it will be recalculated on next getState/updatePrice
    }
}
