import React, { memo } from 'react';
import { IndicatorMetadata, InputSchema, LineStyle } from '../../types/Indicator';
import { StyleInput } from './StyleInput';
import { StylePicker } from './StylePicker';

interface IndicatorRowProps {
    instanceId: string;
    metadata: IndicatorMetadata;
    settings: Record<string, any>;
    inputSchema: InputSchema[];
    visible: boolean;
    isExpanded: boolean;
    onToggleExpand: () => void;
    onToggleVisibility: (e: React.MouseEvent) => void;
    onUpdateSettings: (newSettings: Record<string, any>) => void;
    onRemove: (e: React.MouseEvent) => void;
}

export const IndicatorRow: React.FC<IndicatorRowProps> = memo(({
    instanceId,
    metadata,
    settings,
    inputSchema,
    visible,
    isExpanded,
    onToggleExpand,
    onToggleVisibility,
    onUpdateSettings,
    onRemove
}) => {

    const handleInputChange = (id: string, value: any) => {
        onUpdateSettings({ [id]: value });
    };

    return (
        <div className="flex flex-col border-b border-white/[0.04] last:border-0">
            {/* Header Row */}
            <div
                className="flex items-center justify-between px-3 py-2 cursor-pointer transition-colors hover:bg-white/[0.02]"
                onClick={onToggleExpand}
            >
                <div className="flex items-center gap-3">
                    <span className="text-[11px] font-normal text-white/80">{metadata.name}</span>
                </div>

                <div className="flex items-center gap-2">
                    {/* Visibility Toggle */}
                    <button
                        onClick={(e) => { e.stopPropagation(); onToggleVisibility(e); }}
                        className={`p-1 rounded transition-colors ${visible ? 'text-white/60 hover:text-white' : 'text-white/20 hover:text-white/40'}`}
                        title={visible ? "Hide" : "Show"}
                    >
                        {visible ? (
                            <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" /></svg>
                        ) : (
                            <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l3.59 3.59m0 0A9.953 9.953 0 0112 5c4.478 0 8.268 2.943 9.543 7a10.025 10.025 0 01-4.132 5.411m0 0L21 21" /></svg>
                        )}
                    </button>

                    {/* Remove Button */}
                    <button
                        onClick={onRemove}
                        className="p-1 text-white/20 hover:text-red-400 transition-colors"
                        title="Remove"
                    >
                        <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" /></svg>
                    </button>
                </div>
            </div>

            {/* Expanded Inputs */}
            {isExpanded && inputSchema.length > 0 && (
                <div className="px-3 pb-3 pt-1 animate-in fade-in slide-in-from-top-1 bg-black/20 inner-shadow">
                    <div className="flex flex-col gap-2">
                        {inputSchema.map(input => {
                            const val = settings[input.id] ?? input.defaultValue;

                            return (
                                <div key={input.id} className="grid grid-cols-[80px_1fr] gap-2 items-center">
                                    <label className="text-[10px] text-white/40 font-medium truncate" title={input.label}>
                                        {input.label}
                                    </label>

                                    {input.type === 'number' && (
                                        <input
                                            type="number"
                                            value={val}
                                            onChange={(e) => handleInputChange(input.id, Number(e.target.value))}
                                            className="bg-white/5 border border-white/10 rounded px-2 py-1 text-[11px] text-white/90 focus:outline-none focus:border-[#C1B4FF]/40"
                                            min={input.min}
                                            max={input.max}
                                        />
                                    )}

                                    {input.type === 'select' && (
                                        <select
                                            value={val}
                                            onChange={(e) => handleInputChange(input.id, e.target.value)}
                                            className="bg-white/5 border border-white/10 rounded px-2 py-1 text-[11px] text-white/90 focus:outline-none focus:border-[#C1B4FF]/40"
                                        >
                                            {(input.options || []).map(opt => (
                                                <option key={typeof opt === 'string' ? opt : opt.value} value={typeof opt === 'string' ? opt : opt.value}>
                                                    {typeof opt === 'string' ? opt : opt.label}
                                                </option>
                                            ))}
                                        </select>
                                    )}

                                    {input.type === 'color' && (
                                        <div className="w-full">
                                            <StylePicker
                                                style={{ color: val, lineWidth: 1, lineStyle: LineStyle.Solid }}
                                                onChange={(newStyle) => handleInputChange(input.id, newStyle.color)}
                                                mode="color"
                                            />
                                        </div>
                                    )}

                                    {input.type === 'style' && (
                                        <StyleInput
                                            value={val}
                                            onChange={(newStyle) => handleInputChange(input.id, newStyle)}
                                        />
                                    )}
                                </div>
                            );
                        })}
                    </div>
                </div>
            )}
        </div>
    );
});
