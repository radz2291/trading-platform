import React, { useState } from 'react';
import { SidebarSection } from './ui/DataDisplay';
import { SymbolRow } from './ui/SymbolRow';
import SyncStatusIndicator from './SyncStatusIndicator';
import { useDataManagement } from '../hooks/useDataManagement';
import { useLibraryManagement } from '../hooks/useLibraryManagement';
import { useData } from '../context';

interface SyncConfig {
    label: string;
    value: { limit?: number; start?: Date };
}

const SYNC_OPTIONS: SyncConfig[] = [
    { label: 'Last 2k candles', value: { limit: 2000 } },
    { label: 'Last 10k candles', value: { limit: 10000 } },
    { label: 'Last month', value: { start: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000), limit: undefined } },
    { label: 'Last 3 months', value: { start: new Date(Date.now() - 90 * 24 * 60 * 60 * 1000), limit: undefined } },
    { label: 'Full history', value: { start: new Date(0), limit: undefined } }
];

const DataReadinessHub: React.FC = () => {
    const { state } = useData();
    const [isAddingWatchlist, setIsAddingWatchlist] = useState(false);
    const [syncConfig, setSyncConfig] = useState<SyncConfig>(SYNC_OPTIONS[0]);

    // Use decoupled hook for logic
    const {
        searchQuery,
        setSearchQuery,
        expandedSymbol,
        toggleExpand,
        librarySymbols,
        filteredSearchResults,
        allSymbolStats,
        globalStats,
        fetchStats,
        watchlist,
        addToWatchlist,
        removeFromWatchlist,
        discoverAssets
    } = useLibraryManagement();

    const handleAddSymbolClick = () => {
        setIsAddingWatchlist(true);
        discoverAssets(); // Multi-stage discovery: watchlist/DB first (immediate), then API
    };

    // Custom Hook for Data Actions (Legacy hook, might need refactoring later but out of scope for now)
    const {
        loadingTfs,
        isPurging,
        confirmDelete,
        confirmClearAll,
        handleManualSync,
        handleClearCache,
        handlePurgeArchived,
        handleClearAllCache
    } = useDataManagement();

    const formattedArchivedSymbols = globalStats ? globalStats.symbols.filter((s: string) => !watchlist.includes(s)) : [];

    const formatSize = (bytes: number): string => {
        if (bytes < 1024) return `${bytes} B`;
        if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
        return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
    };

    const handleToggleActive = (e: React.MouseEvent, symbolId: string) => {
        e.stopPropagation();
        if (watchlist.includes(symbolId)) {
            removeFromWatchlist(symbolId);
        } else {
            addToWatchlist(symbolId);
        }
    };

    return (
        <div className="flex flex-col gap-6 text-[11px] font-normal text-white/80 py-4">
            <SidebarSection title={`Watchlist (${watchlist.length})`} hideBorder>
                <div className="mx-5 border border-white/10 rounded-sm overflow-hidden flex flex-col">
                    {librarySymbols.map(symbolId => {
                        const asset = state.availableAssets.find(a => a.id === symbolId) || { symbol: symbolId, name: 'Unknown' };
                        const isActive = watchlist.includes(symbolId);
                        return (
                            <SymbolRow
                                key={symbolId}
                                symbolId={symbolId}
                                asset={asset as unknown as { symbol: string; name: string }}
                                isActive={isActive}
                                onToggleActive={(e) => handleToggleActive(e, symbolId)}
                                isExpanded={expandedSymbol === symbolId}
                                onToggle={() => toggleExpand(symbolId)}
                                stats={allSymbolStats[symbolId] || {}}
                                syncConfig={syncConfig}
                                setSyncConfig={setSyncConfig}
                                syncOptions={SYNC_OPTIONS}
                                onSync={(tf) => handleManualSync(symbolId, tf, syncConfig.value, async () => await fetchStats(symbolId))}
                                loadingTfs={loadingTfs}
                                syncProgress={isActive ? 0 : 0} // SyncProgress is now handled internally by SyncManager, UI might need update if we want granular progress. For now 0.
                                isConfirmingDelete={confirmDelete === symbolId}
                                onClearCache={() => handleClearCache(symbolId, async () => await fetchStats(symbolId))}
                            />
                        );
                    })}

                    {!isAddingWatchlist ? (
                        <div className="p-3 border-t border-white/[0.05] flex justify-center">
                            <button
                                onClick={handleAddSymbolClick}
                                className="px-4 h-7 rounded-sm bg-white/5 border border-white/10 text-white/60 hover:bg-white/10 hover:text-white transition-all flex items-center gap-2 text-[11px]"
                            >
                                Add Symbol
                                {state.isAssetsLoading && <div className="w-1.5 h-1.5 rounded-full bg-[#C1B4FF] animate-pulse ml-1" />}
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
                            onClick={() => handlePurgeArchived(watchlist)}
                            disabled={isPurging || formattedArchivedSymbols.length === 0}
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
