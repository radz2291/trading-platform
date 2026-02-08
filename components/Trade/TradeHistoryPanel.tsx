
import React from 'react';
import { useEngine } from '../../context/EngineContext';
import { formatCurrency } from '../../utils/format';

export const TradeHistoryPanel: React.FC = () => {
    const { core } = useEngine();
    const [state, setState] = React.useState(core.getState());

    React.useEffect(() => {
        const unsubscribe = core.subscribe(setState);
        return unsubscribe;
    }, [core]);

    const history = state.portfolio.history || [];

    // Sort by exit time descending (newest first)
    const sortedHistory = [...history].sort((a, b) => (b.exitTime || 0) - (a.exitTime || 0));

    if (history.length === 0) {
        return (
            <div className="mx-5 p-8 border border-dashed border-white/5 rounded-sm text-white/20 italic text-[10px] text-center bg-white/[0.01] mt-4">
                No Closed Trades
            </div>
        );
    }

    return (
        <div className="flex flex-col h-full overflow-hidden">
            {/* Standardized Header Row */}
            {/* Standardized Header Row */}
            <div className="grid grid-cols-[110px_1fr_60px_60px_70px] border-y border-white/10 h-7 items-center bg-white/[0.02] px-3">
                <div className="text-[10px] text-white/30 font-medium">Time (Exit)</div>
                <div className="text-[10px] text-white/30 font-medium">Symbol</div>
                <div className="text-[10px] text-white/30 font-medium text-center">Type</div>
                <div className="text-[10px] text-white/30 font-medium text-right">Size</div>
                <div className="text-[10px] text-white/30 font-medium text-right">PnL</div>
            </div>

            <div className="flex-1 overflow-y-auto custom-scrollbar">
                {sortedHistory.map((trade) => {
                    const isWin = (trade.pnl || 0) >= 0;
                    const pnlColor = isWin ? 'text-[#2EB886]' : 'text-[#E03C31]';
                    const typeColor = trade.type === 'BUY' ? 'text-[#2EB886]' : 'text-[#E03C31]';

                    return (
                        <div key={trade.id} className="grid grid-cols-[110px_1fr_60px_60px_70px] items-center px-3 h-8 border-b border-white/[0.04] hover:bg-white/[0.02] transition-colors group">
                            <span className="text-[10px] text-white/40 tabular-nums">
                                {trade.exitTime ? new Date(trade.exitTime * 1000).toLocaleTimeString([], { hour12: false, hour: '2-digit', minute: '2-digit', second: '2-digit' }) : '-'}
                            </span>
                            <div className="flex items-center gap-2 truncate">
                                <span className="text-[11px] font-normal text-white/80">{trade.symbol}</span>
                                <span className="text-[9px] text-white/20 tabular-nums">@{trade.entryPrice.toFixed(2)}</span>
                            </div>
                            <span className={`text-[9px] font-medium text-center ${typeColor}`}>
                                {trade.type}
                            </span>
                            <span className="text-right text-[11px] text-white/60 tabular-nums">
                                {trade.quantity}
                            </span>
                            <span className={`text-right text-[11px] font-medium tabular-nums ${pnlColor}`}>
                                {(trade.pnl || 0).toFixed(2)}
                            </span>
                        </div>
                    );
                })}
            </div>
        </div>
    );
};
