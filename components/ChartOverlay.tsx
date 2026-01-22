
import React from 'react';
import { useOverlay } from '../context/OverlayContext';

export interface ChartOverlayMessage {
    type: 'info' | 'warning' | 'error' | 'interactive';
    text: string;
    actionLabel?: string;
    onAction?: () => void;
}

interface ChartOverlayProps {
    messages: ChartOverlayMessage[];
}

const typeStyles: Record<ChartOverlayMessage['type'], string> = {
    info: 'bg-blue-500/20 text-blue-300 border-blue-500/30',
    warning: 'bg-yellow-500/20 text-yellow-300 border-yellow-500/30',
    error: 'bg-red-500/20 text-red-300 border-red-500/30',
    interactive: 'bg-[#C1B4FF]/10 text-[#C1B4FF] border-[#C1B4FF]/30',
};

const typeIcons: Record<ChartOverlayMessage['type'], string> = {
    info: 'ℹ',
    warning: '⚠',
    error: '✕',
    interactive: '➜',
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
    const prevMessagesRef = React.useRef<string>('');

    React.useEffect(() => {
        const msgKey = JSON.stringify(messages.map(m => ({ type: m.type, text: m.text })));

        if (messages.length === 0) {
            if (prevMessagesRef.current !== '') {
                removeOverlay('chart-status-messages');
                prevMessagesRef.current = '';
            }
            return;
        }

        if (msgKey === prevMessagesRef.current) return;
        prevMessagesRef.current = msgKey;

        const content = (
            <div className="flex flex-col gap-1 items-start animate-in fade-in slide-in-from-top-2 duration-300">
                {messages.map((msg, idx) => (
                    <div
                        key={idx}
                        className={`flex items-center gap-2 group ${msg.onAction ? 'cursor-pointer' : ''}`}
                        onClick={msg.onAction}
                    >
                        <div
                            className={`flex items-center gap-2 text-[11px] font-medium select-none py-0.5 px-1.5 rounded transition-all ${msg.type === 'error' ? 'text-red-400 group-hover:bg-red-400/5' :
                                msg.type === 'warning' ? 'text-yellow-400 group-hover:bg-yellow-400/5' :
                                    msg.type === 'interactive' ? 'text-[#C1B4FF] bg-[#C1B4FF]/20 border border-[#C1B4FF]/30 hover:bg-[#C1B4FF]/30' :
                                        'text-blue-300 group-hover:bg-blue-300/5'
                                }`}
                        >
                            <span className={`opacity-80 text-[9px] ${msg.type === 'interactive' ? 'animate-pulse' : ''}`}>{typeIcons[msg.type]}</span>
                            <span className="drop-shadow-md shadow-black">{msg.text}</span>
                            {msg.actionLabel && (
                                <span className="ml-1 px-1 border border-current rounded-[2px] text-[9px] uppercase font-bold tracking-tighter">
                                    {msg.actionLabel}
                                </span>
                            )}
                        </div>
                    </div>
                ))}
            </div>
        );

        addOverlay({
            id: 'chart-status-messages',
            position: 'top-left',
            content
        });
    }, [messages, addOverlay, removeOverlay]);

    return null;
};
