import React, { useEffect, useState } from 'react';
import { useAccount, useEngine } from '../../context';
import { Trade, TradeType } from '../../types';

export const PortfolioMonitor: React.FC = () => {
    const { currentAccount } = useAccount();
    const { core } = useEngine();
    const [positions, setPositions] = useState<Trade[]>([]);
    const [pendingOrders, setPendingOrders] = useState<any[]>([]);
    const [balance, setBalance] = useState(currentAccount?.data.balance || 0);

    // Subscribe to engine updates to get real-time positions logic
    useEffect(() => {
        const updateEngineData = () => {
            const state = core.getState();
            setPositions(state.portfolio.positions);
            setBalance(state.portfolio.balance);
            setPendingOrders(state.pendingOrders);
        };

        // Initial fetch
        updateEngineData();

        // Subscription
        const unsubscribe = core.subscribe(updateEngineData);
        return unsubscribe;
    }, [core]);

    if (!currentAccount) return null;

    // Calculate dynamic stats based on real positions
    const unrealizedPnL = positions.reduce((sum, p) => sum + (p.pnl || 0), 0);
    const equity = balance + unrealizedPnL;
    const marginLevel = 100; // Value is placeholder, requires real margin logic later

    return (
        <div className="flex flex-col">
            {/* High Density Table Header */}
            <div className="grid grid-cols-[80px_1fr_80px_80px_32px] border-y border-white/10 h-7 items-center bg-white/[0.02] px-5">
                <div className="text-[10px] text-white/30 font-medium">Type</div>
                <div className="text-[10px] text-white/30 font-medium">Symbol</div>
                <div className="text-[10px] text-white/30 font-medium text-right">Price</div>
                <div className="text-[10px] text-white/30 font-medium text-right">PnL</div>
                <div className=""></div>
            </div>

            <div className="flex-1 overflow-y-auto custom-scrollbar max-h-64">
                {positions.length === 0 && pendingOrders.length === 0 && (
                    <div className="py-12 text-center text-white/10 text-[10px] italic bg-white/[0.01]">
                        No active inventory
                    </div>
                )}

                {/* Pending Orders */}
                {pendingOrders.map(order => (
                    <div key={order.id} className="grid grid-cols-[80px_1fr_80px_80px_32px] items-center px-5 h-9 border-b border-white/[0.04] hover:bg-white/[0.02] transition-colors group">
                        <span className={`text-[9px] font-bold ${order.side === 'BUY' ? 'text-[#2EB886]' : 'text-[#E03C31]'}`}>
                            {order.side} {order.type}
                        </span>
                        <div className="flex items-baseline gap-2 truncate">
                            <span className="text-[11px] font-medium text-white/80">{order.symbol}</span>
                            <span className="text-[9px] text-white/20 tabular-nums">Q:{order.quantity}</span>
                        </div>
                        <span className="text-right tabular-nums text-[11px] text-white/80">
                            {order.price?.toFixed(5)}
                        </span>
                        <span className="text-right text-[10px] text-white/10">—</span>
                        <div className="flex justify-end">
                            <button
                                onClick={() => core.cancelOrder(order.id)}
                                className="opacity-0 group-hover:opacity-100 p-1 hover:bg-white/10 rounded transition-all text-white/40 hover:text-white"
                                title="Cancel Order"
                            >
                                <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
                                </svg>
                            </button>
                        </div>
                    </div>
                ))}

                {/* Open Positions */}
                {positions.map(pos => (
                    <div key={pos.id} data-testid="position-row" className="grid grid-cols-[80px_1fr_80px_80px_32px] items-center px-5 h-9 border-b border-white/[0.04] hover:bg-white/[0.02] transition-colors group">
                        <span className={`text-[9px] font-bold ${pos.type === TradeType.BUY ? 'text-[#2EB886]' : 'text-[#E03C31]'}`}>
                            {pos.type === TradeType.BUY ? 'BUY' : 'SELL'}
                        </span>
                        <div className="flex items-baseline gap-2 truncate">
                            <span className="text-[11px] font-medium text-white/80">{pos.symbol}</span>
                            <span className="text-[9px] text-white/20 tabular-nums">Q:{pos.quantity}</span>
                        </div>
                        <span className="text-right tabular-nums text-[11px] text-white/30">
                            {pos.entryPrice?.toFixed(5)}
                        </span>
                        <span className={`text-right tabular-nums text-[11px] font-bold ${(pos.pnl || 0) >= 0 ? 'text-[#2EB886]' : 'text-[#E03C31]'}`}>
                            {(pos.pnl || 0).toFixed(2)}
                        </span>
                        <div className="flex justify-end">
                            <button
                                onClick={() => core.closePosition(pos.id)}
                                className="opacity-0 group-hover:opacity-100 p-1 hover:bg-white/10 rounded transition-all text-white/40 hover:text-white"
                                title="Close Position"
                            >
                                <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
                                </svg>
                            </button>
                        </div>
                    </div>
                ))}
            </div>

            {/* Quick Stats Grid - Industrial Data Style */}
            <div className="mx-5 my-4">
                <div className="grid grid-cols-2 border border-white/10 overflow-hidden rounded-sm bg-black/20">
                    <div className="p-3 flex flex-col gap-0.5 border-r border-b border-white/5 bg-white/[0.01]">
                        <span className="text-white/30 text-[10px] font-medium">Balance</span>
                        <span className="text-white/80 tabular-nums text-[11px]">
                            ${balance.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                        </span>
                    </div>
                    <div className="p-3 flex flex-col gap-0.5 border-b border-white/5 bg-white/[0.01]">
                        <span className="text-white/30 text-[10px] font-medium">Equity</span>
                        <span className={`text-[11px] tabular-nums ${(unrealizedPnL >= 0 ? "text-[#2EB886]" : "text-[#E03C31]")}`}>
                            ${equity.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                        </span>
                    </div>
                    <div className="p-3 flex flex-col gap-0.5 border-r border-white/5 bg-white/[0.01]">
                        <span className="text-white/30 text-[10px] font-medium">Unr. PnL</span>
                        <span className={`text-[11px] tabular-nums ${(unrealizedPnL >= 0 ? "text-[#2EB886]" : "text-[#E03C31]")}`}>
                            {unrealizedPnL >= 0 ? '+' : ''}{unrealizedPnL.toFixed(2)}
                        </span>
                    </div>
                    <div className="p-3 flex flex-col gap-0.5 bg-white/[0.01]">
                        <span className="text-white/30 text-[10px] font-medium">Margin Lvl</span>
                        <span className="text-white/80 tabular-nums text-[11px]">
                            {marginLevel}%
                        </span>
                    </div>
                </div>
            </div>
        </div>
    );
};
