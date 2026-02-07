
import React from 'react';
import { useScanner } from '../../context/ScannerContext';
import { SidebarSection } from '../ui/DataDisplay';

// Helper for compact rows
const ScannerRow: React.FC<{ result: any }> = ({ result: r }) => (
    <div className="flex items-center justify-between p-2 border-b border-white/[0.02] last:border-0 hover:bg-white/5 transition-colors group">
        <div className="flex flex-col gap-0.5">
            <div className="flex items-center gap-2">
                <span className="text-white/90 font-bold">{r.symbol}</span>
                <span className="px-1 py-0.5 rounded-[2px] bg-white/10 text-[9px] font-bold text-white/60 uppercase">
                    {r.timeframe}
                </span>
            </div>
            <span className="text-[10px] text-white/30 font-mono">{new Date(r.timestamp).toLocaleTimeString()}</span>
        </div>

        <div className="flex flex-col items-end gap-0.5">
            <div className="flex items-center gap-2">
                <span className={`text-[10px] font-bold ${r.signal === 'BULLISH' ? 'text-green-400' :
                    r.signal === 'BEARISH' ? 'text-red-400' :
                        'text-gray-400'
                    }`}>
                    {r.signal}
                </span>
                <span className="font-mono text-[#4BC0C0] tabular-nums">{r.value.toFixed(2)}</span>
            </div>
            <div className="w-16 h-1 bg-white/5 rounded-full overflow-hidden">
                <div
                    className={`h-full ${r.value > 70 ? 'bg-red-500' : r.value < 30 ? 'bg-green-500' : 'bg-blue-500'}`}
                    style={{ width: `${Math.min(r.value, 100)}%` }}
                />
            </div>
        </div>
    </div>
);

export const ScannerSidebar: React.FC = () => {
    const { results, clearResults, startScanner, stopScanner } = useScanner();

    return (
        <div className="flex flex-col gap-4 text-[11px] font-normal text-white/80 py-4">

            {/* Control Panel */}
            <SidebarSection title="Scanner Controls" hideBorder>
                <div className="mx-5 flex gap-2">
                    <button
                        onClick={startScanner}
                        className="flex-1 py-1.5 rounded-sm bg-white/5 border border-white/10 hover:bg-green-500/10 hover:border-green-500/30 hover:text-green-400 transition-all flex items-center justify-center gap-2"
                    >
                        <div className="w-2 h-2 rounded-full bg-green-500 animate-pulse" />
                        Start
                    </button>
                    <button
                        onClick={stopScanner}
                        className="flex-1 py-1.5 rounded-sm bg-white/5 border border-white/10 hover:bg-yellow-500/10 hover:border-yellow-500/30 hover:text-yellow-400 transition-all"
                    >
                        Pause
                    </button>
                    <button
                        onClick={clearResults}
                        className="px-3 py-1.5 rounded-sm bg-white/5 border border-white/10 hover:bg-red-500/10 hover:border-red-500/30 hover:text-red-400 transition-all"
                    >
                        <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
                    </button>
                </div>
            </SidebarSection>

            {/* Results List */}
            <SidebarSection title={`Live Results (${results.length})`} hideBorder>
                <div className="mx-5 border border-white/10 rounded-sm bg-black/20 overflow-hidden flex flex-col max-h-[400px] overflow-y-auto custom-scrollbar">
                    {results.length === 0 ? (
                        <div className="p-8 text-center text-white/20 italic text-[10px]">
                            Scanner Idle
                        </div>
                    ) : (
                        results.map((r, i) => <ScannerRow key={`${r.symbol}-${r.timeframe}`} result={r} />)
                    )}
                </div>
            </SidebarSection>

            {/* Config Section */}
            <SidebarSection title="Configuration" hideBorder>
                <div className="mx-5 border border-white/10 rounded-sm p-3 bg-white/[0.02]">
                    <div className="flex justify-between items-center mb-2">
                        <span className="text-white/40">Strategy</span>
                        <span className="text-white/80">RSI Divergence</span>
                    </div>
                    <div className="flex justify-between items-center">
                        <span className="text-white/40">Interval</span>
                        <span className="text-white/80">On-Tick (Live)</span>
                    </div>
                    <div className="flex justify-between items-center mt-2 pt-2 border-t border-white/5">
                        <span className="text-white/40">Source</span>
                        <span className="text-green-400 font-bold">TradingEngineCore</span>
                    </div>
                </div>
            </SidebarSection>
        </div>
    );
};
