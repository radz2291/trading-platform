import React from 'react';
import { useScanner } from '../../context/ScannerContext';
import { ScannerRegistry } from '../../services/scanner/ScannerRegistry';
import { Plus, Search, Activity, RotateCcw } from 'lucide-react';
import { ScannerInstanceTable } from './ScannerInstanceTable';

/**
 * Universal Scanner Panel v2.0
 * Decoupled from specific scanner logic. 
 * Renders UI dynamically based on scanner config schemas.
 */
export const ScannerPanel: React.FC = () => {
    const { activeScanners, addScanner, isScanning, forceScan } = useScanner();
    const [isAdding, setIsAdding] = React.useState(false);
    const [searchQuery, setSearchQuery] = React.useState('');

    const availableScanners = ScannerRegistry.getAvailableScanners();
    const filteredScanners = availableScanners.filter(s =>
        s.name.toLowerCase().includes(searchQuery.toLowerCase())
    );

    const handleAdd = (id: string) => {
        addScanner(id);
        setIsAdding(false);
        setSearchQuery('');
    };

    return (
        <div className="flex flex-col text-[11px] font-normal text-white/80 py-4 gap-4">

            {/* Panel Header */}
            <div className="px-5 flex items-center justify-between border-b border-white/5 pb-3">
                <div className="flex items-center gap-2">
                    <Activity size={14} className="text-[#C1B4FF]" />
                    <span className="font-bold tracking-widest text-white/40 uppercase text-[9px]">Scanner Workspace</span>
                </div>
                <button
                    onClick={() => forceScan()}
                    disabled={isScanning}
                    className={`p-1.5 rounded-sm bg-white/5 border border-white/10 hover:bg-white/10 transition-all ${isScanning ? 'opacity-50 cursor-not-allowed' : ''}`}
                    title="Force Refresh Scanners"
                >
                    <RotateCcw size={12} className={`${isScanning ? 'animate-spin' : ''} text-white/60`} />
                </button>
            </div>

            {/* Market Workspace (Categorical Tables) */}
            <div className="pt-2">
                {activeScanners.length === 0 ? (
                    <div className="mx-5 p-12 border border-dashed border-white/5 rounded-sm text-white/10 italic text-[10px] text-center bg-white/[0.01]">
                        No active monitoring active. <br /> Use the button below to start a scan.
                    </div>
                ) : (
                    activeScanners.map(active => (
                        <ScannerInstanceTable
                            key={active.instanceId}
                            scanner={active}
                        />
                    ))
                )}

                {/* Standardized Add Flow (Indicator Style) */}
                <div className="px-5 mt-2 mb-12">
                    <div className="border border-white/10 rounded-sm overflow-hidden">
                        {!isAdding ? (
                            <div className="p-3 flex justify-center">
                                <button
                                    onClick={() => setIsAdding(true)}
                                    className="px-4 h-7 rounded-sm bg-white/5 border border-white/10 text-white/60 hover:bg-white/10 hover:text-white transition-all flex items-center gap-2 text-[11px]"
                                >
                                    <span>Add Scanner Monitor</span>
                                </button>
                            </div>
                        ) : (
                            <div className="p-2 animate-in fade-in slide-in-from-top-1">
                                <div className="relative mb-2">
                                    <Search size={12} className="absolute left-2.5 top-2.5 text-white/20" />
                                    <input
                                        autoFocus
                                        type="text"
                                        placeholder="Search scanners..."
                                        className="w-full bg-black/40 border border-white/10 rounded-sm pl-8 pr-8 py-1.5 text-white focus:outline-none focus:border-[#C1B4FF]/40 text-[11px]"
                                        value={searchQuery}
                                        onChange={(e) => setSearchQuery(e.target.value)}
                                        onKeyDown={(e) => e.key === 'Escape' && setIsAdding(false)}
                                    />
                                    <button
                                        onClick={() => setIsAdding(false)}
                                        className="absolute right-2 top-2 p-0.5 text-white/20 hover:text-white transition-colors"
                                    >
                                        <Plus size={14} className="rotate-45" />
                                    </button>
                                </div>
                                <div className="max-h-48 overflow-y-auto custom-scrollbar border border-white/5 rounded-sm">
                                    {filteredScanners.map(ind => (
                                        <button
                                            key={ind.id}
                                            onClick={() => handleAdd(ind.id)}
                                            className="w-full text-left px-3 py-2 text-white/60 hover:text-[#C1B4FF] hover:bg-white/5 flex items-center justify-between border-b border-white/[0.02] last:border-0 text-[11px]"
                                        >
                                            <div className="flex flex-col">
                                                <span className="font-bold">{ind.name}</span>
                                                <span className="text-[9px] opacity-40">{ind.description}</span>
                                            </div>
                                        </button>
                                    ))}
                                    {filteredScanners.length === 0 && <div className="p-4 text-center text-white/20 italic">No scanners found</div>}
                                </div>
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
};
