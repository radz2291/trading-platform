
import React from 'react';
import { useOverlay } from '../context/OverlayContext';

export interface ChartOverlayMessage {
    type: 'info' | 'warning' | 'error';
    text: string;
}

interface ChartOverlayProps {
    messages: ChartOverlayMessage[];
}

const typeStyles: Record<ChartOverlayMessage['type'], string> = {
    info: 'bg-blue-500/20 text-blue-300 border-blue-500/30',
    warning: 'bg-yellow-500/20 text-yellow-300 border-yellow-500/30',
    error: 'bg-red-500/20 text-red-300 border-red-500/30',
};

const typeIcons: Record<ChartOverlayMessage['type'], string> = {
    info: 'ℹ',
    warning: '⚠',
    error: '✕',
};

/**
 * ChartOverlay: Universal component for displaying status messages on the chart.
 * Use cases: LTF data absence, no data, end of data, loading, market closed, etc.
 */

/**
 * ChartOverlay: Universal component for displaying status messages on the chart.
 * Uses the OverlaySystem to project messages to the bottom-left corner.
 */
export const ChartOverlay: React.FC<ChartOverlayProps> = ({ messages }) => {
    const { addOverlay, removeOverlay } = useOverlay();

    React.useEffect(() => {
        if (messages.length === 0) {
            removeOverlay('chart-status-messages');
            return;
        }

        const content = (
            <div className="flex flex-col gap-1 items-start animate-in fade-in slide-in-from-top-2 duration-300">
                {messages.map((msg, idx) => (
                    <div
                        key={idx}
                        className={`flex items-center gap-2 text-[11px] font-medium select-none ${msg.type === 'error' ? 'text-red-400' :
                                msg.type === 'warning' ? 'text-yellow-400' : 'text-blue-300'
                            }`}
                    >
                        {/* Minimal Dot or Icon? User said "simple text". Let's keep a tiny indicator but remove the box. */}
                        <span className="opacity-80 text-[9px]">{typeIcons[msg.type]}</span>
                        <span className="drop-shadow-md shadow-black">{msg.text}</span>
                    </div>
                ))}
            </div>
        );

        addOverlay({
            id: 'chart-status-messages',
            position: 'top-left',
            content
        });

        // Cleanup on unmount (or if messages become empty)
        return () => removeOverlay('chart-status-messages');
    }, [messages, addOverlay, removeOverlay]);

    return null;
};
