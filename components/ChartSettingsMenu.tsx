import React from 'react';
import { useUI } from '../context';

export const ChartSettingsMenu: React.FC<{
    isOpen: boolean;
    onClose: () => void;
}> = ({ isOpen, onClose }) => {
    const { state: uiState, updateChartSettings } = useUI();

    if (!isOpen) return null;

    const { chartSettings } = uiState;

    return (
        <div className="absolute top-11 right-0 w-64 mica border border-white/10 rounded-xl shadow-2xl py-3 z-[200] overflow-hidden">
            <div className="px-4 pb-2 mb-2 border-b border-white/5 flex items-center justify-between">
                <span className="text-[11px] font-bold text-white uppercase tracking-wider">Chart Settings</span>
                <button onClick={onClose} className="text-white/40 hover:text-white transition-colors">
                    <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M6 18L18 6M6 6l12 12" /></svg>
                </button>
            </div>

            <div className="px-1 flex flex-col gap-0.5">
                {/* Timeframe Strategy */}
                <div className="px-3 py-2">
                    <div className="text-[10px] text-white/30 uppercase font-bold mb-2">Switch Strategy</div>
                    <div className="grid grid-cols-2 gap-1 bg-black/20 rounded-lg p-1 border border-white/5">
                        <button
                            onClick={() => updateChartSettings({ timeframeStrategy: 'maintain-range' })}
                            className={`px-2 py-1.5 rounded text-[9px] font-bold transition-all ${chartSettings.timeframeStrategy === 'maintain-range' ? 'bg-[#C1B4FF] text-black shadow-lg shadow-[#C1B4FF]/20' : 'text-white/40 hover:text-white/60'}`}
                        >
                            Sync Range
                        </button>
                        <button
                            onClick={() => updateChartSettings({ timeframeStrategy: 'maintain-count' })}
                            className={`px-2 py-1.5 rounded text-[9px] font-bold transition-all ${chartSettings.timeframeStrategy === 'maintain-count' ? 'bg-[#C1B4FF] text-black shadow-lg shadow-[#C1B4FF]/20' : 'text-white/40 hover:text-white/60'}`}
                        >
                            Sync Count
                        </button>
                    </div>
                </div>

                {/* Toggles */}
                <div className="px-4 py-2 flex items-center justify-between group">
                    <span className="text-[11px] font-medium text-white/70">Price Precision</span>
                    <div className="flex items-center gap-2">
                        <button
                            onClick={() => updateChartSettings({ pricePrecision: Math.max(0, chartSettings.pricePrecision - 1) })}
                            className="w-5 h-5 flex items-center justify-center rounded border border-white/10 hover:bg-white/5 text-white/40 hover:text-white"
                        >
                            -
                        </button>
                        <span className="text-[11px] font-mono text-[#C1B4FF] w-4 text-center">{chartSettings.pricePrecision}</span>
                        <button
                            onClick={() => updateChartSettings({ pricePrecision: Math.min(8, chartSettings.pricePrecision + 1) })}
                            className="w-5 h-5 flex items-center justify-center rounded border border-white/10 hover:bg-white/5 text-white/40 hover:text-white"
                        >
                            +
                        </button>
                    </div>
                </div>

                {chartSettings.timeframeStrategy === 'maintain-count' && (
                    <>
                        <div className="h-[1px] bg-white/5 mx-3 my-1" />
                        <div className="px-3 py-2">
                            <div className="text-[10px] text-white/30 uppercase font-bold mb-2">Anchor Point</div>
                            <div className="grid grid-cols-3 gap-1 bg-black/20 rounded-lg p-1 border border-white/5">
                                {(['left', 'center', 'right'] as const).map(anchor => (
                                    <button
                                        key={anchor}
                                        onClick={() => updateChartSettings({ anchorPoint: anchor })}
                                        className={`px-1 py-1 rounded text-[9px] font-bold transition-all capitalize ${chartSettings.anchorPoint === anchor ? 'bg-blue-500/40 text-white shadow-lg shadow-blue-500/10' : 'text-white/40 hover:text-white/60'}`}
                                    >
                                        {anchor}
                                    </button>
                                ))}
                            </div>
                        </div>
                    </>
                )}
            </div>

            <div className="mt-2 px-4 pt-2 border-t border-white/5 flex flex-col gap-1">
                <div className="text-[9px] text-white/20 italic italic-none leading-tight font-medium">
                    Shift+Click scale to toggle log axis.<br />
                    Double-click scale to reset.
                </div>
            </div>
        </div>
    );
};
