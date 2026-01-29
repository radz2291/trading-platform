/**
 * Anti-Patterns - What NOT to Do in E2E Tests
 * 
 * These examples demonstrate common mistakes and why they fail.
 * Learn from these to avoid flaky, brittle tests.
 */

import { test, expect } from '@playwright/test';

test.describe('Anti-Patterns - AVOID THESE', () => {

    /**
     * ❌ ANTI-PATTERN 1: Console Log Verification
     * 
     * Problem: Race conditions, not part of the contract
     */
    test('❌ BAD - console log testing is flaky', async ({ page }) => {
        const logs: string[] = [];
        page.on('console', msg => logs.push(msg.text()));

        await page.goto('/');
        await page.click('[data-testid="trade-btn-buy"]');

        // FLAKY! Log may fire before listener attached
        // Or listener may miss logs from React's async rendering
        await new Promise(r => setTimeout(r, 1000)); // Arbitrary wait

        expect(logs).toContain('[Chart] Created price line'); // UNRELIABLE

        // ✅ BETTER: Query library state directly
        // const hasMarkers = await page.evaluate(() => 
        //   window.chartInstance.getMarkers().length > 0
        // );
    });

    /**
     * ❌ ANTI-PATTERN 2: Manual setTimeout
     * 
     * Problem: Non-deterministic, slow, still flaky
     */
    test('❌ BAD - setTimeout creates flaky tests', async ({ page }) => {
        await page.goto('/');
        await page.click('[data-testid="trade-btn-buy"]');

        // FLAKY! What if system is slow? What if it's fast?
        await new Promise(r => setTimeout(r, 2000)); // Arbitrary 2s wait

        const position = page.locator('[data-testid^="position-row-"]');
        await expect(position).toBeVisible(); // Might already be visible

        // ✅ BETTER: Use Playwright's auto-waiting
        // await expect(position).toBeVisible({ timeout: 5000 });
    });

    /**
     * ❌ ANTI-PATTERN 3: Fragile CSS Selectors
     * 
     * Problem: Breaks on refactoring, coupled to implementation
     */
    test('❌ BAD - CSS selectors are brittle', async ({ page }) => {
        await page.goto('/');

        // FRAGILE! Class names change, structure changes
        const button = page.locator('.trade-panel .buttons-container .btn-green:nth-child(2)');
        await button.click();

        // Even worse - testing internal state
        const element = page.locator('div.position-list > div:first-child > span.pnl-value');

        // ✅ BETTER: Use semantic selectors
        // page.getByRole('button', { name: 'Buy' })
        // page.getByTestId('position-pnl-123')
    });

    /**
     * ❌ ANTI-PATTERN 4: Testing Implementation Details
     * 
     * Problem: Test knows too much about how code works
     */
    test('❌ BAD - testing implementation not behavior', async ({ page }) => {
        await page.goto('/');

        // Testing internal React state (if exposed)
        const hasState = await page.evaluate(() => {
            const app = (window as any).__REACT_APP__;
            return app?.state?.positions?.length > 0; // FRAGILE!
        });

        // Testing internal DOM structure
        const isRendered = await page.locator('.app__container .main-content .sidebar .position-list__wrapper').isVisible();

        // ✅ BETTER: Test user-facing behavior
        // await expect(page.getByText('Open Positions')).toBeVisible();
    });

    /**
     * ❌ ANTI-PATTERN 5: Mocking What You're Testing
     * 
     * Problem: Tests the mock, not the real integration
     */
    test('❌ BAD - mocking defeats the purpose of E2E', async ({ page }) => {
        // Mock the chart library
        await page.addInitScript(() => {
            (window as any).createChart = () => ({
                addCandlestickSeries: () => ({
                    setMarkers: () => { }, // FAKE!
                    getMarkers: () => []  // FAKE!
                })
            });
        });

        await page.goto('/');
        // This tests nothing real!

        // ✅ BETTER: Test real integration, mock only external APIs
        // await page.route('**/api/prices', route => route.fulfill({...}));
    });

    /**
     * ❌ ANTI-PATTERN 6: Not Cleaning Up Between Tests
     * 
     * Problem: Tests affect each other, flaky results
     */
    test('❌ BAD - no cleanup causes test pollution', async ({ page }) => {
        await page.goto('/');

        // Create account and positions
        await page.click('[data-testid="account-create-trigger"]');
        await page.fill('[data-testid="account-name-input"]', 'Test');
        await page.click('[data-testid="account-submit-create"]');
        await page.click('[data-testid="trade-btn-buy"]');

        // Next test will see this data in localStorage!

        // ✅ BETTER: Clean up in beforeEach
        // test.beforeEach(async ({ page }) => {
        //   await page.evaluate(() => localStorage.clear());
        // });
    });

    /**
     * ❌ ANTI-PATTERN 7: Testing Multiple Things in One Test
     * 
     * Problem: Hard to debug, unclear what failed
     */
    test('❌ BAD - testing too many concerns', async ({ page }) => {
        await page.goto('/');

        // Creates account, places trade, checks P&L, verifies chart, tests close
        // If it fails, which part broke?

        await page.click('[data-testid="account-create-trigger"]');
        await page.fill('[data-testid="account-name-input"]', 'Test');
        await page.click('[data-testid="account-submit-create"]');
        await page.click('[data-testid="trade-btn-buy"]');
        await expect(page.getByTestId('position-pnl-1')).toBeVisible();

        const markerCount = await page.evaluate(() =>
            (window as any).chartInstance.getMarkers().length
        );
        expect(markerCount).toBe(1);

        await page.click('[data-testid="position-close-1"]');
        await expect(page.getByTestId('position-row-1')).not.toBeVisible();

        // ✅ BETTER: One test, one concern
        // test('should create account')
        // test('should place trade')
        // test('should show P&L')
        // etc.
    });

    /**
     * ❌ ANTI-PATTERN 8: Hardcoded Waits Without Reason
     * 
     * Problem: Slow, still flaky if system is slower
     */
    test('❌ BAD - arbitrary waits slow down tests', async ({ page }) => {
        await page.goto('/');
        await page.waitForTimeout(5000); // Why 5 seconds?

        await page.click('[data-testid="trade-btn-buy"]');
        await page.waitForTimeout(3000); // Why 3 seconds?

        // Tests take 8+ seconds when they could take 1s

        // ✅ BETTER: Wait for specific conditions
        // await page.waitForSelector('[data-testid="chart-loaded"]');
        // await expect(position).toBeVisible();
    });

    /**
     * ❌ ANTI-PATTERN 9: Expecting Exact Text Match
     * 
     * Problem: Fragile to minor wording changes
     */
    test('❌ BAD - exact text matching is fragile', async ({ page }) => {
        await page.goto('/');

        // Breaks if you add a space, change punctuation, etc.
        await expect(page.getByText('Balance: $10,000.00')).toBeVisible();

        // ✅ BETTER: Flexible matching
        // await expect(page.getByText(/balance.*\$10,000/i)).toBeVisible();
        // await expect(page.getByText(/balance/i)).toContainText('$10,000');
    });

    /**
     * ❌ ANTI-PATTERN 10: Not Using Page Object Model
     * 
     * Problem: Duplication, hard to maintain
     */
    test('❌ BAD - duplicated selectors everywhere', async ({ page }) => {
        await page.goto('/');

        // Same selectors repeated in every test
        await page.click('[data-testid="account-create-trigger"]');
        await page.fill('[data-testid="account-name-input"]', 'Test');
        await page.fill('[data-testid="account-balance-input"]', '10000');
        await page.click('[data-testid="account-submit-create"]');

        // ✅ BETTER: Page Object Model
        // await accountPage.createAccount('Test', 10000);
    });
});

