import React, { useState } from 'react';
import { useAccount, useEngine, useData } from '../../context';
import { OrderType, Side } from '../../types';
import { useUI } from '../../context/UIContext';
import { SidebarSection } from '../ui/DataDisplay';

export const OrderTicket: React.FC = () => {
    const { currentAccount } = useAccount();
    const { core } = useEngine();
    const { state: dataState } = useData();
    const { state: uiState, setPickingPriceFor } = useUI();

    const [direction, setDirection] = useState<'BUY' | 'SELL'>('BUY');
    const [orderType, setOrderType] = useState<OrderType>(OrderType.MARKET);
    const [volume, setVolume] = useState('0.10');
    const [price, setPrice] = useState('');
    const [stopLoss, setStopLoss] = useState('');
    const [takeProfit, setTakeProfit] = useState('');

    const handleSubmit = () => {
        if (!currentAccount) return;

        const numericVolume = parseFloat(volume);
        if (isNaN(numericVolume) || numericVolume <= 0) return;

        const numericPrice = parseFloat(price);
        if (orderType !== OrderType.MARKET && (isNaN(numericPrice) || numericPrice <= 0)) return;

        const sl = stopLoss ? parseFloat(stopLoss) : undefined;
        const tp = takeProfit ? parseFloat(takeProfit) : undefined;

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

        core.placeOrder(order as any);
        setStopLoss('');
        setTakeProfit('');
        setPrice('');
    };

    // Effect to handle price picking from chart
    React.useEffect(() => {
        const handlePriceSelection = (e: any) => {
            if (!uiState.pickingPriceFor) return;
            const selectedPrice = e.detail.price.toFixed(uiState.chartSettings.pricePrecision);

            if (uiState.pickingPriceFor === 'limitPrice') setPrice(selectedPrice);
            else if (uiState.pickingPriceFor === 'stopLoss') setStopLoss(selectedPrice);
            else if (uiState.pickingPriceFor === 'takeProfit') setTakeProfit(selectedPrice);

            setPickingPriceFor(null);
        };

        window.addEventListener('chart-price-selected', handlePriceSelection);
        return () => window.removeEventListener('chart-price-selected', handlePriceSelection);
    }, [uiState.pickingPriceFor, setPickingPriceFor, uiState.chartSettings.pricePrecision]);

    const isBuy = direction === 'BUY';
    const accentColor = isBuy ? 'bg-[#2EB886]' : 'bg-[#E03C31]';

    const renderInputWithPicker = (label: string, value: string, onChange: (v: string) => void, fieldKey: string) => (
        <div className="flex flex-col gap-1.5 flex-1 transition-all duration-300">
            <label className="text-[10px] uppercase text-white/30 font-medium tracking-wider">{label}</label>
            <div className={`relative flex items-center border rounded-sm transition-all ${uiState.pickingPriceFor === fieldKey ? 'border-[#C1B4FF] ring-1 ring-[#C1B4FF]/20 shadow-[0_0_10px_rgba(193,180,255,0.1)]' : 'border-white/10 bg-black/40'}`}>
                <input
                    type="number"
                    value={value}
                    onChange={(e) => onChange(e.target.value)}
                    className="w-full bg-transparent p-2 text-right font-mono text-[11px] text-white/80 outline-none"
                    placeholder="0.00000"
                />
                <button
                    onClick={() => setPickingPriceFor(uiState.pickingPriceFor === fieldKey ? null : fieldKey)}
                    className={`px-2 h-full flex items-center transition-all ${uiState.pickingPriceFor === fieldKey ? 'text-[#C1B4FF]' : 'text-white/20 hover:text-white/60'}`}
                    title="Pick from chart"
                >
                    <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 15l-2 5L9 9l11 4-5 2zm0 0l5 5M7.188 2.239l.777 2.897M5.136 7.965l-2.898-.777M13.95 4.05l-2.122 2.122m-5.657 5.656l-2.12 2.122" /></svg>
                </button>
            </div>
        </div>
    );

    return (
        <div className="flex flex-col px-5 gap-5">
            {/* Direction Toggle */}
            <div className="flex bg-black/40 border border-white/5 rounded-sm p-0.5">
                <button
                    onClick={() => setDirection('BUY')}
                    className={`flex-1 py-1.5 text-[11px] font-bold rounded-sm transition-all ${isBuy ? 'bg-[#2EB886] text-white shadow-sm' : 'text-white/40 hover:text-white'}`}
                >
                    BUY
                </button>
                <button
                    onClick={() => setDirection('SELL')}
                    className={`flex-1 py-1.5 text-[11px] font-bold rounded-sm transition-all ${!isBuy ? 'bg-[#E03C31] text-white shadow-sm' : 'text-white/40 hover:text-white'}`}
                >
                    SELL
                </button>
            </div>

            {/* Order Type Selector */}
            <div className="flex gap-2">
                {['MARKET', 'LIMIT', 'STOP'].map((type) => (
                    <button
                        key={type}
                        onClick={() => setOrderType(type as any)}
                        className={`flex-1 py-1 text-[10px] font-medium rounded-sm border transition-all ${orderType === type ? 'border-[#C1B4FF]/40 bg-[#C1B4FF]/5 text-[#C1B4FF]' : 'border-white/5 bg-white/5 text-white/30 hover:text-white/60'}`}
                    >
                        {type}
                    </button>
                ))}
            </div>

            {/* Inputs Grid */}
            <div className="flex flex-col gap-4">
                <div className="flex flex-col gap-1.5">
                    <label htmlFor="volume-input" className="text-[10px] uppercase text-white/30 font-medium tracking-wider">Volume (Lots)</label>
                    <input
                        id="volume-input"
                        type="number"
                        value={volume}
                        onChange={(e) => setVolume(e.target.value)}
                        className="bg-black/40 border border-white/10 rounded-sm p-2 text-right font-mono text-[11px] text-white/80 outline-none focus:border-white/30"
                    />
                </div>

                {orderType !== 'MARKET' && (
                    <div className="flex flex-col gap-1.5 flex-1 transition-all duration-300">
                        <label htmlFor="price-input" className="text-[10px] uppercase text-white/30 font-medium tracking-wider">Order Price</label>
                        <div className={`relative flex items-center border rounded-sm transition-all ${uiState.pickingPriceFor === 'limitPrice' ? 'border-[#C1B4FF] ring-1 ring-[#C1B4FF]/20 shadow-[0_0_10px_rgba(193,180,255,0.1)]' : 'border-white/10 bg-black/40'}`}>
                            <input
                                id="price-input"
                                type="number"
                                value={price}
                                onChange={(e) => setPrice(e.target.value)}
                                className="w-full bg-transparent p-2 text-right font-mono text-[11px] text-white/80 outline-none"
                                placeholder="0.00000"
                            />
                            <button
                                onClick={() => setPickingPriceFor(uiState.pickingPriceFor === 'limitPrice' ? null : 'limitPrice')}
                                className={`px-2 h-full flex items-center transition-all ${uiState.pickingPriceFor === 'limitPrice' ? 'text-[#C1B4FF]' : 'text-white/20 hover:text-white/60'}`}
                                title="Pick price from chart"
                            >
                                <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 15l-2 5L9 9l11 4-5 2zm0 0l5 5M7.188 2.239l.777 2.897M5.136 7.965l-2.898-.777M13.95 4.05l-2.122 2.122m-5.657 5.656l-2.12 2.122" /></svg>
                            </button>
                        </div>
                    </div>
                )}

                <div className="flex gap-3">
                    <div className="flex flex-col gap-1.5 flex-1 transition-all duration-300">
                        <label htmlFor="sl-input" className="text-[10px] uppercase text-white/30 font-medium tracking-wider">Stop Loss</label>
                        <div className={`relative flex items-center border rounded-sm transition-all ${uiState.pickingPriceFor === 'stopLoss' ? 'border-[#C1B4FF] ring-1 ring-[#C1B4FF]/20 shadow-[0_0_10px_rgba(193,180,255,0.1)]' : 'border-white/10 bg-black/40'}`}>
                            <input
                                id="sl-input"
                                type="number"
                                value={stopLoss}
                                onChange={(e) => setStopLoss(e.target.value)}
                                className="w-full bg-transparent p-2 text-right font-mono text-[11px] text-white/80 outline-none"
                                placeholder="0.00000"
                            />
                            <button
                                onClick={() => setPickingPriceFor(uiState.pickingPriceFor === 'stopLoss' ? null : 'stopLoss')}
                                className={`px-2 h-full flex items-center transition-all ${uiState.pickingPriceFor === 'stopLoss' ? 'text-[#C1B4FF]' : 'text-white/20 hover:text-white/60'}`}
                                title="Pick stop loss from chart"
                            >
                                <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 15l-2 5L9 9l11 4-5 2zm0 0l5 5M7.188 2.239l.777 2.897M5.136 7.965l-2.898-.777M13.95 4.05l-2.122 2.122m-5.657 5.656l-2.12 2.122" /></svg>
                            </button>
                        </div>
                    </div>

                    <div className="flex flex-col gap-1.5 flex-1 transition-all duration-300">
                        <label htmlFor="tp-input" className="text-[10px] uppercase text-white/30 font-medium tracking-wider">Take Profit</label>
                        <div className={`relative flex items-center border rounded-sm transition-all ${uiState.pickingPriceFor === 'takeProfit' ? 'border-[#C1B4FF] ring-1 ring-[#C1B4FF]/20 shadow-[0_0_10px_rgba(193,180,255,0.1)]' : 'border-white/10 bg-black/40'}`}>
                            <input
                                id="tp-input"
                                type="number"
                                value={takeProfit}
                                onChange={(e) => setTakeProfit(e.target.value)}
                                className="w-full bg-transparent p-2 text-right font-mono text-[11px] text-white/80 outline-none"
                                placeholder="0.00000"
                            />
                            <button
                                onClick={() => setPickingPriceFor(uiState.pickingPriceFor === 'takeProfit' ? null : 'takeProfit')}
                                className={`px-2 h-full flex items-center transition-all ${uiState.pickingPriceFor === 'takeProfit' ? 'text-[#C1B4FF]' : 'text-white/20 hover:text-white/60'}`}
                                title="Pick take profit from chart"
                            >
                                <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 15l-2 5L9 9l11 4-5 2zm0 0l5 5M7.188 2.239l.777 2.897M5.136 7.965l-2.898-.777M13.95 4.05l-2.122 2.122m-5.657 5.656l-2.12 2.122" /></svg>
                            </button>
                        </div>
                    </div>
                </div>
            </div>

            {/* Execution Button */}
            <button
                onClick={handleSubmit}
                disabled={!currentAccount}
                className={`py-3 rounded-sm font-bold text-[11px] text-white shadow-lg transition-all active:scale-[0.98] ${accentColor} hover:brightness-110 disabled:opacity-50 mt-2`}
            >
                {!currentAccount
                    ? "SELECT ACCOUNT TO TRADE"
                    : orderType === 'MARKET' ? `${direction} MARKET` : `PLACE ${orderType} ${direction}`}
            </button>
        </div>
    );
};
