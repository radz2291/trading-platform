import React, { memo } from 'react';
import { Timeframe } from '../../types';
import { TIMEFRAMES } from '../../context';

export interface SymbolRowProps {
    symbolId: string;
    asset: { symbol: string; name: string };
    isExpanded: boolean;
    onToggle: () => void;
    isActive: boolean;
    onToggleActive: (e: React.MouseEvent) => void;
    stats: Record<string, { count: number; start: number; end: number }>;
    syncConfig: { label: string; value: { limit?: number; start?: Date } };
    setSyncConfig: (config: { label: string; value: { limit?: number; start?: Date } }) => void;
    onSync: (tf: Timeframe) => void;
    loadingTfs: Record<string, boolean>;
    syncProgress: number;
    onClearCache: () => void;
    isConfirmingDelete: boolean;
    syncOptions: { label: string; value: { limit?: number; start?: Date } }[];
}

export const SymbolRow: React.FC<SymbolRowProps> = memo(({
    symbolId, asset, isExpanded, onToggle, isActive, onToggleActive, stats, syncConfig, setSyncConfig, onSync, loadingTfs, syncProgress, onClearCache, isConfirmingDelete, syncOptions
}) => {
    const syncStatusColor = (progress: number) => {
        if (progress === 100) return 'bg-[#10b981]';
        if (progress > 0) return 'bg-yellow-400 animate-pulse';
        return 'bg-white/10';
    };

    const formatDate = (timestamp: number) => {
        return new Date(timestamp * 1000).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: '2-digit' });
    };

    const totalCandles = Object.values(stats).reduce((acc, s) => acc + s.count, 0);

    return (
        <div className="flex flex-col border-b border-white/[0.04] last:border-0">
            {/* Symbol Row - High Density Table Design */}
            <div
                className="flex items-center justify-between px-3 py-2 cursor-pointer transition-colors hover:bg-white/[0.02]"
                onClick={onToggle}
            >
                <div className="flex items-center gap-3">
                    <div className={`w-1.5 h-1.5 rounded-full ${syncStatusColor(syncProgress)}`} />
                    <span className="text-[11px] font-normal text-white/80">{asset.symbol}</span>
                </div>

                <div className="flex items-center gap-4">
                    {totalCandles > 0 && (
                        <span className="text-[10px] text-white/40 tabular-nums">{(totalCandles / 1000).toFixed(1)}k candles</span>
                    )}

                    {/* Toggle Switch on Right */}
                    <div
                        onClick={onToggleActive}
                        className="w-6 h-3.5 rounded-full p-0.5 transition-colors cursor-pointer bg-white/10"
                    >
                        <div className={`w-2.5 h-2.5 rounded-full transition-all ${isActive ? 'translate-x-[10px] bg-[#C1B4FF]' : 'translate-x-0 bg-white/60'}`} />
                    </div>
                </div>
            </div>

            {isExpanded && (
                <div className="pb-4 mb-1 animate-in fade-in duration-200">
                    {/* Data Index Table */}
                    <div className="grid grid-cols-[60px_80px_1fr_32px] border-y border-white/10 h-7 items-center mt-1 pr-3">
                        <div className="px-3 border-r border-white/[0.05] h-full flex items-center text-[10px] text-white/30 font-medium">Time</div>
                        <div className="px-3 border-r border-white/[0.05] h-full flex items-center justify-end text-[10px] text-white/30 font-medium">Count</div>
                        <div className="px-3 border-r border-white/[0.05] h-full flex items-center text-[10px] text-white/30 font-medium">Range</div>
                        <div className="h-full flex items-center justify-end text-[10px] text-white/30 font-medium">Sync</div>
                    </div>

                    {TIMEFRAMES.map((tf, idx) => {
                        const stat = stats[tf];
                        const isLoading = loadingTfs[`${symbolId}-${tf}`];

                        return (
                            <div key={tf} className={`grid grid-cols-[60px_80px_1fr_32px] items-center border-b border-white/[0.02] last:border-0 h-8 hover:bg-white/[0.04] transition-colors group/item pr-3`}>
                                <div className="px-3 border-r border-white/[0.03] h-full flex items-center text-[11px] text-white/80">{tf}</div>
                                <div className="text-right tabular-nums px-3 border-r border-white/[0.03] h-full flex items-center justify-end text-[11px] text-white/80">
                                    {stat ? stat.count.toLocaleString() : '-'}
                                </div>
                                <div className="px-3 border-r border-white/[0.03] h-full flex items-center truncate text-[11px] text-white/40">
                                    {stat ? `${formatDate(stat.start)} — ${formatDate(stat.end)}` : ''}
                                </div>
                                <div className="flex justify-end items-center h-full">
                                    {isLoading ? (
                                        <svg className="animate-spin h-3.5 w-3.5 text-[#C1B4FF]" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path></svg>
                                    ) : (
                                        <button
                                            disabled={!isActive}
                                            onClick={(e) => { e.stopPropagation(); onSync(tf); }}
                                            className="p-1 hover:bg-[#C1B4FF]/20 rounded text-white/30 hover:text-[#C1B4FF] transition-colors disabled:opacity-10 disabled:hover:bg-transparent"
                                        >
                                            <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" /></svg>
                                        </button>
                                    )}
                                </div>
                            </div>
                        );
                    })}

                    {/* Properties Panel BELOW the table */}
                    <div className="px-3 py-3 border-t border-white/[0.05] mt-1">
                        <div className="flex items-center gap-3">
                            <span className="text-[10px] text-white/30 w-12 shrink-0 font-medium">Sync</span>
                            <select
                                value={syncConfig.label}
                                onChange={(e) => {
                                    const opt = syncOptions.find(o => o.label === e.target.value);
                                    if (opt) setSyncConfig(opt);
                                }}
                                disabled={!isActive}
                                className="flex-1 bg-black/40 border border-white/10 rounded-sm px-2 py-1 text-[11px] text-white/80 focus:outline-none focus:border-[#C1B4FF]/40 disabled:opacity-30 cursor-pointer"
                            >
                                {syncOptions.map(opt => (
                                    <option key={opt.label} value={opt.label} className="bg-[#1A1A1A]">
                                        {opt.label}
                                    </option>
                                ))}
                            </select>

                            <button
                                onClick={(e) => { e.stopPropagation(); onClearCache(); }}
                                className={`px-4 py-1 rounded-sm text-[11px] transition-all border shrink-0 ${isConfirmingDelete
                                    ? 'bg-red-500/20 border-red-500/50 text-red-200'
                                    : 'bg-white/5 border-white/10 text-white/60 hover:bg-white/10 hover:text-white'
                                    }`}
                            >
                                {isConfirmingDelete ? 'Confirm' : 'Purge'}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
});
