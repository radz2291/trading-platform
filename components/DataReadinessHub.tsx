import React, { useState, useEffect, useCallback } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { useData, useWatchlist, TIMEFRAMES } from '../context';
import { SidebarSection } from './ui/DataDisplay';
import { db, GlobalStorageStats } from '../services/DatabaseService';
import { Timeframe } from '../types';
import SyncStatusIndicator from './SyncStatusIndicator';
import { getSyncManager } from '../services/SyncManager';

const SYNC_OPTIONS = [
    { label: 'Last 2k Candles', value: { limit: 2000 } },
    { label: 'Last 10k Candles', value: { limit: 10000 } },
    { label: 'Last Month', value: { start: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000), limit: undefined } },
    { label: 'Last 3 Months', value: { start: new Date(Date.now() - 90 * 24 * 60 * 60 * 1000), limit: undefined } },
    { label: 'Full History', value: { start: new Date(0), limit: undefined } }
];

const DataReadinessHub: React.FC = () => {
    const { state, downloadData, clearData, purgeOrphanedData } = useData();
    const { watchlist, addToWatchlist, removeFromWatchlist, syncProgress } = useWatchlist();
    const [searchQuery, setSearchQuery] = useState('');
    const [isAdding, setIsAdding] = useState(false);
    const [expandedSymbol, setExpandedSymbol] = useState<string | null>(null);
    const [allSymbolStats, setAllSymbolStats] = useState<Record<string, Record<string, { count: number; start: number; end: number }>>>({});
    const [loadingTfs, setLoadingTfs] = useState<Record<string, boolean>>({});
    const [syncConfig, setSyncConfig] = useState(SYNC_OPTIONS[0]);
    const [confirmDelete, setConfirmDelete] = useState<string | null>(null);
    const [isPurging, setIsPurging] = useState(false);
    const [confirmClearAll, setConfirmClearAll] = useState(false);

    // Live Query for Global Stats - updates UI instantly when DB changes
    const globalStats = useLiveQuery(async () => {
        return await db.getGlobalStats();
    }, []);

    // Derived: Detect orphaned symbols (in DB but not in watchlist)
    const orphanedSymbols = React.useMemo(() => {
        if (!globalStats) return [];
        return globalStats.symbols.filter(s => !watchlist.includes(s));
    }, [globalStats, watchlist]);

    // Manual reload for granular stats (triggered after clear/purge)
    const loadGlobalStats = async () => {
        // Stats are now live, but we keep this for consistency if needed by other logic
        // Though useLiveQuery handles the primary display.
    };

    const filteredAssets = React.useMemo(() => {
        return state.availableAssets.filter(asset =>
            asset.symbol.toLowerCase().includes(searchQuery.toLowerCase()) &&
            !watchlist.includes(asset.id)
        );
    }, [state.availableAssets, searchQuery, watchlist]);

    const handleClearAllCache = async () => {
        if (confirmClearAll) {
            await clearData(); // Using context method (now notifies system)
            setConfirmClearAll(false);
        } else {
            setConfirmClearAll(true);
            setTimeout(() => setConfirmClearAll(false), 3000);
        }
    };

    const handlePurgeOrphaned = async () => {
        setIsPurging(true);
        try {
            await purgeOrphanedData(watchlist); // Using context method (now notifies system)
        } finally {
            setIsPurging(false);
        }
    };

    const formatSize = (bytes: number): string => {
        if (bytes < 1024) return `${bytes} B`;
        if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
        return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
    };

    const syncStatusColor = (symbol: string) => {
        if (syncProgress === 100) return 'text-[#10b981]';
        if (syncProgress > 0) return 'text-yellow-400 animate-pulse';
        return 'text-white/20';
    };

    const fetchStats = useCallback(async (symbolId: string) => {
        const stats = await db.getSymbolStats(symbolId);
        setAllSymbolStats(prev => ({
            ...prev,
            [symbolId]: stats
        }));
    }, []);

    // Reactive Bridge: Refresh expanded symbol stats when background sync completes
    useEffect(() => {
        const unsubscribeSync = getSyncManager().onSyncComplete((symbol, _timeframe) => {
            // If the completed sync is for the currently expanded symbol, refresh its stats
            if (expandedSymbol && symbol === expandedSymbol) {
                console.log(`[DataReadinessHub] Sync complete for expanded symbol ${symbol}, refreshing stats...`);
                fetchStats(symbol);
            }
        });

        const unsubscribeMutation = getSyncManager().onDataMutation((symbol) => {
            // On data mutation (clear/purge), refresh the expanded symbol's stats
            if (expandedSymbol && (!symbol || symbol === expandedSymbol)) {
                console.log(`[DataReadinessHub] Data mutated for ${symbol || 'GLOBAL'}, refreshing stats...`);
                fetchStats(expandedSymbol);
            }
        });

        return () => {
            unsubscribeSync();
            unsubscribeMutation();
        };
    }, [expandedSymbol, fetchStats]);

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
            // Auto-cancel after 3 seconds
            setTimeout(() => setConfirmDelete(null), 3000);
        }
    };

    const formatDate = (timestamp: number) => {
        return new Date(timestamp * 1000).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: '2-digit' });
    };

    return (
        <div className="flex flex-col gap-4">
            {/* Watchlist Section */}
            <SidebarSection title={`Watchlist (${watchlist.length})`}>
                <div className="flex flex-col gap-1.5">
                    {watchlist.map(symbolId => {
                        const asset = state.availableAssets.find(a => a.id === symbolId) || { symbol: symbolId, name: 'Unknown' };
                        const isExpanded = expandedSymbol === symbolId;
                        const symbolStats = allSymbolStats[symbolId] || {};
                        const isconfirming = confirmDelete === symbolId;

                        return (
                            <div key={symbolId} className="flex flex-col bg-white/5 rounded overflow-hidden transition-colors">
                                <div
                                    className="flex items-center justify-between p-2 hover:bg-white/10 cursor-pointer group"
                                    onClick={() => toggleExpand(symbolId)}
                                >
                                    <div className="flex items-center gap-2">
                                        <div className={`w-1.5 h-1.5 rounded-full ${syncStatusColor(symbolId)}`} />
                                        <div>
                                            <div className="text-[11px] font-bold text-white flex items-center gap-2">
                                                {asset.symbol}
                                                <svg className={`w-3 h-3 text-white/20 transition-transform ${isExpanded ? 'rotate-180' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7" /></svg>
                                            </div>
                                            <div className="text-[9px] text-white/40">{asset.name}</div>
                                        </div>
                                    </div>
                                    <div className="flex items-center gap-1 opacity-100 transition-opacity">
                                        <button
                                            onClick={(e) => { e.stopPropagation(); handleClearCache(symbolId); }}
                                            className={`p-1 rounded transition-all ${isconfirming ? 'bg-red-500 text-white' : 'hover:bg-white/10 text-white/40 hover:text-red-400 opacity-0 group-hover:opacity-100'}`}
                                            title="Clear Cache"
                                        >
                                            {isconfirming ? (
                                                <span className="text-[8px] font-bold px-1">CONFIRM</span>
                                            ) : (
                                                <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
                                            )}
                                        </button>
                                        <button
                                            onClick={(e) => { e.stopPropagation(); removeFromWatchlist(symbolId); }}
                                            className="p-1 hover:bg-white/10 rounded text-white/40 hover:text-red-400 opacity-0 group-hover:opacity-100"
                                            title="Remove from Watchlist"
                                        >
                                            <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" /></svg>
                                        </button>
                                    </div>
                                </div>

                                {/* Data Inspector Details */}
                                {isExpanded && (
                                    <div className="bg-black/20 p-2 border-t border-white/5">
                                        <div className="flex items-center justify-between mb-2">
                                            <div className="text-[9px] font-bold text-white/30 uppercase tracking-widest">Data Inspector</div>
                                            <select
                                                className="bg-black border border-white/10 rounded text-[9px] text-white/70 px-1 py-0.5 focus:outline-none"
                                                value={syncConfig.label}
                                                onChange={(e) => setSyncConfig(SYNC_OPTIONS.find(o => o.label === e.target.value) || SYNC_OPTIONS[0])}
                                            >
                                                {SYNC_OPTIONS.map(opt => (
                                                    <option key={opt.label} value={opt.label}>{opt.label}</option>
                                                ))}
                                            </select>
                                        </div>
                                        <div className="grid grid-cols-3 gap-1 mb-1 text-[8px] text-white/30 uppercase">
                                            <div>TF</div>
                                            <div>Count</div>
                                            <div className="text-right">Actions / Range</div>
                                        </div>
                                        {TIMEFRAMES.map(tf => {
                                            const stat = symbolStats[tf];
                                            const isLoading = loadingTfs[`${symbolId}-${tf}`];

                                            return (
                                                <div key={tf} className="grid grid-cols-3 gap-1 text-[9px] text-white/70 py-0.5 border-b border-white/5 last:border-0 items-center h-6">
                                                    <div className="font-mono">{tf}</div>
                                                    <div className="font-mono text-[#C1B4FF]">{stat ? stat.count : '-'}</div>
                                                    <div className="text-right flex items-center justify-end gap-2">
                                                        {isLoading ? (
                                                            <svg className="animate-spin h-3 w-3 text-[#C1B4FF]" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path></svg>
                                                        ) : (
                                                            <>
                                                                {stat && <span className="text-white/50 text-[8px] mr-auto">{formatDate(stat.start)} - {formatDate(stat.end)}</span>}
                                                                <button
                                                                    onClick={(e) => { e.stopPropagation(); handleManualSync(symbolId, tf); }}
                                                                    className="text-white/30 hover:text-[#C1B4FF] flex items-center gap-1 bg-white/5 px-1.5 py-0.5 rounded transition-colors"
                                                                    title={`Sync ${syncConfig.label}`}
                                                                >
                                                                    <span className="text-[8px]">Sync</span>
                                                                    <svg className="w-2.5 h-2.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" /></svg>
                                                                </button>
                                                            </>
                                                        )}
                                                    </div>
                                                </div>
                                            );
                                        })}
                                    </div>
                                )}
                            </div>
                        );
                    })}

                    {/* Add Button */}
                    {!isAdding ? (
                        <button
                            onClick={() => setIsAdding(true)}
                            className="w-full py-2 mt-2 rounded border border-dashed border-white/20 text-[10px] font-medium text-white/40 hover:text-white hover:border-white/40 transition-all flex items-center justify-center gap-1.5"
                        >
                            <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 4v16m8-8H4" /></svg>
                            Add Symbol
                        </button>
                    ) : (
                        <div className="mt-2 animate-in fade-in slide-in-from-top-1">
                            <input
                                autoFocus
                                type="text"
                                placeholder="Search symbols..."
                                className="w-full bg-black/40 border border-white/10 rounded px-2 py-1.5 text-[11px] text-white focus:outline-none focus:border-[#C1B4FF]/40 mb-2"
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                            />
                            <div className="max-h-40 overflow-y-auto custom-scrollbar border border-white/5 rounded bg-black/20">
                                {filteredAssets.slice(0, 20).map(asset => (
                                    <button
                                        key={asset.id}
                                        onClick={() => { addToWatchlist(asset.id); setIsAdding(false); setSearchQuery(''); }}
                                        className="w-full text-left px-2 py-1.5 text-[10px] text-white/70 hover:text-white hover:bg-white/10 flex items-center justify-between"
                                    >
                                        <span>{asset.symbol}</span>
                                        <span className="text-[9px] text-white/30">{asset.name}</span>
                                    </button>
                                ))}
                            </div>
                            <button onClick={() => setIsAdding(false)} className="w-full text-center py-1 mt-1 text-[9px] text-white/30 hover:text-white">Cancel</button>
                        </div>
                    )}
                </div>
            </SidebarSection>

            {/* Sync Status Section */}
            <SidebarSection title="Sync Status">
                <SyncStatusIndicator variant="expanded" />
            </SidebarSection>

            {/* Storage Health Section - Real Stats */}
            <SidebarSection title="Storage Health">
                <div className="grid grid-cols-2 gap-2">
                    <div className="bg-white/5 rounded p-2 flex flex-col items-center">
                        <span className="text-[14px] font-bold text-white">
                            {globalStats ? `${(globalStats.totalCandles / 1000).toFixed(1)}k` : '...'}
                        </span>
                        <span className="text-[9px] text-white/40">Candles</span>
                    </div>
                    <div className="bg-white/5 rounded p-2 flex flex-col items-center">
                        <span className="text-[14px] font-bold text-white">
                            {globalStats ? formatSize(globalStats.estimatedSizeBytes) : '...'}
                        </span>
                        <span className="text-[9px] text-white/40">Disk Est.</span>
                    </div>
                    <div className="bg-white/5 rounded p-2 flex flex-col items-center">
                        <span className="text-[14px] font-bold text-white">
                            {globalStats?.uniqueSymbols || 0}
                        </span>
                        <span className="text-[9px] text-white/40">Symbols</span>
                    </div>
                    <div className="bg-white/5 rounded p-2 flex flex-col items-center">
                        <span className={`text-[14px] font-bold ${orphanedSymbols.length > 0 ? 'text-yellow-400' : 'text-white'}`}>
                            {orphanedSymbols.length}
                        </span>
                        <span className="text-[9px] text-white/40">Orphaned</span>
                    </div>
                </div>

                {/* Orphaned Data Warning */}
                {orphanedSymbols.length > 0 && (
                    <div className="mt-2 p-2 bg-yellow-500/10 border border-yellow-500/20 rounded">
                        <div className="text-[10px] text-yellow-400 font-medium mb-1">Hidden Data</div>
                        <div className="text-[9px] text-white/50 mb-2">
                            {orphanedSymbols.slice(0, 3).join(', ')}
                            {orphanedSymbols.length > 3 && ` +${orphanedSymbols.length - 3} more`}
                        </div>
                        <button
                            type="button"
                            onClick={handlePurgeOrphaned}
                            disabled={isPurging}
                            className="w-full py-1 rounded bg-yellow-500/20 text-[9px] text-yellow-300 hover:bg-yellow-500/30 disabled:opacity-50"
                        >
                            {isPurging ? 'Purging...' : 'Purge Orphaned Data'}
                        </button>
                    </div>
                )}

                <button
                    type="button"
                    onClick={handleClearAllCache}
                    className={`w-full py-1.5 mt-2 rounded text-[10px] transition-colors ${confirmClearAll
                        ? 'bg-red-500/30 text-red-300'
                        : 'bg-white/5 text-white/40 hover:bg-red-500/20 hover:text-red-300'
                        }`}
                >
                    {confirmClearAll ? 'Click Again to Confirm' : 'Clear All Cache'}
                </button>
            </SidebarSection>
        </div>
    );
};

export default DataReadinessHub;

