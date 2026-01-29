
import React, { useState } from 'react';
import { useVirtualAccounts, useEngine, useData } from '../../context';
import { TradeType, TradeStatus } from '../../types';
import { OrderType, Side } from '../../services/engine/OrderEngine'; // Correct import

export const OrderTicket: React.FC = () => {
    const { activeAccount } = useVirtualAccounts();
    const { core } = useEngine();
    const { state: dataState } = useData();

    const [direction, setDirection] = useState<'BUY' | 'SELL'>('BUY');
    const [orderType, setOrderType] = useState<OrderType>(OrderType.MARKET);
    const [volume, setVolume] = useState('0.10');
    const [price, setPrice] = useState('');
    const [stopLoss, setStopLoss] = useState('');
    const [takeProfit, setTakeProfit] = useState('');

    const handleSubmit = () => {
        if (!activeAccount) return;

        const numericVolume = parseFloat(volume);
        if (isNaN(numericVolume) || numericVolume <= 0) {
            alert("Invalid Volume");
            return;
        }

        const numericPrice = parseFloat(price);
        if (orderType !== OrderType.MARKET && (isNaN(numericPrice) || numericPrice <= 0)) {
            alert("Invalid Price for Limit/Stop order");
            return;
        }

        const sl = stopLoss ? parseFloat(stopLoss) : undefined;
        const tp = takeProfit ? parseFloat(takeProfit) : undefined;

        // Create Order Object
        const order = {
            id: crypto.randomUUID(),
            symbol: dataState.currentSymbol,
            type: orderType,
            side: direction === 'BUY' ? Side.BUY : Side.SELL,
            quantity: numericVolume,
            price: orderType === OrderType.MARKET ? undefined : numericPrice,
            stopLoss: sl,
            takeProfit: tp
        };

        // Dispatch to Engine
        core.placeOrder(order as any); // Cast only if strictly needed, but should match now.
        console.log(`[OrderTicket] Submitted real order:`, order);

        // Reset inputs
        setStopLoss('');
        setTakeProfit('');
        setPrice('');
    };

    const isBuy = direction === 'BUY';
    const accentColor = isBuy ? 'bg-[#2EB886]' : 'bg-[#E03C31]';
    const textColor = isBuy ? 'text-[#2EB886]' : 'text-[#E03C31]';

    return (
        <div className="flex-1 flex flex-col p-4 overflow-y-auto gap-4">
            {/* Direction Toggle */}
            <div className="flex bg-white/5 rounded p-1">
                <button
                    onClick={() => setDirection('BUY')}
                    className={`flex-1 py-2 text-sm font-bold rounded transition-colors ${isBuy ? 'bg-[#2EB886] text-white' : 'text-white/40 hover:text-white'}`}
                >
                    BUY
                </button>
                <button
                    onClick={() => setDirection('SELL')}
                    className={`flex-1 py-2 text-sm font-bold rounded transition-colors ${!isBuy ? 'bg-[#E03C31] text-white' : 'text-white/40 hover:text-white'}`}
                >
                    SELL
                </button>
            </div>

            {/* Order Type */}
            <div className="flex gap-2 text-xs">
                {['MARKET', 'LIMIT', 'STOP'].map((type) => (
                    <button
                        key={type}
                        onClick={() => setOrderType(type as any)}
                        className={`flex-1 py-1 rounded border ${orderType === type ? 'border-accent text-accent' : 'border-white/10 text-white/40'}`}
                    >
                        {type}
                    </button>
                ))}
            </div>

            {/* Inputs */}
            <div className="flex flex-col gap-3">
                <div className="flex flex-col gap-1">
                    <label className="text-[10px] uppercase text-white/40 font-bold">Volume</label>
                    <input
                        type="number"
                        value={volume}
                        onChange={(e) => setVolume(e.target.value)}
                        className="bg-black/20 border border-white/10 rounded p-2 text-right font-mono text-sm outline-none focus:border-white/30"
                    />
                </div>

                {orderType !== 'MARKET' && (
                    <div className="flex flex-col gap-1">
                        <label className="text-[10px] uppercase text-white/40 font-bold">Price</label>
                        <input
                            type="number"
                            value={price}
                            onChange={(e) => setPrice(e.target.value)}
                            className="bg-black/20 border border-white/10 rounded p-2 text-right font-mono text-sm outline-none focus:border-white/30"
                        />
                    </div>
                )}

                <div className="flex gap-2">
                    <div className="flex-1 flex flex-col gap-1">
                        <label className="text-[10px] uppercase text-white/40 font-bold">Stop Loss</label>
                        <input
                            type="number"
                            placeholder="Optional"
                            value={stopLoss}
                            onChange={(e) => setStopLoss(e.target.value)}
                            className="bg-black/20 border border-white/10 rounded p-2 text-right font-mono text-sm outline-none focus:border-white/30"
                        />
                    </div>
                    <div className="flex-1 flex flex-col gap-1">
                        <label className="text-[10px] uppercase text-white/40 font-bold">Take Profit</label>
                        <input
                            type="number"
                            placeholder="Optional"
                            value={takeProfit}
                            onChange={(e) => setTakeProfit(e.target.value)}
                            className="bg-black/20 border border-white/10 rounded p-2 text-right font-mono text-sm outline-none focus:border-white/30"
                        />
                    </div>
                </div>
            </div>

            {/* Smart Submit */}
            <button
                onClick={handleSubmit}
                disabled={!activeAccount}
                className={`mt-auto py-3 rounded font-bold text-white shadow-lg transition-transform active:scale-95 ${accentColor} disabled:opacity-50`}
            >
                {orderType === 'MARKET' ? `${direction} MARKET` : `PLACE ${orderType}`}
            </button>
        </div>
    );
};
