import React, { memo } from 'react';
import { ScannerResult, ActiveScanner, ScannerMetadata } from '../../types/Scanner';
import { ChevronRight, ChevronDown, Check, X } from 'lucide-react';

interface ScannerInstanceRowProps {
    symbol: string;
    scanner: ActiveScanner;
    meta?: ScannerMetadata;
    snapshots: Record<string, ScannerResult>; // Keyed by timeframe for this symbol+instance
    isExpanded: boolean;
    onToggle: () => void;
}

export const ScannerInstanceRow: React.FC<ScannerInstanceRowProps> = memo(({
    symbol, scanner, meta, snapshots, isExpanded, onToggle
}) => {
    const getSignalColor = (signal: string) => {
        if (signal === 'BULLISH') return 'text-green-400';
        if (signal === 'BEARISH') return 'text-red-400';
        return 'text-white/50';
    };

    const formatTime = (ts: number) => {
        return new Date(ts).toLocaleTimeString([], { hour12: false, hour: '2-digit', minute: '2-digit', second: '2-digit' });
    };

    // Pick the most relevant/recent result for the main row display
    const latestResult = (Object.values(snapshots) as ScannerResult[]).sort((a, b) => b.timestamp - a.timestamp)[0];

    const renderExpandedContent = () => {
        const sorted = (Object.values(snapshots) as ScannerResult[]).sort((a, b) => b.timestamp - a.timestamp);
        const mode = meta?.displayConfig?.expandedMode || 'history';

        // Mode A: Checklist (New Expression)
        if (mode === 'checklist' && latestResult?.ext?.conditions) {
            return (
                <div className="flex flex-col py-0.5 min-w-max">
                    {/* Sub-table Header (Industrial Style) */}
                    <div className="flex items-center h-7 border-y border-white/5 px-3 bg-white/[0.01]">
                        <div className="text-[9px] text-white/30 font-medium uppercase tracking-wider">Signal Logic Confluence</div>
                    </div>
                    <div className="flex flex-col">
                        {Object.entries(latestResult.ext.conditions).map(([name, met]) => (
                            <div key={name} className="flex items-center h-8 gap-3 px-3 border-b border-white/[0.02] last:border-0 hover:bg-white/[0.01]">
                                <div className="w-3 flex justify-start shrink-0">
                                    {met ? <Check size={11} className="text-green-500/60" /> : <X size={11} className="text-white/20" />}
                                </div>
                                <span className={`text-[10px] ${met ? 'text-white/60' : 'text-white/30'}`}>{name ?? 'Constraint'}</span>
                            </div>
                        ))}
                    </div>
                </div>
            );
        }

        // Mode B: History (Default)
        return (
            <div className="flex flex-col py-0.5 min-w-max">
                {/* Sub-table Header */}
                <div className="grid grid-cols-[60px_1fr_75px_80px] items-center h-7 border-y border-white/10 bg-white/[0.01] pr-3">
                    <div className="px-3 border-r border-white/[0.05] h-full flex items-center text-[10px] text-white/30 font-medium">TF</div>
                    <div className="px-3 border-r border-white/[0.05] h-full flex items-center text-[10px] text-white/30 font-medium">Context</div>
                    <div className="px-3 border-r border-white/[0.05] h-full flex items-center text-[10px] text-white/30 font-medium justify-end">Signal</div>
                    <div className="h-full flex items-center justify-end text-[10px] text-white/30 font-medium">Time</div>
                </div>
                {sorted.map(res => (
                    <div key={`${res.instanceId}-${res.timeframe}`} className="grid grid-cols-[60px_1fr_75px_80px] items-center border-b border-white/[0.02] last:border-0 h-8 hover:bg-white/[0.04] transition-colors pr-3">
                        <span className="px-3 border-r border-white/[0.03] h-full flex items-center text-[11px] text-white/80 font-bold uppercase">{res.timeframe}</span>
                        <span className="px-3 border-r border-white/[0.03] h-full flex items-center text-[11px] text-white/40 truncate">{res.detail || '...'}</span>
                        <span className={`px-3 border-r border-white/[0.03] h-full flex items-center justify-end text-[11px] font-medium ${getSignalColor(res.signal)}`}>{res.signal}</span>
                        <span className="h-full flex items-center justify-end text-[10px] text-white/30 tabular-nums">{formatTime(res.timestamp)}</span>
                    </div>
                ))}
                {sorted.length === 0 && (
                    <div className="py-4 text-center text-white/20 italic text-[10px]">No historical data found.</div>
                )}
            </div>
        );
    };

    const renderMainRow = () => {
        const mode = meta?.displayConfig?.mainRowMode || 'standard_grid';

        switch (mode) {
            case 'signal_only':
                return (
                    <div className="flex-1 flex items-center px-4 justify-between h-full">
                        <span className="text-[11px] font-medium text-white/80">{symbol}</span>
                        <div className={`px-2 py-0.5 rounded-full text-[9px] font-bold ${latestResult?.signal === 'BULLISH' ? 'bg-green-500/10 text-green-400' : latestResult?.signal === 'BEARISH' ? 'bg-red-500/10 text-red-400' : 'bg-white/5 text-white/30'}`}>
                            {latestResult?.signal || 'WAITING'}
                        </div>
                    </div>
                );

            case 'numeric_focus':
                return (
                    <div className="flex-1 flex items-center px-4 gap-4 h-full">
                        <span className="text-[11px] font-medium text-white/80 w-[80px]">{symbol}</span>
                        <div className="flex-1 text-center">
                            <span className={`text-[18px] font-bold tabular-nums ${getSignalColor(latestResult?.signal || 'NEUTRAL')}`}>
                                {latestResult?.value.toFixed(2) || '---'}
                            </span>
                        </div>
                    </div>
                );

            case 'standard_grid':
            default:
                return (
                    <>
                        {/* Column: Symbol (80px) */}
                        <div className="w-[80px] shrink-0 px-3 border-r border-white/[0.03] h-full flex items-center">
                            <span className="text-[11px] font-normal text-white/80">{symbol}</span>
                        </div>

                        {/* Column: Status Value (60px) */}
                        <div className="w-[60px] shrink-0 px-3 border-r border-white/[0.03] h-full flex items-center">
                            {latestResult ? (
                                <span className={`text-[11px] tabular-nums ${getSignalColor(latestResult.signal)}`}>
                                    {latestResult.value.toFixed(1)}
                                </span>
                            ) : (
                                <span className="text-[10px] text-white/10 italic">idle</span>
                            )}
                        </div>

                        {/* Column: Detail/Label (Flexible) */}
                        <div className="flex-1 min-w-0 px-3 border-r border-white/[0.03] h-full flex items-center">
                            <span className="text-[10px] text-white/50 truncate block tracking-tight">
                                {latestResult?.detail || 'Monitoring...'}
                            </span>
                        </div>

                        {/* Column: TF (48px) */}
                        <div className="w-[48px] shrink-0 px-3 h-full flex items-center text-left">
                            <span className="text-[10px] text-white/40 font-medium uppercase">
                                {latestResult?.timeframe || '-'}
                            </span>
                        </div>
                    </>
                );
        }
    };

    return (
        <div className="flex flex-col border-b border-white/[0.04] last:border-0 hover:bg-white/[0.02] transition-colors">
            <div
                className="flex items-center h-9 cursor-pointer group"
                onClick={onToggle}
            >
                {renderMainRow()}
            </div>

            {isExpanded && (
                <div className="animate-in fade-in slide-in-from-top-1 duration-200 overflow-x-auto custom-scrollbar border-t border-white/5">
                    {renderExpandedContent()}
                </div>
            )}
        </div>
    );
});
