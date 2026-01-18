import React, { useState, useEffect, useCallback } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { useData, useWatchlist, TIMEFRAMES } from '../context';
import { SidebarSection } from './ui/DataDisplay';
import { db } from '../services/DatabaseService';
import { Timeframe } from '../types';
import SyncStatusIndicator from './SyncStatusIndicator';
import { getSyncManager } from '../services/SyncManager';

const SYNC_OPTIONS = [
    { label: 'Last 2k candles', value: { limit: 2000 } },
    { label: 'Last 10k candles', value: { limit: 10000 } },
    { label: 'Last month', value: { start: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000), limit: undefined } },
    { label: 'Last 3 months', value: { start: new Date(Date.now() - 90 * 24 * 60 * 60 * 1000), limit: undefined } },
    { label: 'Full history', value: { start: new Date(0), limit: undefined } }
];

// =============================================================================
// Sub-Components
// =============================================================================

interface SymbolItemProps {
    symbolId: string;
    asset: { symbol: string; name: string };
    isExpanded: boolean;
    onToggle: () => void;
    isActive: boolean;
    onToggleActive: (e: React.MouseEvent) => void;
    stats: Record<string, { count: number; start: number; end: number }>;
    syncConfig: typeof SYNC_OPTIONS[0];
    setSyncConfig: (config: typeof SYNC_OPTIONS[0]) => void;
    onSync: (tf: Timeframe) => void;
    loadingTfs: Record<string, boolean>;
    syncProgress: number;
    onClearCache: () => void;
    isConfirmingDelete: boolean;
}

