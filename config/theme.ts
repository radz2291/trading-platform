/**
 * Centralized Design Tokens
 * 
 * This file contains all design tokens used throughout the application.
 * Chart components, UI elements, and any styling should reference these tokens.
 */

export const theme = {
    // ===== Chart Styling =====
    chart: {
        background: '#000000',
        textColor: '#8E8E93',
        fontSize: 11,
        fontFamily: 'Inter, sans-serif',
        grid: {
            vertLines: { visible: false },
            horzLines: { color: 'rgba(255, 255, 255, 0.05)', style: 2 },
        },
        crosshair: {
            lineColor: 'rgba(255, 255, 255, 0.2)',
            lineWidth: 1,
        },
        candles: {
            upColor: '#10b981',
            downColor: '#ef4444',
            borderVisible: false,
        },
    },

    // ===== Indicator Colors =====
    indicators: {
        SMA_20: '#4ADE80',
        EMA_50: '#FACC15',
        EMA_200: '#F87171',
        VWAP: '#60A5FA',
    } as const,

    // ===== UI Styling =====
    ui: {
        mica: 'rgba(0, 0, 0, 0.6)',
        micaHover: 'rgba(255, 255, 255, 0.05)',
        border: 'rgba(255, 255, 255, 0.1)',
        borderLight: 'rgba(255, 255, 255, 0.05)',
        accent: '#C1B4FF',
        accentHover: '#D4C9FF',
        text: {
            primary: '#FFFFFF',
            secondary: '#8E8E93',
            muted: 'rgba(255, 255, 255, 0.4)',
        },
        status: {
            success: '#10b981',
            error: '#ef4444',
            warning: '#FACC15',
            info: '#60A5FA',
        },
    },
} as const;

// Type exports for theme values
export type ThemeIndicatorKey = keyof typeof theme.indicators;
export type ThemeStatusKey = keyof typeof theme.ui.status;
