import React, { useState, useEffect } from 'react';
import { IndicatorRegistry } from '../../services/indicators/IndicatorRegistry';
import { IndicatorEngine } from '../../services/indicators/IndicatorEngine';
import { IndicatorMetadata } from '../../types/Indicator';
import { SidebarSection } from '../ui/DataDisplay';

export const IndicatorSidebar: React.FC = () => {
    const [availableIndicators, setAvailableIndicators] = useState<IndicatorMetadata[]>([]);

    useEffect(() => {
        setAvailableIndicators(IndicatorRegistry.getAvailableIndicators());
    }, []);

    const handleSelectIndicator = async (id: string) => {
        console.log(`[IndicatorSidebar] Requesting execution for: ${id}`);

        try {
            // Mock Context for V0.2 Verification
            const mockContext: any = {
                symbol: 'BTC-USD',
                timeframe: '1h',
                mainSeries: [], // Empty data for now
                inputs: { period: 14 } // Default input
            };

            const result = await IndicatorEngine.runIndicator(id, mockContext);
            console.log(`[IndicatorSidebar] Result received for ${id}:`, result);
        } catch (e) {
            console.error(`[IndicatorSidebar] Execution failed:`, e);
        }
    };

    return (
        <div className="flex flex-col gap-6 text-[11px] font-normal text-white/80 py-4">
            <SidebarSection title={`Indicator Library (${availableIndicators.length})`} hideBorder>
                <div className="mx-5 border border-white/10 rounded-sm overflow-hidden flex flex-col">
                    {availableIndicators.map(ind => (
                        <button
                            key={ind.id}
                            onClick={() => handleSelectIndicator(ind.id)}
                            className="w-full text-left px-3 py-2.5 text-white/60 hover:text-[#C1B4FF] hover:bg-white/5 flex items-center justify-between border-b border-white/[0.02] last:border-0 text-[11px] group transition-all"
                        >
                            <div className="flex flex-col gap-0.5">
                                <span className="font-medium text-white/90 group-hover:text-white transition-colors">{ind.name}</span>
                                <span className="text-[9px] text-white/30 group-hover:text-white/50">{ind.group}</span>
                            </div>

                            <div className="opacity-0 group-hover:opacity-100 transition-opacity">
                                <svg className="w-3 h-3 text-[#C1B4FF]" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 4v16m8-8H4" />
                                </svg>
                            </div>
                        </button>
                    ))}

                    {availableIndicators.length === 0 && (
                        <div className="px-3 py-8 text-center bg-white/[0.02]">
                            <span className="text-white/20 text-[10px]">No indicators found</span>
                        </div>
                    )}
                </div>
            </SidebarSection>
        </div>
    );
};
