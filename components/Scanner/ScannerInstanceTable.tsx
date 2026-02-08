import React, { useState } from 'react';
import { useScanner } from '../../context/ScannerContext';
import { ScannerInstanceRow } from './ScannerInstanceRow';
import { ActiveScanner, ScannerResult } from '../../types/Scanner';
import { ScannerRegistry } from '../../services/scanner/ScannerRegistry';
import { Activity, Settings, Trash2, ChevronDown, ChevronRight } from 'lucide-react';
import { ConfigFieldInput } from './ScannerPanelComponents';

interface ScannerInstanceTableProps {
    scanner: ActiveScanner;
}

export const ScannerInstanceTable: React.FC<ScannerInstanceTableProps> = ({ scanner }) => {
    const { snapshots, watchlist, removeScanner, updateScannerSettings } = useScanner();
    const [expandedSymbol, setExpandedSymbol] = useState<string | null>(null);
    const [isSettingsExpanded, setIsSettingsExpanded] = useState(false);

    const meta = ScannerRegistry.getAvailableScanners().find(m => m.id === scanner.pluginId);

    // Sort symbols: those with data first, then alphabetical
    const symbols = Array.from(new Set([...Object.keys(snapshots), ...watchlist])).sort((a, b) => {
        const hasA = snapshots[a]?.[Object.keys(snapshots[a]).find(k => k.startsWith(scanner.instanceId)) || ''];
        const hasB = snapshots[b]?.[Object.keys(snapshots[b]).find(k => k.startsWith(scanner.instanceId)) || ''];
        if (hasA && !hasB) return -1;
        if (!hasA && hasB) return 1;
        return a.localeCompare(b);
    });

    return (
        <div className="flex flex-col border border-white/10 rounded-sm mx-5 mb-3 overflow-hidden">
            {/* Categorical Header (Watchlist Style) */}
            <div
                className="flex items-center justify-between h-9 cursor-pointer hover:bg-white/[0.02] transition-colors border-b border-white/5"
                onClick={() => setIsSettingsExpanded(!isSettingsExpanded)}
            >
                <div className="flex items-center gap-2 pl-3">
                    <span className="text-[11px] font-medium tracking-tight text-white/60">
                        {meta?.name || 'Scanner'}
                    </span>
                    <span className="text-[10px] text-white/20 tabular-nums">
                        {scanner.instanceId.split('-')[0]}
                    </span>
                </div>

                <div className="flex items-center gap-1 pr-1">
                    <button
                        onClick={(e) => { e.stopPropagation(); removeScanner(scanner.instanceId); }}
                        className="p-1.5 text-white/30 hover:text-red-400 transition-colors"
                    >
                        <Trash2 size={13} />
                    </button>
                </div>
            </div>

            {/* Nested Settings Panel (Transparent/Minimal) */}
            {isSettingsExpanded && (
                <div className="py-4 px-3 border-b border-white/5 animate-in fade-in slide-in-from-top-1 duration-200">
                    <div className="flex flex-col gap-4">
                        <div className="text-[9px] text-white/30 uppercase tracking-widest font-medium flex items-center gap-2">
                            <span>Configuration</span>
                        </div>
                        <div className="grid grid-cols-2 gap-x-8 gap-y-4">
                            {meta?.configSchema?.map(field => (
                                <ConfigFieldInput
                                    key={field.id}
                                    field={field}
                                    value={scanner.settings[field.id]}
                                    onChange={(val) => updateScannerSettings(scanner.instanceId, { [field.id]: val })}
                                />
                            ))}
                            {!meta?.configSchema && <div className="text-white/30 italic text-[10px]">No configurable settings.</div>}
                        </div>
                    </div>
                </div>
            )}

            {/* Table Header Row (Industrial Grid Style) */}
            <div className="flex items-center h-8 border-b border-white/10">
                <div className="w-[80px] shrink-0 px-3 border-r border-white/5 h-full flex items-center text-[10px] text-white/30 font-medium">Symbol</div>
                <div className="w-[60px] shrink-0 px-3 border-r border-white/5 h-full flex items-center text-[10px] text-white/30 font-medium">
                    {meta?.displayConfig?.columnLabels?.value || 'Value'}
                </div>
                <div className="flex-1 px-3 border-r border-white/5 h-full flex items-center text-[10px] text-white/30 font-medium">
                    {meta?.displayConfig?.columnLabels?.detail || 'Context / Status'}
                </div>
                <div className="w-[48px] shrink-0 px-3 h-full flex items-center text-[10px] text-white/30 font-medium text-left">TF</div>
            </div>

            {/* Symbol Rows */}
            <div className="flex flex-col">
                {symbols.map(symbol => {
                    const symbolData = snapshots[symbol] || {};
                    const instanceSnapshots: Record<string, ScannerResult> = {};
                    Object.entries(symbolData).forEach(([key, res]) => {
                        if (res.instanceId === scanner.instanceId) {
                            instanceSnapshots[key] = res;
                        }
                    });

                    return (
                        <ScannerInstanceRow
                            key={`${scanner.instanceId}-${symbol}`}
                            symbol={symbol}
                            scanner={scanner}
                            meta={meta}
                            snapshots={instanceSnapshots}
                            isExpanded={expandedSymbol === symbol}
                            onToggle={() => setExpandedSymbol(expandedSymbol === symbol ? null : symbol)}
                        />
                    );
                })}
            </div>
        </div>
    );
};
