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
            <div className="p-2 text-[10px] uppercase text-white/40 font-bold bg-white/5 flex justify-between">
                <span>Positions ({positions.length + pendingOrders.length})</span>
                <span>Margin Level: {marginLevel}%</span>
            </div>

            <div className="flex-1 overflow-y-auto custom-scrollbar">
                {positions.length === 0 && pendingOrders.length === 0 && (
                    <div className="p-4 text-center text-white/20 text-xs italic">
                        No open positions
                    </div>
                )}

                {/* Pending Orders */}
                {pendingOrders.map(order => (
                    <div key={order.id} className="flex items-center justify-between p-2 text-sm border-b border-white/5 bg-white/[0.02] group">
                        <div className="flex gap-2 items-center">
                            <div className="flex flex-col leading-tight">
                                <span className={`text-[10px] font-bold ${order.side === 'BUY' ? 'text-[#2EB886]' : 'text-[#E03C31]'}`}>
                                    {order.side} {order.type}
                                </span>
                                <span className="text-white/80 font-medium">{order.symbol}</span>
                            </div>
                            <span className="text-white/40 text-xs">{order.quantity}</span>
                        </div>
                        <div className="flex items-center gap-3">
                            <div className="flex flex-col items-end leading-tight">
                                <span className="text-white/40 text-[10px]">Price</span>
                                <span className="text-white/80 font-mono text-xs">{order.price?.toFixed(5)}</span>
                            </div>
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
                    <div key={pos.id} data-testid="position-row" className="flex items-center justify-between p-2 text-sm border-b border-white/5 hover:bg-white/5 group">
                        <div className="flex gap-2">
                            <span className={`font-bold ${pos.type === TradeType.BUY ? 'text-[#2EB886]' : 'text-[#E03C31]'}`}>
                                {pos.type === TradeType.BUY ? 'BUY' : 'SELL'}
                            </span>
                            <span className="text-white/80">{pos.symbol}</span>
                            <span className="text-white/40 text-xs mt-0.5">{pos.quantity}</span>
                        </div>
                        <div className="flex items-center gap-3">
                            <div className={`font-mono ${(pos.pnl || 0) >= 0 ? 'text-[#2EB886]' : 'text-[#E03C31]'}`}>
                                {(pos.pnl || 0) >= 0 ? '+' : ''}{(pos.pnl || 0).toFixed(2)}
                            </div>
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

            {/* Quick Stats Footer */}
            <div className="p-2 border-t border-white/5 bg-white/5 flex justify-between text-xs">
                <span className="text-white/40">Balance: <span className="text-white">${balance.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span></span>
                <span className="text-white/40">Equity: <span className={(unrealizedPnL >= 0 ? "text-[#2EB886]" : "text-[#E03C31]")}>${equity.toLocaleString()}</span></span>
            </div>
        </div>
    );
};
