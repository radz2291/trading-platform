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

    // Expanded variant - full status bar
    return (
        <div className="flex items-center gap-3 px-3 py-2 bg-white/5 rounded-sm border border-white/5">
            {/* Status Icon */}
            <div className="relative">
                {status === 'syncing' ? (
                    <svg
                        className="w-4 h-4 animate-spin"
                        style={{ color: theme.ui.accent }}
                        fill="none"
                        viewBox="0 0 24 24"
                    >
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                    </svg>
                ) : status === 'error' ? (
                    <svg className="w-4 h-4" style={{ color: theme.ui.status.error }} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                    </svg>
                ) : (
                    <svg className="w-4 h-4" style={{ color: theme.ui.status.success }} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7" />
                    </svg>
                )}
            </div>

            {/* Status Text */}
            <div className="flex flex-1 items-center justify-between">
                <span className="text-[11px] font-normal text-white uppercase tracking-tight">
                    {status === 'syncing'
                        ? `${activeTask?.symbol || 'Syncing'}`
                        : status === 'error'
                            ? 'Sync Error'
                            : 'Data Ready'
                    }
                </span>
                <span className="text-[11px] font-normal text-white/40">
                    {status === 'syncing'
                        ? `${queueLength} pending`
                        : lastSync
                            ? `Last: ${formatTime(lastSync)}`
                            : '-'
                    }
                </span>
            </div>

            {/* Error Details */}
            {status === 'error' && error && (
                <div className="ml-2 text-[11px] font-normal text-red-400 max-w-[150px] truncate" title={error}>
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
