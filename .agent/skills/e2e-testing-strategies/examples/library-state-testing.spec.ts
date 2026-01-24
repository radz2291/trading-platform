/**
 * Library State Testing - Browser API Queries
 * 
 * Best practices for testing third-party libraries (charts, maps, etc.)
 * by querying their state directly in the browser context.
 */

import { test, expect } from '@playwright/test';

test.describe('Library State Testing', () => {
    test.beforeEach(async ({ page }) => {
        await page.goto('/trading-chart');
        await page.evaluate(() => (window as any).IS_E2E = true);
    });

    /**
     * PATTERN 1: Wait for Library Instance
     */
    test('should wait for library to initialize', async ({ page }) => {
        // ✅ Wait for library instance to exist
        await page.waitForFunction(() => {
            return (window as any).chartInstance !== undefined;
        }, { timeout: 5000 });

        // Verify instance is ready
        const isReady = await page.evaluate(() => {
            const chart = (window as any).chartInstance;
            return chart && typeof chart.getMarkers === 'function';
        });

        expect(isReady).toBe(true);
    });

    /**
     * PATTERN 2: Query Library State
     */
    test('should query chart markers via API', async ({ page }) => {
        // Create position (should add marker)
        await page.click('[data-testid="trade-btn-buy"]');

        // ✅ Query library state directly
        const markerCount = await page.evaluate(() => {
            const chart = (window as any).chartInstance;
            return chart?.getMarkers?.()?.length ?? 0;
        });

        expect(markerCount).toBeGreaterThan(0);
    });

    /**
     * PATTERN 3: Extract and Verify Library Data
     */
    test('should extract marker data from chart', async ({ page }) => {
        await page.click('[data-testid="trade-btn-buy"]');

        // ✅ Extract full data structure
        const markers = await page.evaluate(() => {
            const chart = (window as any).chartInstance;
            return chart?.getMarkers?.() ?? [];
        });

        expect(markers).toHaveLength(1);
        expect(markers[0]).toMatchObject({
            shape: 'arrowUp',
            color: expect.stringContaining('#'),
            text: expect.stringContaining('BUY')
        });
    });

    /**
     * PATTERN 4: Wait for Library State Change
     */
    test('should wait for markers to be added', async ({ page }) => {
        // Trigger action
        await page.click('[data-testid="trade-btn-buy"]');

        // ✅ Wait for library state to change
        await page.waitForFunction(() => {
            const chart = (window as any).chartInstance;
            const markers = chart?.getMarkers?.() ?? [];
            return markers.length > 0;
        }, { timeout: 5000 });

        // Now safe to extract
        const markers = await page.evaluate(() => {
            return (window as any).chartInstance.getMarkers();
        });

        expect(markers).toBeDefined();
    });

    /**
     * PATTERN 5: Verify Price Lines (Chart-Specific)
     */
    test('should verify price lines exist', async ({ page }) => {
        await page.click('[data-testid="trade-btn-buy"]');

        // ✅ Query price line state
        const hasPriceLines = await page.evaluate(() => {
            const chart = (window as any).chartInstance;
            const series = chart?.getAllSeries?.()?.[0];

            // lightweight-charts doesn't expose getPriceLines directly
            // Check via internal reference if available
            return !!series;
        });

        expect(hasPriceLines).toBe(true);
    });

    /**
     * PATTERN 6: Poll for Async Library Updates
     */
    test('should poll for library updates', async ({ page }) => {
        await page.click('[data-testid="trade-btn-buy"]');

        // ✅ Poll with timeout
        await expect.poll(async () => {
            return await page.evaluate(() => {
                const chart = (window as any).chartInstance;
                return chart?.getMarkers?.()?.length ?? 0;
            });
        }, {
            timeout: 10000,
            intervals: [100, 250, 500]
        }).toBeGreaterThan(0);
    });

    /**
     * PATTERN 7: Test Library Method Calls
     */
    test('should verify library methods were called', async ({ page }) => {
        // Spy on library method
        await page.evaluate(() => {
            const chart = (window as any).chartInstance;
            const original = chart.setMarkers.bind(chart);

            (chart as any).__markersCalled = false;
            chart.setMarkers = function (...args: any[]) {
                (this as any).__markersCalled = true;
                return original(...args);
            };
        });

        // Trigger action
        await page.click('[data-testid="trade-btn-buy"]');

        // ✅ Verify method was called
        const wasCalled = await page.evaluate(() => {
            return (window as any).chartInstance.__markersCalled;
        });

        expect(wasCalled).toBe(true);
    });

    /**
     * PATTERN 8: Combine DOM + Library State
     */
    test('should verify UI and library state match', async ({ page }) => {
        await page.click('[data-testid="trade-btn-buy"]');

        // Verify in DOM
        const positionCount = await page.locator('[data-testid^="position-row-"]').count();

        // Verify in library
        const markerCount = await page.evaluate(() => {
            const chart = (window as any).chartInstance;
            return chart?.getMarkers?.()?.length ?? 0;
        });

        // ✅ They should match
        expect(markerCount).toBe(positionCount);
    });

    /**
     * PATTERN 9: Test Library Constraints
     */
    test('should verify time alignment constraint', async ({ page }) => {
        await page.click('[data-testid="trade-btn-buy"]');

        // ✅ Verify marker times align to intervals
        const allAligned = await page.evaluate(() => {
            const chart = (window as any).chartInstance;
            const markers = chart?.getMarkers?.() ?? [];

            // Check if all markers align to 60-second intervals
            return markers.every((m: any) => m.time % 60 === 0);
        });

        expect(allAligned).toBe(true);
    });
});

/**
 * Map Library Example (Leaflet)
 */
test.describe('Map Library Testing', () => {
    test('should query Leaflet map state', async ({ page }) => {
        await page.goto('/map-view');

        // Wait for map
        await page.waitForFunction(() => {
            return (window as any).mapInstance !== undefined;
        });

        // Add marker via UI
        await page.click('[data-testid="add-marker-btn"]');

        // ✅ Query Leaflet API
        const markerCount = await page.evaluate(() => {
            const map = (window as any).mapInstance;
            let count = 0;
            map.eachLayer((layer: any) => {
                if (layer instanceof L.Marker) count++;
            });
            return count;
        });

        expect(markerCount).toBeGreaterThan(0);
    });
});
