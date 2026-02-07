/**
 * SettingsService Unit Tests
 */
import { describe, it, expect, beforeEach, vi } from 'vitest';
import {
    loadChartSettings,
    saveChartSettings,
    loadReplaySettings,
    saveReplaySettings,
    resetAllSettings,
    ChartSettings,
    ReplaySettings
} from '../services/SettingsService';

// Mock localStorage
const mockLocalStorage: Record<string, string> = {};
const localStorageMock = {
    getItem: vi.fn((key: string) => mockLocalStorage[key] || null),
    setItem: vi.fn((key: string, value: string) => { mockLocalStorage[key] = value; }),
    removeItem: vi.fn((key: string) => { delete mockLocalStorage[key]; }),
    clear: vi.fn(() => { Object.keys(mockLocalStorage).forEach(k => delete mockLocalStorage[k]); }),
};

Object.defineProperty(global, 'localStorage', { value: localStorageMock });

describe('SettingsService', () => {
    beforeEach(() => {
        localStorageMock.clear();
        vi.clearAllMocks();
    });

    describe('loadChartSettings', () => {
        it('returns defaults when localStorage is empty', () => {
            const settings = loadChartSettings();
            expect(settings.timeframeStrategy).toBe('maintain-range');
            expect(settings.pricePrecision).toBe(2);
            expect(settings.anchorPoint).toBe('center');
        });

        it('returns persisted values when available', () => {
            const stored: ChartSettings = {
                timeframeStrategy: 'maintain-count',
                pricePrecision: 5,
                anchorPoint: 'left',
                followMode: true
            };
            mockLocalStorage['ara_chart_settings'] = JSON.stringify(stored);

            const settings = loadChartSettings();
            expect(settings.timeframeStrategy).toBe('maintain-count');
            expect(settings.pricePrecision).toBe(5);
            expect(settings.anchorPoint).toBe('left');
        });

        it('merges partial storage with defaults', () => {
            mockLocalStorage['ara_chart_settings'] = JSON.stringify({ pricePrecision: 4 });

            const settings = loadChartSettings();
            expect(settings.timeframeStrategy).toBe('maintain-range'); // default
            expect(settings.pricePrecision).toBe(4); // overridden
            expect(settings.anchorPoint).toBe('center'); // default
        });
    });

    describe('saveChartSettings', () => {
        it('persists settings to localStorage', () => {
            const settings: ChartSettings = {
                timeframeStrategy: 'maintain-count',
                pricePrecision: 3,
                anchorPoint: 'right',
                followMode: true
            };

            saveChartSettings(settings);

            expect(localStorageMock.setItem).toHaveBeenCalledWith(
                'ara_chart_settings',
                JSON.stringify(settings)
            );
        });
    });

    describe('loadReplaySettings', () => {
        it('returns defaults when localStorage is empty', () => {
            const settings = loadReplaySettings();
            expect(settings.skipGaps).toBe(true);
            expect(settings.speed).toBe(1);
        });

        it('returns persisted values when available', () => {
            const stored: ReplaySettings = { skipGaps: false, speed: 100 };
            mockLocalStorage['ara_replay_settings'] = JSON.stringify(stored);

            const settings = loadReplaySettings();
            expect(settings.skipGaps).toBe(false);
            expect(settings.speed).toBe(100);
        });
    });

    describe('resetAllSettings', () => {
        it('clears all settings storage keys', () => {
            mockLocalStorage['ara_chart_settings'] = '{}';
            mockLocalStorage['ara_replay_settings'] = '{}';

            resetAllSettings();

            expect(localStorageMock.removeItem).toHaveBeenCalledWith('ara_chart_settings');
            expect(localStorageMock.removeItem).toHaveBeenCalledWith('ara_replay_settings');
        });
    });
});
