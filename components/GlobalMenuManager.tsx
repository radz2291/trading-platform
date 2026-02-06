import React, { useState } from 'react';
import { useData, useUI, useWatchlist, useReplay, useAccount, TIMEFRAMES } from '../context';
import { ChartSettingsMenu } from './ChartSettingsMenu';
import SyncStatusIndicator from './SyncStatusIndicator';
import { Asset } from '../types';
import { IndicatorRegistry } from '../services/indicators/IndicatorRegistry';
import { IndicatorMetadata } from '../types/Indicator';

interface GlobalMenuManagerProps {
    isDrawingToolbarVisible: boolean;
    setIsDrawingToolbarVisible: (visible: boolean) => void;
}

export const GlobalMenuManager: React.FC<GlobalMenuManagerProps> = ({
    isDrawingToolbarVisible,
    setIsDrawingToolbarVisible
}) => {
    const { state: dataState, setSymbol, setTimeframe } = useData();
    const { state: uiState } = useUI();
    const { state: replayState, toggleReplay } = useReplay();
    const { watchlist } = useWatchlist();
    const [activeMenu, setActiveMenu] = useState<'symbol' | 'indicators' | 'settings' | 'more' | null>(null);
    const [availableIndicators, setAvailableIndicators] = useState<IndicatorMetadata[]>([]);

    // Load indicators on open
    const handleOpenIndicators = () => {
        if (activeMenu === 'indicators') {
            setActiveMenu(null);
            return;
        }
        setAvailableIndicators(IndicatorRegistry.getAvailableIndicators());
        setActiveMenu('indicators');
    };

    const handleSelectIndicator = (id: string) => {
        console.log(`[UI] Select Indicator: ${id}`);
        // In V0.2 this will actually load the plugin
        setActiveMenu(null);
    };

    const railBtnClass = (isActive: boolean) =>
        `px-2.5 py-1 rounded text-[12px] font-semibold transition-all shrink-0 flex items-center justify-center gap-1.5 ${isActive ? 'bg-white/10 text-white' : 'text-[#8E8E93] hover:text-white hover:bg-white/5'
        }`;

    const watchlistAssets = React.useMemo(() => {
        return dataState.availableAssets.filter(asset => watchlist.includes(asset.id));
    }, [dataState.availableAssets, watchlist]);

    const currentAsset = React.useMemo(() => {
        const found = dataState.availableAssets.find(a => a.id === dataState.currentSymbol);
        if (found) return found;
        if (dataState.availableAssets.length > 0) return dataState.availableAssets[0];
        return { id: dataState.currentSymbol, name: dataState.currentSymbol, symbol: dataState.currentSymbol, price: 0, change: 0 };
    }, [dataState.currentSymbol, dataState.availableAssets]);

    return (
        <div className="h-12 border-b border-white/5 flex items-center justify-between px-4 bg-black/40 backdrop-blur-md shrink-0 z-[100] safe-pt">
            {/* Left Group: Symbol & Timeframe */}
            <div className="flex items-center gap-4 h-full relative">
                <div className="relative">
                    <button
                        onClick={() => setActiveMenu(activeMenu === 'symbol' ? null : 'symbol')}
                        disabled={dataState.isAssetsLoading}
                        className="flex items-center gap-2 hover:bg-white/5 px-2 py-1 rounded transition-colors group disabled:opacity-50"
                    >
                        <div className="flex flex-col items-start leading-none">
                            <span className="text-[14px] font-bold text-white shrink-0">
                                {dataState.isAssetsLoading ? 'Discovering...' : currentAsset.symbol}
                            </span>
                            {!dataState.isAssetsLoading && (
                                <span className="text-[10px] text-white/40 font-medium">Market Active</span>
                            )}
                        </div>
                        {!dataState.isAssetsLoading && (
                            <svg className={`w-3 h-3 text-white/20 group-hover:text-white/60 transition-transform ${activeMenu === 'symbol' ? 'rotate-180' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M19 9l-7 7-7-7" /></svg>
                        )}
                    </button>
                    {activeMenu === 'symbol' && (
                        <div className="absolute top-11 left-0 w-48 mica border border-white/10 rounded-xl shadow-2xl py-1.5 z-[200] max-h-96 overflow-y-auto no-scrollbar">
                            <div className="px-3 py-1 mb-1 border-b border-white/5">
                                <span className="text-[10px] font-bold text-white/30 uppercase tracking-widest">Watchlist ({watchlist.length})</span>
                            </div>
                            {watchlistAssets.length === 0 ? (
                                <div className="px-3 py-4 text-center">
                                    <span className="text-[10px] text-white/40 block mb-2">No symbols ready</span>
                                    <p className="text-[10px] text-white/30">Use Data Hub to add symbols</p>
                                </div>
                            ) : (
                                watchlistAssets.map(asset => (
                                    <button key={asset.id} onClick={() => { setSymbol(asset.id); setActiveMenu(null); }} className={`w-full px-3 py-2 flex items-center justify-between hover:bg-white/5 ${dataState.currentSymbol === asset.id ? 'bg-[#C1B4FF]/10 text-[#C1B4FF]' : 'text-white/70 hover:text-white'}`}>
                                        <span className="text-[11px] font-bold uppercase tracking-tight">{asset.symbol}</span>
                                        <span className="text-[10px] text-white/30">{asset.name}</span>
                                    </button>
                                ))
                            )}
                        </div>
                    )}
                </div>
                <div className="h-4 w-[1px] bg-white/10 mx-1 shrink-0" />
                <div className="flex items-center gap-1 overflow-x-auto no-scrollbar px-1 h-full">
                    {TIMEFRAMES.map(tf => (
                        <button key={tf} onClick={() => setTimeframe(tf)} className={railBtnClass(dataState.currentTimeframe === tf)}>{tf}</button>
                    ))}
                </div>


                <div className="h-4 w-[1px] bg-white/10 mx-1 shrink-0" />

                {/* Indicators Menu */}
                <div className="relative">
                    <button
                        onClick={handleOpenIndicators}
                        className={railBtnClass(activeMenu === 'indicators')}
                    >
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" /></svg>
                        <span className="hidden sm:inline">Indicators</span>
                    </button>
                    {activeMenu === 'indicators' && (
                        <div className="absolute top-11 left-0 w-64 mica border border-white/10 rounded-xl shadow-2xl py-1.5 z-[200]">
                            <div className="px-3 py-1 mb-1 border-b border-white/5">
                                <span className="text-[10px] font-bold text-white/30 uppercase tracking-widest">Available Scripts</span>
                            </div>
                            {availableIndicators.length === 0 ? (
                                <div className="px-4 py-2 text-white/40 text-xs">No indicators found</div>
                            ) : (
                                availableIndicators.map(ind => (
                                    <button
                                        key={ind.id}
                                        onClick={() => handleSelectIndicator(ind.id)}
                                        className="w-full px-3 py-2 flex items-center justify-between hover:bg-white/5 text-left group"
                                    >
                                        <div>
                                            <span className="text-[12px] font-bold text-white/80 group-hover:text-white block">{ind.name}</span>
                                            <span className="text-[10px] text-white/40">{ind.group}</span>
                                        </div>
                                        <svg className="w-3 h-3 text-white/20 group-hover:text-[#C1B4FF] opacity-0 group-hover:opacity-100" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 4v16m8-8H4" /></svg>
                                    </button>
                                ))
                            )}
                        </div>
                    )}
                </div>
            </div>

            {/* Right Group: Tools, Replay, Settings */}
            <div className="flex items-center gap-1.5 shrink-0">
                <SyncStatusIndicator variant="compact" />
                <div className="h-4 w-[1px] bg-white/10 mx-1 shrink-0" />
                <button onClick={() => setIsDrawingToolbarVisible(!isDrawingToolbarVisible)} className={railBtnClass(isDrawingToolbarVisible)}>
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" /></svg>
                    <span className="hidden sm:inline">Tools</span>
                </button>
                <button onClick={() => toggleReplay()} className={railBtnClass(replayState.isReplayMode)}>
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" /></svg>
                    <span className="hidden sm:inline">Replay</span>
                </button>
                <div className="h-4 w-[1px] bg-white/10 mx-1 shrink-0" />
                <div className="relative">
                    <button
                        onClick={() => setActiveMenu(activeMenu === 'settings' ? null : 'settings')}
                        className={railBtnClass(activeMenu === 'settings')}
                    >
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" /></svg>
                    </button>
                    <ChartSettingsMenu isOpen={activeMenu === 'settings'} onClose={() => setActiveMenu(null)} />
                </div>
            </div>
        </div >
    );
}
