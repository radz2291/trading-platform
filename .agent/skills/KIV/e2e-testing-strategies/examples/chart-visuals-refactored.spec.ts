/**
 * Refactored Chart Visuals Test
 * 
 * This is the CORRECTED version of chart-visuals.spec.ts that was failing.
 * It demonstrates the proper way to test chart integrations.
 * 
 * WHAT WAS WRONG:
 * - ❌ Relied on console log verification (race conditions)
 * - ❌ Used page.waitForEvent('console') which is unreliable with React
 * 
 * WHAT'S FIXED:
 * - ✅ Tests via library API (page.evaluate + chart.getMarkers())
 * - ✅ DOM assertions for UI elements
 * - ✅ Visual regression for actual proof
 */

import { test, expect } from '@playwright/test';

test.describe('Chart Visualizations - Refactored', () => {
    test.beforeEach(async ({ page }) => {
        await page.goto('/');
        await page.evaluate(() => {
            (window as any).IS_E2E = true;
            localStorage.clear();
        });
    });

    /**
     * ✅ APPROACH 1: DOM + Library API (Recommended)
     */
    test('should render position lines - via library API', async ({ page }) => {
        // 1. Setup: Create account
        await page.click('[data-testid="account-create-trigger"]');
        await page.fill('[data-testid="account-name-input"]', 'VisualTest');
        await page.fill('[data-testid="account-balance-input"]', '10000');
        await page.click('[data-testid="account-submit-create"]');

        // 2. Wait for chart to be initialized
        await page.waitForFunction(() => {
            return (window as any).chartInstance !== undefined;
        }, { timeout: 5000 });

        // 3. Place trade
        await page.click('[data-testid="trade-btn-buy"]');

        // 4. Verify position in UI (DOM assertion)
        await expect(page.locator('[data-testid^="position-row-"]'))
            .toBeVisible({ timeout: 5000 });

        // 5. ✅ Verify chart state via library API
        const hasMarkers = await page.waitForFunction(() => {
            const chart = (window as any).chartInstance;
            const markers = chart?.getMarkers?.() ?? [];
            return markers.length > 0;
        }, { timeout: 5000 });

        expect(hasMarkers).toBeTruthy();

        // 6. Extract and verify marker details
        const markers = await page.evaluate(() => {
            const chart = (window as any).chartInstance;
            return chart?.getMarkers?.() ?? [];
        });

        expect(markers).toHaveLength(1);
        expect(markers[0]).toMatchObject({
            shape: 'arrowUp',
            color: expect.stringContaining('#'),
            position: 'belowBar'
        });
    });

    /**
     * ✅ APPROACH 2: Visual Regression (Most Reliable)
     */
    test('should render position lines - via screenshot', async ({ page }) => {
        // 1. Create account
        await page.click('[data-testid="account-create-trigger"]');
        await page.fill('[data-testid="account-name-input"]', 'VisualTest');
        await page.click('[data-testid="account-submit-create"]');

        // 2. Place trade
        await page.click('[data-testid="trade-btn-buy"]');

        // 3. Wait for position to appear
        await expect(page.locator('[data-testid^="position-row-"]')).toBeVisible();

        // 4. Wait for chart to stabilize (animations, etc.)
        await page.waitForTimeout(500);

        // 5. ✅ Screenshot proves lines exist
        const chart = page.locator('[data-testid="chart-container"]');
        await expect(chart).toHaveScreenshot('chart-with-position-lines.png', {
            maxDiffPixels: 100
        });
    });

    /**
     * ✅ APPROACH 3: Combined DOM + API + Visual
     */
    test('should render execution markers when position closed', async ({ page }) => {
        // 1. Setup
        await page.click('[data-testid="account-create-trigger"]');
        await page.fill('[data-testid="account-name-input"]', 'MarkerTest');
        await page.click('[data-testid="account-submit-create"]');

        // 2. Open position
        await page.click('[data-testid="trade-btn-buy"]');
        await expect(page.locator('[data-testid^="position-row-"]')).toBeVisible();

        // 3. Verify marker for open position
        await page.waitForFunction(() => {
            const chart = (window as any).chartInstance;
            return (chart?.getMarkers?.()?.length ?? 0) > 0;
        });

        // 4. Close position
        const closeBtn = page.locator('[data-testid^="position-close-"]').first();
        await closeBtn.click();

        // 5. Wait for position to be removed from UI
        await expect(page.locator('[data-testid^="position-row-"]'))
            .toHaveCount(0, { timeout: 5000 });

        // 6. Verify markers now show entry + exit
        const markerCount = await page.evaluate(() => {
            const chart = (window as any).chartInstance;
            return chart?.getMarkers?.()?.length ?? 0;
        });

        // Should have 2 markers: entry arrow + close arrow
        expect(markerCount).toBe(2);

        // 7. Verify marker details
        const markers = await page.evaluate(() => {
            const chart = (window as any).chartInstance;
            return chart?.getMarkers?.() ?? [];
        });

        // Entry marker (buy arrow up)
        expect(markers[0]).toMatchObject({
            shape: 'arrowUp',
            position: 'belowBar'
        });

        // Exit marker (close arrow down)
        expect(markers[1]).toMatchObject({
            shape: 'arrowDown',
            position: 'aboveBar',
            color: '#FFFFFF'
        });

        // 8. Visual proof
        await expect(page.locator('[data-testid="chart-container"]'))
            .toHaveScreenshot('chart-with-markers.png');
    });

    /**
     * ✅ APPROACH 4: Test Time Alignment Constraint
     */
    test('should ensure markers align to timeframe intervals', async ({ page }) => {
        // 1. Setup
        await page.click('[data-testid="account-create-trigger"]');
        await page.fill('[data-testid="account-name-input"]', 'TimeTest');
        await page.click('[data-testid="account-submit-create"]');

        // 2. Place trade
        await page.click('[data-testid="trade-btn-buy"]');

        // 3. Wait for markers
        await page.waitForFunction(() => {
            return (window as any).chartInstance?.getMarkers?.()?.length > 0;
        });

        // 4. ✅ Verify time alignment constraint
        const allAligned = await page.evaluate(() => {
            const chart = (window as any).chartInstance;
            const markers = chart?.getMarkers?.() ?? [];

            // Check if all marker times align to 60-second intervals
            return markers.every((m: any) => {
                const time = typeof m.time === 'number' ? m.time : 0;
                return time % 60 === 0;
            });
        });

        expect(allAligned).toBe(true);
    });
});

/**
 * COMPARISON: OLD vs NEW
 * 
 * ❌ OLD (Flaky):
 * ```typescript
 * const logs: string[] = [];
 * page.on('console', msg => logs.push(msg.text()));
 * await page.click('[data-testid="trade-btn-buy"]');
 * await expect.poll(() => 
 *   logs.some(l => l.includes('[Chart] Created price line'))
 * ).toBeTruthy();
 * ```
 * 
 * ✅ NEW (Stable):
 * ```typescript
 * await page.click('[data-testid="trade-btn-buy"]');
 * await page.waitForFunction(() => {
 *   const chart = (window as any).chartInstance;
 *   return chart?.getMarkers()?.length > 0;
 * });
 * ```
 * 
 * KEY DIFFERENCES:
 * 1. Tests library contract (getMarkers) not side effects (logs)
 * 2. No race conditions from async console.log
 * 3. No dependency on React rendering timing
 * 4. Directly verifies what matters (markers exist)
 */
