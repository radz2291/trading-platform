import React, { useState, useEffect } from 'react';
import { IndicatorRegistry } from '../../services/indicators/IndicatorRegistry';
import { IndicatorMetadata } from '../../types/Indicator';
import { SidebarSection } from '../ui/DataDisplay';
import { useUI } from '../../context/UIContext';
import { IndicatorRow } from './IndicatorRow';

export const IndicatorSidebar: React.FC = () => {
    const [availableIndicators, setAvailableIndicators] = useState<IndicatorMetadata[]>([]);
    const [isAdding, setIsAdding] = useState(false);

    // State for expanding rows (accordion)
    const [expandedInstanceId, setExpandedInstanceId] = useState<string | null>(null);

    useEffect(() => {
        setAvailableIndicators(IndicatorRegistry.getAvailableIndicators());
    }, []);

    const { toggleIndicator, state, updateIndicatorSettings } = useUI();
    const activeIndicators = state.activeIndicators;

    const handleAdd = (pluginId: string) => {
        toggleIndicator(pluginId);
        setIsAdding(false);
    };

    const handleRemove = (pluginId: string) => {
        // Toggle off
        toggleIndicator(pluginId);
    };

    return (
        <div className="flex flex-col gap-6 text-[11px] font-normal text-white/80 py-4">

            {/* Active Indicators List (The "Watchlist") */}
            <SidebarSection title={`Active Indicators (${activeIndicators.length})`} hideBorder>
                <div className="mx-5 border border-white/10 rounded-sm overflow-hidden flex flex-col">
                    {activeIndicators.map(ind => {
                        const metadata = availableIndicators.find(m => m.id === ind.pluginId);
                        if (!metadata) return null;

                        const plugin = IndicatorRegistry.getPlugin(ind.pluginId);

                        return (
                            <IndicatorRow
                                key={ind.instanceId}
                                instanceId={ind.instanceId}
                                metadata={metadata}
                                settings={ind.settings}
                                inputSchema={plugin?.inputSchema || []}
                                visible={ind.visible}
                                isExpanded={expandedInstanceId === ind.instanceId}
                                onToggleExpand={() => setExpandedInstanceId(expandedInstanceId === ind.instanceId ? null : ind.instanceId)}
                                onToggleVisibility={(e) => {
                                    // For now, simple remove/add. Or implement visibility toggle in context
                                    // V0.4 minimalist: visibility toggle just removes it for simplicity if no specific separate visibility state in context logic (we added boolean but toggleIndicator removes it). 
                                    // Let's assume visible=true always for now or fix context later. 
                                    // Actually context toggleIndicator removes it. So let's use onRemove for the 'X' button and maybe this toggle just does nothing or updates state.
                                }}
                                onUpdateSettings={(newSettings) => updateIndicatorSettings(ind.instanceId, newSettings)}
                                onRemove={(e) => { e.stopPropagation(); handleRemove(ind.pluginId); }}
                            />
                        );
                    })}

                    {/* Add Button */}
                    {!isAdding ? (
                        <div className="p-3 border-t border-white/[0.05] flex justify-center">
                            <button
                                onClick={() => setIsAdding(true)}
                                className="px-4 h-7 rounded-sm bg-white/5 border border-white/10 text-white/60 hover:bg-white/10 hover:text-white transition-all flex items-center gap-2 text-[11px]"
                            >
                                Add Indicator
                            </button>
                        </div>
                    ) : (
                        <div className="p-2 border-t border-white/5 animate-in fade-in slide-in-from-top-1 bg-black/40">
                            <div className="relative mb-2">
                                <input
                                    autoFocus
                                    type="text"
                                    placeholder="Search..."
                                    className="w-full bg-black/40 border border-white/10 rounded-sm px-3 py-1.5 text-white focus:outline-none focus:border-[#C1B4FF]/40 text-[11px]"
                                    onKeyDown={(e) => e.key === 'Escape' && setIsAdding(false)}
                                />
                                <button
                                    onClick={() => setIsAdding(false)}
                                    className="absolute right-2 top-1.5 p-0.5 text-white/20 hover:text-white transition-colors"
                                >
                                    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" /></svg>
                                </button>
                            </div>
                            <div className="max-h-48 overflow-y-auto custom-scrollbar border border-white/5 rounded-sm bg-black/20">
                                {availableIndicators.filter(i => !activeIndicators.find(a => a.pluginId === i.id)).map(ind => (
                                    <button
                                        key={ind.id}
                                        onClick={() => handleAdd(ind.id)}
                                        className="w-full text-left px-3 py-2 text-white/60 hover:text-[#C1B4FF] hover:bg-white/5 flex items-center justify-between border-b border-white/[0.02] last:border-0 text-[11px]"
                                    >
                                        <span>{ind.name}</span>
                                    </button>
                                ))}
                                {availableIndicators.length === 0 && <div className="p-2 text-center text-white/20">No indicators</div>}
                            </div>
                        </div>
                    )}
                </div>
            </SidebarSection>
        </div>
    );
};
