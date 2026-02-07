import React, { useRef, useState, useLayoutEffect } from 'react';
import ReactDOM from 'react-dom';
import { RgbaColorPicker } from 'react-colorful';
import { useClickOutside } from '../hooks/useClickOutside';
import { RgbaColor, rgbaToString, parseColor } from '../../utils/colors';
import { IndicatorStyle, LineStyle } from '../../types/Indicator';
import './ColorPicker.css';

interface StylePickerProps {
    style: IndicatorStyle;
    onChange: (newStyle: IndicatorStyle) => void;
    mode?: 'full' | 'color'; // 'full' includes Width/Style, 'color' is just color
}

const PRESET_COLORS = [
    '#2962FF', '#00B8D4', '#00C853', '#FFD600', '#FF6D00', // Vivid
    '#D50000', '#AA00FF', '#6200EA', '#304FFE', '#2962FF', // Deep
    '#FAFAFA', '#B0BEC5', '#78909C', '#546E7A', '#37474F', // Grays
    '#212121', '#000000', '#FF5252', '#69F0AE', '#40C4FF' // Accents
];

export const StylePicker: React.FC<StylePickerProps> = ({ style, onChange, mode = 'full' }) => {
    const [isOpen, setIsOpen] = useState(false);
    // ...
    const popover = useRef<HTMLDivElement>(null);
    const triggerRef = useRef<HTMLDivElement>(null);
    const [position, setPosition] = useState({ top: 0, left: 0 });

    const rgba = React.useMemo(() => parseColor(style.color), [style.color]);

    useClickOutside(popover, () => setIsOpen(false));

    useLayoutEffect(() => {
        if (isOpen && triggerRef.current) {
            const rect = triggerRef.current.getBoundingClientRect();
            let top = rect.bottom + 5;
            let left = rect.left;

            if (left + 260 > window.innerWidth) left = window.innerWidth - 270;
            if (top + 350 > window.innerHeight) top = rect.top - 360;

            setPosition({ top, left });
        }
    }, [isOpen]);

    const handleColorChange = (newRgba: RgbaColor) => {
        onChange({ ...style, color: rgbaToString(newRgba) });
    };

    const handlePresetClick = (c: string) => {
        onChange({ ...style, color: c });
    };

    const getBorderStyle = (s: LineStyle) => {
        switch (s) {
            case LineStyle.Dotted: return 'dotted';
            case LineStyle.Dashed: return 'dashed';
            case LineStyle.LargeDashed: return 'dashed';
            default: return 'solid';
        }
    };

    return (
        <>
            {/* Trigger */}
            <div
                ref={triggerRef}
                className="h-8 w-full rounded border border-white/10 bg-white/5 cursor-pointer flex items-center px-3 hover:bg-white/10 transition-colors"
                onClick={() => setIsOpen(true)}
            >
                <div className="flex-1 flex items-center gap-3">
                    <div className="w-4 h-4 rounded-sm shadow-sm" style={{ backgroundColor: style.color }} />
                    <div className="flex-1 h-0" style={{
                        borderTopWidth: Math.max(1, style.lineWidth),
                        borderTopStyle: getBorderStyle(style.lineStyle),
                        borderColor: style.color,
                        opacity: 0.8
                    }} />
                </div>
                <svg className="w-3 h-3 text-white/40 ml-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                </svg>
            </div>

            {/* Popup */}
            {isOpen && ReactDOM.createPortal(
                <div
                    ref={popover}
                    className="fixed z-[9999] flex flex-col p-3 bg-[#161922] border border-white/10 rounded-[4px] shadow-2xl w-[240px]"
                    style={{ top: position.top, left: position.left }}
                >
                    {/* Color Picker */}
                    <div className="custom-react-colorful mb-3">
                        <RgbaColorPicker color={rgba} onChange={handleColorChange} />
                    </div>

                    {/* Presets */}
                    <div className="grid grid-cols-7 gap-1 mb-3">
                        {PRESET_COLORS.map((c, i) => (
                            <div
                                key={`${c}-${i}`}
                                className="w-full pt-[100%] relative rounded-[1px] cursor-pointer hover:scale-110 transition-transform ring-1 ring-white/5 hover:ring-white/40"
                                style={{ backgroundColor: c }}
                                onClick={() => handlePresetClick(c)}
                                title={c}
                            />
                        ))}
                    </div>

                    {/* Controls Row */}
                    <div className="flex flex-col gap-2">
                        {/* Width */}
                        <div className="flex items-center gap-2">
                            <span className="text-[10px] text-white/40 w-8 font-medium">PX</span>
                            <div className="flex-1 flex bg-black/30 rounded-[2px] p-0.5 border border-white/5">
                                {[1, 2, 3, 4].map(w => (
                                    <button
                                        key={w}
                                        onClick={() => onChange({ ...style, lineWidth: w })}
                                        className={`flex-1 h-5 flex items-center justify-center rounded-[1px] transition-colors ${style.lineWidth === w
                                            ? 'bg-white/20 shadow-sm'
                                            : 'hover:bg-white/5'
                                            }`}
                                        title={`${w}px`}
                                    >
                                        <div className="bg-white/90 rounded-full" style={{ width: w * 2, height: w * 2 }} />
                                    </button>
                                ))}
                            </div>
                        </div>

                        {/* Style */}
                        <div className="flex items-center gap-2">
                            <span className="text-[10px] text-white/40 w-8 font-medium">TYPE</span>
                            <div className="flex-1 flex bg-black/30 rounded-[2px] p-0.5 border border-white/5">
                                {[LineStyle.Solid, LineStyle.Dashed, LineStyle.Dotted].map(s => (
                                    <button
                                        key={s}
                                        onClick={() => onChange({ ...style, lineStyle: s })}
                                        className={`flex-1 h-5 flex items-center justify-center rounded-[1px] transition-colors ${style.lineStyle === s
                                            ? 'bg-white/20 text-white shadow-sm'
                                            : 'text-white/30 hover:bg-white/5 hover:text-white/60'
                                            }`}
                                    >
                                        <div className="w-4 h-0 border-t" style={{
                                            borderStyle: getBorderStyle(s),
                                            borderWidth: 1.5,
                                            borderColor: 'currentColor'
                                        }} />
                                    </button>
                                ))}
                            </div>
                        </div>
                    </div>
                </div>,
                document.body
            )}
        </>
    );
};
