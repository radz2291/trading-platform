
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
            <div className="flex flex-col items-center justify-center h-full text-white/20 text-xs">
                <span>No Closed Trades</span>
            </div>
        );
    }

    return (
        <div className="flex flex-col h-full bg-surface mica overflow-hidden">
            <div className="flex-1 overflow-y-auto custom-scrollbar">
                <table className="w-full text-left border-collapse">
                    <thead className="sticky top-0 bg-black/50 backdrop-blur-md z-10 text-[10px] text-white/40 uppercase tracking-wider">
                        <tr>
                            <th className="p-3 font-medium">Time (Exit)</th>
                            <th className="p-3 font-medium">Symbol</th>
                            <th className="p-3 font-medium text-center">Type</th>
                            <th className="p-3 font-medium text-right">Size</th>
                            <th className="p-3 font-medium text-right">Entry</th>
                            <th className="p-3 font-medium text-right">Exit</th>
                            <th className="p-3 font-medium text-right">PnL</th>
                        </tr>
                    </thead>
                    <tbody className="text-[11px] text-white/80 font-mono">
                        {sortedHistory.map((trade) => {
                            const isWin = (trade.pnl || 0) >= 0;
                            const pnlColor = isWin ? 'text-[#2EB886]' : 'text-[#E03C31]';
                            const typeColor = trade.type === 'BUY' ? 'text-[#2EB886]' : 'text-[#E03C31]';

                            return (
                                <tr key={trade.id} className="border-b border-white/5 hover:bg-white/5 transition-colors">
                                    <td className="p-3">
                                        {trade.exitTime ? new Date(trade.exitTime * 1000).toLocaleString() : '-'}
                                    </td>
                                    <td className="p-3 font-bold">{trade.symbol}</td>
                                    <td className={`p-3 text-center font-bold ${typeColor}`}>
                                        {trade.type}
                                    </td>
                                    <td className="p-3 text-right">{trade.quantity}</td>
                                    <td className="p-3 text-right">{trade.entryPrice.toFixed(5)}</td>
                                    <td className="p-3 text-right">{trade.exitPrice?.toFixed(5) || '-'}</td>
                                    <td className={`p-3 text-right font-bold ${pnlColor}`}>
                                        {formatCurrency(trade.pnl || 0)}
                                    </td>
                                </tr>
                            );
                        })}
                    </tbody>
                </table>
            </div>
        </div>
    );
};