/**
 * ✅ CORRECTED VERSIONS (for comparison)
 */
test.describe('Corrected Patterns - Do This Instead', () => {

    test.beforeEach(async ({ page }) => {
        await page.goto('/');
        await page.evaluate(() => localStorage.clear());
    });

    test('✅ GOOD - DOM assertions with auto-waiting', async ({ page }) => {
        const buyButton = page.getByRole('button', { name: 'Buy' });
        await buyButton.click();

        // Auto-waits, stable, tests user-facing behavior
        await expect(page.locator('[data-testid^="position-row-"]')).toBeVisible();
    });

    test('✅ GOOD - library state via browser API', async ({ page }) => {
        await page.click('[data-testid="trade-btn-buy"]');

        const hasMarkers = await page.waitForFunction(() => {
            const chart = (window as any).chartInstance;
            return chart?.getMarkers()?.length > 0;
        }, { timeout: 5000 });

        expect(hasMarkers).toBeTruthy();
    });

    test('✅ GOOD - visual regression for complex state', async ({ page }) => {
        await page.click('[data-testid="trade-btn-buy"]');
        await page.waitForSelector('[data-testid="position-row-1"]');

        await expect(page.locator('[data-testid="chart-container"]'))
            .toHaveScreenshot('chart-with-marker.png');
    });
});
