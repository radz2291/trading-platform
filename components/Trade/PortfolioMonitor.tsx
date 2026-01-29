import React, { useEffect, useState } from 'react';
import { useVirtualAccounts, useEngine } from '../../context';
import { Trade, TradeType } from '../../types';

export const PortfolioMonitor: React.FC = () => {
    const { activeAccount } = useVirtualAccounts();
    const { core } = useEngine();
    const [positions, setPositions] = useState<Trade[]>([]);
    const [pendingOrders, setPendingOrders] = useState<any[]>([]);
    const [balance, setBalance] = useState(activeAccount?.balance || 0);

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

    if (!activeAccount) return null;

    // Calculate dynamic stats based on real positions
    const unrealizedPnL = positions.reduce((sum, p) => sum + (p.pnl || 0), 0);
    const equity = balance + unrealizedPnL;
    const marginLevel = 100; // Value is placeholder, requires real margin logic later

    return (
        <div className="h-48 border-t border-white/5 bg-black/20 flex flex-col">
            <div className="flex flex-col">
                {/* High Density Table Header */}
                <div className="grid grid-cols-[80px_1fr_80px_80px_32px] border-y border-white/10 h-7 items-center bg-white/5 px-5">
                    <div className="text-[10px] text-white/30 font-medium uppercase">Type</div>
                    <div className="text-[10px] text-white/30 font-medium uppercase">Symbol</div>
                    <div className="text-[10px] text-white/30 font-medium uppercase text-right">Price</div>
                    <div className="text-[10px] text-white/30 font-medium uppercase text-right">PnL</div>
                    <div className=""></div>
                </div>

                <div className="flex-1 overflow-y-auto custom-scrollbar max-h-64">
                    {positions.length === 0 && pendingOrders.length === 0 && (
                        <div className="p-8 text-center text-white/20 text-[11px] italic">
                            No active inventory
                        </div>
                    )}

                    {/* Pending Orders */}
                    {pendingOrders.map(order => (
                        <div key={order.id} className="grid grid-cols-[80px_1fr_80px_80px_32px] items-center px-5 py-2 border-b border-white/[0.04] bg-white/[0.02] hover:bg-white/[0.04] transition-colors group">
                            <span className={`text-[10px] font-bold ${order.side === 'BUY' ? 'text-[#2EB886]' : 'text-[#E03C31]'}`}>
                                {order.side} {order.type}
                            </span>
                            <div className="flex flex-col leading-tight">
                                <span className="text-[11px] font-medium text-white/80">{order.symbol}</span>
                                <span className="text-[10px] text-white/30">Qty: {order.quantity}</span>
                            </div>
                            <span className="text-right tabular-nums text-[11px] text-white/80 font-mono">
                                {order.price?.toFixed(5)}
                            </span>
                            <span className="text-right text-[10px] text-white/20">—</span>
                            <div className="flex justify-end">
                                <button
                                    onClick={() => core.cancelOrder(order.id)}
                                    className="opacity-0 group-hover:opacity-100 p-1 hover:bg-white/10 rounded transition-all text-white/40 hover:text-white"
                                    title="Cancel Order"
                                >
                                    <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M6 18L18 6M6 6l12 12" />
                                    </svg>
                                </button>
                            </div>
                        </div>
                    ))}

                    {/* Open Positions */}
                    {positions.map(pos => (
                        <div key={pos.id} data-testid="position-row" className="grid grid-cols-[80px_1fr_80px_80px_32px] items-center px-5 py-2 border-b border-white/[0.04] hover:bg-white/[0.04] transition-colors group">
                            <span className={`text-[10px] font-bold ${pos.type === TradeType.BUY ? 'text-[#2EB886]' : 'text-[#E03C31]'}`}>
                                {pos.type === TradeType.BUY ? 'BUY' : 'SELL'}
                            </span>
                            <div className="flex flex-col leading-tight">
                                <span className="text-[11px] font-medium text-white/80">{pos.symbol}</span>
                                <span className="text-[10px] text-white/30">Qty: {pos.quantity}</span>
                            </div>
                            <span className="text-right tabular-nums text-[11px] text-white/40 font-mono">
                                {(pos.pnl || 0) >= 0 ? '+' : ''}{(pos.pnl || 0).toFixed(2)}
                            </span>
                            <span className={`text-right tabular-nums text-[11px] font-mono ${(pos.pnl || 0) >= 0 ? 'text-[#2EB886]' : 'text-[#E03C31]'}`}>
                                {(pos.pnl || 0).toFixed(2)}
                            </span>
                            <div className="flex justify-end">
                                <button
                                    onClick={() => core.closePosition(pos.id)}
                                    className="opacity-0 group-hover:opacity-100 p-1 hover:bg-white/10 rounded transition-all text-white/40 hover:text-white"
                                    title="Close Position"
                                >
                                    <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M6 18L18 6M6 6l12 12" />
                                    </svg>
                                </button>
                            </div>
                        </div>
                    ))}
                </div>

                {/* Quick Stats Grid */}
                <div className="mx-5 my-4 grid grid-cols-2 border border-white/10 overflow-hidden rounded-sm bg-black/20">
                    <div className="p-3 flex flex-col gap-0.5 border-r border-b border-white/5">
                        <span className="text-white/30 text-[10px] font-medium uppercase">Balance</span>
                        <span className="text-white/80 tabular-nums text-[11px] font-mono">
                            ${balance.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                        </span>
                    </div>
                    <div className="p-3 flex flex-col gap-0.5 border-b border-white/5">
                        <span className="text-white/30 text-[10px] font-medium uppercase">Equity</span>
                        <span className={`text-[11px] font-mono tabular-nums ${(unrealizedPnL >= 0 ? "text-[#2EB886]" : "text-[#E03C31]")}`}>
                            ${equity.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                        </span>
                    </div>
                    <div className="p-3 flex flex-col gap-0.5 border-r border-white/5">
                        <span className="text-white/30 text-[10px] font-medium uppercase">PnL</span>
                        <span className={`text-[11px] font-mono tabular-nums ${(unrealizedPnL >= 0 ? "text-[#2EB886]" : "text-[#E03C31]")}`}>
                            {unrealizedPnL >= 0 ? '+' : ''}{unrealizedPnL.toFixed(2)}
                        </span>
                    </div>
                    <div className="p-3 flex flex-col gap-0.5">
                        <span className="text-white/30 text-[10px] font-medium uppercase">Margin</span>
                        <span className="text-white/80 tabular-nums text-[11px] font-mono">
                            {marginLevel}%
                        </span>
                    </div>
                </div>
            </div>
        </div>
    );
};