const SymbolItem: React.FC<SymbolItemProps> = ({
    symbolId, asset, isExpanded, onToggle, isActive, onToggleActive, stats, syncConfig, setSyncConfig, onSync, loadingTfs, syncProgress, onClearCache, isConfirmingDelete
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
                                    const opt = SYNC_OPTIONS.find(o => o.label === e.target.value);
                                    if (opt) setSyncConfig(opt);
                                }}
                                disabled={!isActive}
                                className="flex-1 bg-black/40 border border-white/10 rounded-sm px-2 py-1 text-[11px] text-white/80 focus:outline-none focus:border-[#C1B4FF]/40 disabled:opacity-30 cursor-pointer"
                            >
                                {SYNC_OPTIONS.map(opt => (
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
};

// =============================================================================
// Main Component
// =============================================================================

const DataReadinessHub: React.FC = () => {
    const { state, downloadData, clearData, purgeOrphanedData } = useData();
    const { watchlist, addToWatchlist, removeFromWatchlist, syncProgress } = useWatchlist();
    const [isAddingWatchlist, setIsAddingWatchlist] = useState(false);
    const [searchQuery, setSearchQuery] = useState('');
    const [expandedSymbol, setExpandedSymbol] = useState<string | null>(null);
    const [allSymbolStats, setAllSymbolStats] = useState<Record<string, Record<string, { count: number; start: number; end: number }>>>({});
    const [loadingTfs, setLoadingTfs] = useState<Record<string, boolean>>({});
    const [syncConfig, setSyncConfig] = useState(SYNC_OPTIONS[0]);
    const [confirmDelete, setConfirmDelete] = useState<string | null>(null);
    const [isPurging, setIsPurging] = useState(false);
    const [confirmClearAll, setConfirmClearAll] = useState(false);

    const globalStats = useLiveQuery(async () => {
        return await db.getGlobalStats();
    }, []);

    const archivedSymbols = React.useMemo(() => {
        if (!globalStats) return [];
        return globalStats.symbols.filter(s => !watchlist.includes(s));
    }, [globalStats, watchlist]);

    const librarySymbols = React.useMemo(() => {
        const storedSymbols = globalStats?.symbols || [];
        const uniqueSymbols = Array.from(new Set([...watchlist, ...storedSymbols]));
        // Sort active first, then alphabetical
        return uniqueSymbols.sort((a, b) => {
            const aActive = watchlist.includes(a);
            const bActive = watchlist.includes(b);
            if (aActive && !bActive) return -1;
            if (!aActive && bActive) return 1;
            return a.localeCompare(b);
        });
    }, [globalStats, watchlist]);

    const filteredSearchResults = React.useMemo(() => {
        return state.availableAssets.filter(asset =>
            asset.symbol.toLowerCase().includes(searchQuery.toLowerCase()) &&
            !librarySymbols.includes(asset.id)
        );
    }, [state.availableAssets, searchQuery, librarySymbols]);

    const handleClearAllCache = async () => {
        if (confirmClearAll) {
            await clearData();
            setConfirmClearAll(false);
        } else {
            setConfirmClearAll(true);
            setTimeout(() => setConfirmClearAll(false), 3000);
        }
    };

    const handlePurgeArchived = async () => {
        setIsPurging(true);
        try {
            await purgeOrphanedData(watchlist);
        } finally {
            setIsPurging(false);
        }
    };

    const formatSize = (bytes: number): string => {
        if (bytes < 1024) return `${bytes} B`;
        if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
        return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
    };

    const fetchStats = useCallback(async (symbolId: string) => {
        const stats = await db.getSymbolStats(symbolId);
        setAllSymbolStats(prev => ({
            ...prev,
            [symbolId]: stats
        }));
    }, []);

    useEffect(() => {
        const unsubscribeSync = getSyncManager().onSyncComplete((symbol, _timeframe) => {
            if (expandedSymbol && symbol === expandedSymbol) {
                fetchStats(symbol);
            }
        });

        const unsubscribeMutation = getSyncManager().onDataMutation((symbol) => {
            if (expandedSymbol && (!symbol || symbol === expandedSymbol)) {
                fetchStats(expandedSymbol);
            }
        });

        return () => {
            unsubscribeSync();
            unsubscribeMutation();
        };
    }, [expandedSymbol, fetchStats]);

    // Initial load for symbols
    useEffect(() => {
        librarySymbols.forEach(id => {
            if (!allSymbolStats[id]) fetchStats(id);
        });
    }, [librarySymbols, fetchStats, allSymbolStats]);

    const toggleExpand = async (symbolId: string) => {
        if (expandedSymbol === symbolId) {
            setExpandedSymbol(null);
            return;
        }
        setExpandedSymbol(symbolId);
        await fetchStats(symbolId);
    };

    const handleManualSync = async (symbolId: string, tf: Timeframe) => {
        setLoadingTfs(prev => ({ ...prev, [`${symbolId}-${tf}`]: true }));
        try {
            await downloadData(symbolId, tf, syncConfig.value);
            await fetchStats(symbolId);
        } catch (error) {
            console.error(error);
        } finally {
            setLoadingTfs(prev => ({ ...prev, [`${symbolId}-${tf}`]: false }));
        }
    };

    const handleClearCache = async (symbolId: string) => {
        if (confirmDelete === symbolId) {
            await clearData(symbolId);
            await fetchStats(symbolId);
            setConfirmDelete(null);
        } else {
            setConfirmDelete(symbolId);
            setTimeout(() => setConfirmDelete(null), 3000);
        }
    };

    const handleToggleActive = (e: React.MouseEvent, symbolId: string) => {
        e.stopPropagation();
        if (watchlist.includes(symbolId)) {
            removeFromWatchlist(symbolId);
        } else {
            addToWatchlist(symbolId);
        }
    };

    const formatDate = (timestamp: number) => {
        return new Date(timestamp * 1000).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: '2-digit' });
    };

    return (
        <div className="flex flex-col gap-6 text-[11px] font-normal text-white/80 py-4">
            <SidebarSection title={`Watchlist (${watchlist.length})`} hideBorder>
                <div className="mx-5 border border-white/10 rounded-sm overflow-hidden flex flex-col">
                    {librarySymbols.map(symbolId => {
                        const asset = state.availableAssets.find(a => a.id === symbolId) || { symbol: symbolId, name: 'Unknown' };
                        const isActive = watchlist.includes(symbolId);
                        return (
                            <SymbolItem
                                key={symbolId}
                                symbolId={symbolId}
                                asset={asset}
                                isActive={isActive}
                                onToggleActive={(e) => handleToggleActive(e, symbolId)}
                                isExpanded={expandedSymbol === symbolId}
                                onToggle={() => toggleExpand(symbolId)}
                                stats={allSymbolStats[symbolId] || {}}
                                syncConfig={syncConfig}
                                setSyncConfig={setSyncConfig}
                                onSync={(tf) => handleManualSync(symbolId, tf)}
                                loadingTfs={loadingTfs}
                                syncProgress={isActive ? syncProgress : 0}
                                isConfirmingDelete={confirmDelete === symbolId}
                                onClearCache={() => handleClearCache(symbolId)}
                            />
                        );
                    })}

                    {!isAddingWatchlist ? (
                        <div className="p-3 border-t border-white/[0.05] flex justify-center">
                            <button
                                onClick={() => setIsAddingWatchlist(true)}
                                className="px-4 h-7 rounded-sm bg-white/5 border border-white/10 text-white/60 hover:bg-white/10 hover:text-white transition-all flex items-center gap-2 text-[11px]"
                            >
                                Add Symbol
                            </button>
                        </div>
                    ) : (
                        <div className="p-2 border-t border-white/5 animate-in fade-in slide-in-from-top-1">
                            <div className="relative">
                                <input
                                    autoFocus
                                    type="text"
                                    placeholder="Search symbols..."
                                    className="w-full bg-black/40 border border-white/10 rounded-sm px-3 py-1.5 text-white focus:outline-none focus:border-[#C1B4FF]/40 mb-2 pr-8 text-[11px]"
                                    value={searchQuery}
                                    onChange={(e) => setSearchQuery(e.target.value)}
                                    onKeyDown={(e) => e.key === 'Escape' && setIsAddingWatchlist(false)}
                                />
                                <button
                                    onClick={() => setIsAddingWatchlist(false)}
                                    className="absolute right-2 top-1.5 p-0.5 text-white/20 hover:text-white transition-colors"
                                    title="Cancel (Esc)"
                                >
                                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" /></svg>
                                </button>
                            </div>
                            <div className="max-h-48 overflow-y-auto custom-scrollbar border border-white/5 rounded-sm bg-black/20">
                                {filteredSearchResults.slice(0, 20).map(asset => (
                                    <button
                                        key={asset.id}
                                        onClick={() => { addToWatchlist(asset.id); setIsAddingWatchlist(false); setSearchQuery(''); }}
                                        className="w-full text-left px-3 py-2 text-white/60 hover:text-[#C1B4FF] hover:bg-white/5 flex items-center justify-between border-b border-white/[0.02] last:border-0 text-[11px]"
                                    >
                                        <span>{asset.symbol}</span>
                                        <span className="text-white/20">{asset.name}</span>
                                    </button>
                                ))}
                                {filteredSearchResults.length === 0 && (
                                    <div className="px-3 py-4 text-white/20 text-center text-[10px]">No symbols found</div>
                                )}
                            </div>
                        </div>
                    )}
                </div>
            </SidebarSection>

            <SidebarSection title="Sync Status" hideBorder>
                <SyncStatusIndicator variant="expanded" />
            </SidebarSection>

            <SidebarSection title="Storage Health" hideBorder>
                <div className="mx-5">
                    <div className="grid grid-cols-2 border border-white/10 overflow-hidden rounded-sm">
                        <div className="p-3 flex flex-col gap-0.5 border-r border-b border-white/5">
                            <span className="text-white/30 text-[10px] font-medium">Candles</span>
                            <span className="text-white/80 tabular-nums">
                                {globalStats ? `${(globalStats.totalCandles / 1000).toFixed(1)}k` : '...'}
                            </span>
                        </div>
                        <div className="p-3 flex flex-col gap-0.5 border-b border-white/5">
                            <span className="text-white/30 text-[10px] font-medium">Disk Est.</span>
                            <span className="text-white/80 tabular-nums">
                                {globalStats ? formatSize(globalStats.estimatedSizeBytes) : '...'}
                            </span>
                        </div>
                        <div className="p-3 flex flex-col gap-0.5 border-r border-white/5">
                            <span className="text-white/30 text-[10px] font-medium">Total Symbols</span>
                            <span className="text-white/80 tabular-nums">
                                {globalStats?.uniqueSymbols || 0}
                            </span>
                        </div>
                        <div className="p-3 flex flex-col gap-0.5">
                            <span className="text-white/30 text-[10px] font-medium">Active</span>
                            <span className={`text-white/80 tabular-nums`}>
                                {watchlist.length}
                            </span>
                        </div>
                    </div>

                    <div className="flex flex-col gap-2 mt-4">
                        <button
                            type="button"
                            onClick={handlePurgeArchived}
                            disabled={isPurging || archivedSymbols.length === 0}
                            className="w-full py-2 rounded-sm bg-white/5 border border-white/5 hover:bg-white/10 hover:text-white transition-colors disabled:opacity-30 text-[11px]"
                        >
                            {isPurging ? 'Purging...' : 'Purge inactive data'}
                        </button>

                        <button
                            type="button"
                            onClick={handleClearAllCache}
                            className={`w-full py-2 rounded-sm transition-colors border text-[11px] ${confirmClearAll
                                ? 'bg-red-500/30 text-red-100 border-red-500/20'
                                : 'bg-white/5 border-white/5 hover:bg-red-500/20 hover:text-red-300'
                                }`}
                        >
                            {confirmClearAll ? 'Click again to confirm' : 'Purge all database'}
                        </button>
                    </div>
                </div>
            </SidebarSection>
        </div>
    );
};

export default DataReadinessHub;
