
import { Trade, TradeStatus, TradeType, PortfolioState } from '../../types';
export type { PortfolioState };

// export export interface PortfolioState {
//     balance: number;
//     equity: number;
//     positions: Trade[];
//     history?: Trade[];
// }

export class PortfolioEngine {
    private initialBalance: number;
    private masterTrades: Trade[] = [];

    constructor(initialBalance: number = 10000) {
        this.initialBalance = initialBalance;
    }

    addPosition(trade: Trade): void {
        this.masterTrades.push(trade);
    }

    updatePrice(symbol: string, price: number): void {
        // This method is now used to update PnL of OPEN positions for the current snapshot
        // It's less critical for the persistent state but useful for the live view
        // We'll leave it empty or deprecated as PnL calculation moves to getSnapshot or the view layer
        // Actually, for performance, we might want to update the 'current view' PnL 
        // but since we are snapshotting, we calculate PnL on the fly in getSnapshot if possible
        // or let the UI handle PnL calc based on current price.

        // For compatibility with existing loop in TradingEngineCore, we can update the objects in masterTrades
        // but we must be careful not to persist temporary PnL if we want strict event sourcing.
        // However, standard design: PnL is derived.
        // We will do nothing here for now, as getSnapshot will return the state.
    }

    private getContractSize(symbol: string): number {
        const forexSymbols = ['EURUSD', 'GBPUSD', 'USDJPY', 'AUDUSD', 'USDCAD', 'USDCHF', 'NZDUSD'];
        const isForex = forexSymbols.includes(symbol) || symbol.includes('/') || symbol.length >= 6;
        return isForex ? 100000 : 1;
    }

    closePosition(trade: Trade): void {
        const index = this.masterTrades.findIndex(p => p.id === trade.id);
        if (index !== -1) {
            // We update the master record with exit details
            const masterRecord = this.masterTrades[index];
            masterRecord.status = TradeStatus.CLOSED;
            masterRecord.exitPrice = trade.exitPrice;
            masterRecord.exitTime = trade.exitTime;

            // Always recalculate PnL to ensure accuracy based on final execution price
            // Do not trust the 'pnl' passed in the trade object as it might be a snapshot view (0)
            if (masterRecord.exitPrice !== undefined) {
                const multiplier = this.getContractSize(masterRecord.symbol);
                const diff = masterRecord.type === TradeType.BUY
                    ? masterRecord.exitPrice - masterRecord.entryPrice
                    : masterRecord.entryPrice - masterRecord.exitPrice;
                masterRecord.pnl = diff * masterRecord.quantity * multiplier;
            }
        }
    }

    getSnapshot(currentTime: number): PortfolioState {
        let calculatedBalance = this.initialBalance;

        const activePositions: Trade[] = [];
        const history: Trade[] = [];

        for (const trade of this.masterTrades) {
            // 1. Trade hasn't started yet relative to 'currentTime' -> Ignore
            if (trade.entryTime > currentTime) continue;

            // 2. Trade is active at 'currentTime'
            // It is active IF it started before now AND (it hasn't closed OR it closed in the future)
            const isClosedInFuture = trade.exitTime !== undefined && trade.exitTime > currentTime;
            const isOpenNow = trade.status === TradeStatus.OPEN || isClosedInFuture;

            if (isOpenNow) {
                // Return a VIEW of the trade as it looks NOW
                // If it's closed in future, we project it as OPEN
                activePositions.push({
                    ...trade,
                    status: TradeStatus.OPEN,
                    exitPrice: undefined,
                    exitTime: undefined,
                    pnl: 0 // Reset PnL, will be calculated by current market price in UI/Engine
                });
            } else {
                // 3. Trade is Closed in the past relative to 'currentTime'
                // It is closed IF exitTime <= currentTime
                if (trade.exitTime !== undefined && trade.exitTime <= currentTime) {
                    history.push(trade);
                    calculatedBalance += (trade.pnl || 0);
                }
            }
        }

        // Calculate Equity requires Current Market Prices which PortfolioEngine doesn't strictly know without injection
        // But typically Equity = Balance + Unrealized PnL.
        // The EngineCore calculates PnL for open positions anyway.
        // We will return equity = balance here, and let Core update it with Unrealized PnL

        return {
            balance: calculatedBalance,
            equity: calculatedBalance, // Will be updated by EngineCore with realtime PnL
            positions: activePositions,
            history: history
        };
    }

    // Deprecated/Modified for compatibility - Logic moved to getSnapshot
    getState(): PortfolioState {
        // Return a snapshot at "Infinity" to get the current realized balance
        const snapshot = this.getSnapshot(Number.MAX_SAFE_INTEGER);
        return {
            balance: snapshot.balance,
            equity: snapshot.equity,
            positions: this.masterTrades,
            history: []
        };
    }

    setState(state: PortfolioState): void {
        this.masterTrades = state.positions || [];

        // CRITICAL: We need to calculate the original "t=0" balance 
        // by subtracting all realized profit from the currently stored balance.
        // This allows the time-travel getSnapshot() to work correctly.
        let totalRealizedProfit = 0;
        for (const trade of this.masterTrades) {
            if (trade.status === TradeStatus.CLOSED) {
                totalRealizedProfit += (trade.pnl || 0);
            }
        }

        this.initialBalance = state.balance - totalRealizedProfit;
    }

    /**
     * Destructive Time Travel:
     * Removes all trades that started after 'time'.
     * Re-opens all trades that were closed after 'time'.
     */
    resetToTime(timestamp: number): void {
        // 1. Filter out trades that haven't started yet
        // We keep trades where entryTime <= timestamp
        this.masterTrades = this.masterTrades.filter(t => t.entryTime <= timestamp);

        // 2. Re-open trades that were closed in the future
        for (const trade of this.masterTrades) {
            if (trade.status === TradeStatus.CLOSED && trade.exitTime && trade.exitTime > timestamp) {
                trade.status = TradeStatus.OPEN;
                trade.exitTime = undefined;
                trade.exitPrice = undefined;
                trade.pnl = undefined; // Will be recalculated by EngineCore for open position
            }
        }
    }
}
