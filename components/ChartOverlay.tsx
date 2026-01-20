
import React from 'react';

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
export const ChartOverlay: React.FC<ChartOverlayProps> = ({ messages }) => {
    if (messages.length === 0) return null;

    return (
        <div className="absolute bottom-4 left-4 flex flex-col gap-1.5 z-10 pointer-events-none">
            {messages.map((msg, idx) => (
                <div
                    key={idx}
                    className={`flex items-center gap-1.5 px-2 py-1 rounded border backdrop-blur-sm text-[10px] font-medium ${typeStyles[msg.type]}`}
                >
                    <span>{typeIcons[msg.type]}</span>
                    <span>{msg.text}</span>
                </div>
            ))}
        </div>
    );
};
