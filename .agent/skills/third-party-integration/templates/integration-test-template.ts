/**
 * Integration Test Template for Third-Party Libraries
 * 
 * This template shows how to test third-party library integrations
 * using the library's API contract, not implementation details.
 * 
 * KEY PRINCIPLE: Test the CONTRACT, not the IMPLEMENTATION
 */

import { describe, test, expect, beforeEach, afterEach } from '@jest/globals';

/**
 * PATTERN 1: Test via Library's Public API
 * 
 * GOOD: Query the library's state
 * BAD: Check DOM or console logs
 */
describe('Library Integration - Public API Testing', () => {
    let libraryInstance: any;

    beforeEach(() => {
        libraryInstance = createLibraryInstance();
    });

    afterEach(() => {
        libraryInstance.destroy();
    });

    test('should add item via public API', () => {
        // Arrange
        const item = createTestItem();

        // Act
        libraryInstance.addItem(item);

        // Assert - Query library's public API
        const items = libraryInstance.getItems();
        expect(items).toHaveLength(1);
        expect(items[0]).toMatchObject(item);
    });

    test('should transform data to library format', () => {
        // Arrange
        const myData = { x: 10, y: 20 };
        const expectedLibraryFormat = toLibraryFormat(myData);

        // Act
        libraryInstance.setData(expectedLibraryFormat);

        // Assert - Verify via library API
        const retrieved = libraryInstance.getData();
        expect(retrieved).toEqual(expectedLibraryFormat);
    });
});

/**
 * PATTERN 2: Test Data Transformation Helpers
 * 
 * Test helpers in isolation before integration
 */
describe('Data Transformation Helpers', () => {
    test('alignToInterval - charts example', () => {
        // Time must align to candle intervals
        const time = 1234567890; // Random timestamp
        const interval = 60; // 1 minute

        const aligned = alignToInterval(time, interval);

        expect(aligned % interval).toBe(0); // Must be divisible
        expect(aligned).toBeLessThanOrEqual(time); // Floored, not ceiled
    });

    test('toLeafletCoords - maps example', () => {
        const point = { x: -0.1, y: 51.5 }; // {lng, lat}
        const coords = toLeafletCoords(point);

        expect(coords).toEqual([51.5, -0.1]); // [lat, lng]
    });

    test('normalizeToRange - animation example', () => {
        const value = 50;
        const normalized = normalizeToRange(value, 0, 100, 0, 1);

        expect(normalized).toBe(0.5);
        expect(normalized).toBeGreaterThanOrEqual(0);
        expect(normalized).toBeLessThanOrEqual(1);
    });
});

/**
 * PATTERN 3: Test Library Constraints
 * 
 * Document and test the library's requirements
 */
describe('Library Constraints Validation', () => {
    test('library requires specific data format', () => {
        // Document the constraint
        const validData = { time: 1000, value: 100 };
        const invalidData = { timestamp: 1000, val: 100 }; // Wrong keys

        // Should accept valid format
        expect(() => libraryInstance.setData(validData)).not.toThrow();

        // Should reject invalid format
        expect(() => libraryInstance.setData(invalidData)).toThrow();
    });

    test('library requires time alignment', () => {
        const alignedTime = 60; // Divisible by interval
        const misalignedTime = 61; // Not divisible

        // Library should accept aligned time
        expect(() => libraryInstance.addMarker({ time: alignedTime })).not.toThrow();

        // May silently fail or throw for misaligned time
        // Document this behavior in comments
    });
});

/**
 * PATTERN 4: Integration Test with Real Library
 * 
 * Test actual integration, not mocks
 */
describe('Real Library Integration', () => {
    test('should integrate with lightweight-charts', () => {
        const chart = createChart(document.createElement('div'));
        const series = chart.addCandlestickSeries();

        // Set data with aligned timestamps
        const data = [
            { time: 1000, open: 100, high: 110, low: 90, close: 105 },
            { time: 1060, open: 105, high: 115, low: 100, close: 110 },
        ];

        series.setData(data);

        // Verify via library API
        const markers = series.markers();
        expect(markers).toBeDefined();
    });

    test('should integrate with Leaflet map', () => {
        const map = L.map(document.createElement('div'));
        const marker = L.marker(toLeafletCoords({ x: -0.1, y: 51.5 }));
        marker.addTo(map);

        // Verify via library API
        const latLng = marker.getLatLng();
        expect(latLng.lat).toBe(51.5);
        expect(latLng.lng).toBe(-0.1);
    });
});

/**
 * PATTERN 5: Playwright E2E Test for Libraries
 * 
 * When you need to test visual behavior
 */
import { test as playwrightTest } from '@playwright/test';

playwrightTest.describe('Library Visual Integration', () => {
    playwrightTest('should render chart with markers', async ({ page }) => {
        await page.goto('/chart-page');

        // Don't rely on console logs - query the DOM or library state
        const markerCount = await page.evaluate(() => {
            const chart = (window as any).chartInstance;
            return chart.getMarkers().length;
        });

        expect(markerCount).toBeGreaterThan(0);
    });

    playwrightTest('should handle library interactions', async ({ page }) => {
        await page.goto('/interactive-chart');

        // Test via user interactions
        await page.click('[data-testid="add-marker"]');

        // Verify via library API in browser context
        const added = await page.evaluate(() => {
            const chart = (window as any).chartInstance;
            return chart.getMarkers().some(m => m.id === 'new-marker');
        });

        expect(added).toBe(true);
    });
});

/**
 * ANTI-PATTERNS TO AVOID
 */

// ❌ BAD: Testing via console logs
test('BAD - do not test via logs', async () => {
    const logs: string[] = [];
    console.log = (msg) => logs.push(msg);

    libraryInstance.doSomething();

    expect(logs).toContain('Did something'); // FRAGILE!
});

// ❌ BAD: Testing DOM instead of library state
test('BAD - do not test DOM for library state', () => {
    libraryInstance.addItem({ id: '123' });

    const element = document.querySelector('[data-id="123"]');
    expect(element).toBeInTheDocument(); // IMPLEMENTATION DETAIL!

    // GOOD alternative: Query library API
    expect(libraryInstance.getItem('123')).toBeDefined();
});

// ❌ BAD: Mocking the library you're testing
test('BAD - do not mock the library', () => {
    const mockLibrary = {
        addItem: jest.fn(),
        getItems: jest.fn(() => [])
    };

    // This tests the mock, not the real integration!
});
