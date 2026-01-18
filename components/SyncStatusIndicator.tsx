import React, { useState, useEffect } from 'react';
import { getSyncManager, SyncState } from '../services/SyncManager';
import { theme } from '../config/theme';

/**
 * SyncStatusIndicator - A compact header indicator showing sync status.
 * 
 * Displays:
 * - Idle: Subtle checkmark
 * - Syncing: Animated spinner with active task info
 * - Error: Red warning icon with tooltip
 */

interface SyncStatusIndicatorProps {
    variant?: 'compact' | 'expanded';
}

const SyncStatusIndicator: React.FC<SyncStatusIndicatorProps> = ({ variant = 'compact' }) => {
    const [syncState, setSyncState] = useState<SyncState>(() => getSyncManager().getState());

    useEffect(() => {
        const unsubscribe = getSyncManager().subscribe(setSyncState);
        return unsubscribe;
    }, []);

    const { status, activeTask, queueLength, error, lastSync } = syncState;

    // Compact variant - just an icon
    if (variant === 'compact') {
        return (
            <div className="relative group" title={getTooltip(syncState)}>
                {status === 'syncing' ? (
                    <div className="flex items-center gap-1.5">
                        <svg
                            className="w-4 h-4 animate-spin"
                            style={{ color: theme.ui.accent }}
                            fill="none"
                            viewBox="0 0 24 24"
                        >
                            <circle
                                className="opacity-25"
                                cx="12"
                                cy="12"
                                r="10"
                                stroke="currentColor"
                                strokeWidth="4"
                            />
                            <path
                                className="opacity-75"
                                fill="currentColor"
                                d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                            />
                        </svg>
                        {queueLength > 0 && (
                            <span className="text-[10px] text-white/50">{queueLength}</span>
                        )}
                    </div>
                ) : status === 'error' ? (
                    <svg
                        className="w-4 h-4"
                        style={{ color: theme.ui.status.error }}
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                    >
                        <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth="2"
                            d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"
                        />
                    </svg>
                ) : (
                    <svg
                        className="w-4 h-4"
                        style={{ color: theme.ui.status.success }}
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                    >
                        <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth="2"
                            d="M5 13l4 4L19 7"
                        />
                    </svg>
                )}

                {/* Tooltip on hover */}
                <div className="absolute top-full right-0 mt-2 w-48 p-2 bg-black/90 border border-white/10 rounded text-[10px] text-white/70 opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none z-50">
                    {getTooltip(syncState)}
                </div>
            </div>
        );
    }

    // Detailed variant - system monitor style (matching Storage Health grid)
    return (
        <div className="mx-5">
            <div className="grid grid-cols-2 border border-white/10 overflow-hidden rounded-sm">
                {/* Status Quadrant */}
                <div className="p-3 flex flex-col gap-0.5 border-r border-b border-white/5">
                    <span className="text-white/30 text-[10px] font-medium">Status</span>
                    <div className="flex items-center gap-2">
                        <div className={`w-1.5 h-1.5 rounded-full ${status === 'syncing' ? 'bg-yellow-400 animate-pulse' : status === 'error' ? 'bg-red-500' : 'bg-[#10b981]'}`} />
                        <span className="text-white/80 truncate uppercase tracking-tight text-[11px]">
                            {status === 'syncing' ? 'Active' : status === 'error' ? 'Error' : 'Ready'}
                        </span>
                    </div>
                </div>

                {/* Queue Quadrant */}
                <div className="p-3 flex flex-col gap-0.5 border-b border-white/5">
                    <span className="text-white/30 text-[10px] font-medium">Queue</span>
                    <span className="text-white/80 tabular-nums text-[11px]">
                        {queueLength} tasks
                    </span>
                </div>

                {/* Task Quadrant */}
                <div className="p-3 flex flex-col gap-0.5 border-r border-white/5">
                    <span className="text-white/30 text-[10px] font-medium">Task</span>
                    <span className={`text-[11px] truncate ${status === 'syncing' ? 'text-[#C1B4FF]' : 'text-white/80'}`}>
                        {status === 'syncing' ? `${activeTask?.symbol}` : 'None'}
                    </span>
                </div>

                {/* Last Sync Quadrant */}
                <div className="p-3 flex flex-col gap-0.5">
                    <span className="text-white/30 text-[10px] font-medium">Last Sync</span>
                    <span className="text-white/80 tabular-nums text-[11px]">
                        {lastSync ? formatTime(lastSync) : 'Never'}
                    </span>
                </div>
            </div>

            {/* Error Message Footer */}
            {status === 'error' && error && (
                <div className="mt-2 px-3 py-2 border border-red-500/20 rounded-sm bg-red-500/5 text-[10px] text-red-300 leading-tight">
                    {error}
                </div>
            )}
        </div>
    );
};

// Helper functions
function getTooltip(state: SyncState): string {
    if (state.status === 'syncing') {
        return `Syncing: ${state.activeTask?.symbol || 'Unknown'} (${state.activeTask?.timeframe || ''})
${state.queueLength} tasks remaining`;
    }
    if (state.status === 'error') {
        return `Error: ${state.error || 'Unknown error'}`;
    }
    if (state.lastSync) {
        return `All data synced
Last: ${formatTime(state.lastSync)}`;
    }
    return 'Sync idle';
}

function formatTime(date: Date): string {
    return date.toLocaleTimeString(undefined, {
        hour: '2-digit',
        minute: '2-digit'
    });
}

export default SyncStatusIndicator;
