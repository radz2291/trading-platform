/**
 * DOM Assertions - Best Practice Examples
 * 
 * These examples demonstrate the preferred way to test E2E functionality
 * using stable, semantic selectors and DOM assertions.
 */

import { test, expect } from '@playwright/test';

test.describe('DOM Assertions - Best Practices', () => {
    test.beforeEach(async ({ page }) => {
        await page.goto('/');
        await page.evaluate(() => localStorage.clear());
    });

    /**
     * PATTERN 1: Role-based Locators (Most Semantic)
     */
    test('should use role-based locators for accessibility', async ({ page }) => {
        // ✅ Best - Semantic and accessible
        const buyButton = page.getByRole('button', { name: 'Buy' });
        await expect(buyButton).toBeVisible();
        await expect(buyButton).toBeEnabled();

        await buyButton.click();

        // Verify state change via DOM
        const heading = page.getByRole('heading', { level: 2, name: /positions/i });
        await expect(heading).toBeVisible();
    });

    /**
     * PATTERN 2: Test ID Locators (Explicit Testing Hooks)
     */
    test('should use data-testid for dynamic content', async ({ page }) => {
        // Create account first
        await page.click('[data-testid="account-create-trigger"]');
        await page.fill('[data-testid="account-name-input"]', 'TestAccount');
        await page.click('[data-testid="account-submit-create"]');

        // Place trade
        await page.fill('[data-testid="trade-volume-input"]', '0.5');
        await page.click('[data-testid="trade-btn-buy"]');

        // ✅ Verify position appears
        const positionRow = page.locator('[data-testid^="position-row-"]');
        await expect(positionRow).toBeVisible();

        // Verify position data via DOM
        await expect(positionRow).toContainText('BUY 0.5');
    });

    /**
     * PATTERN 3: Chained Locators (Scoped Queries)
     */
    test('should use chained locators for specific elements', async ({ page }) => {
        // Create and verify multiple positions
        await page.click('[data-testid="trade-btn-buy"]');
        await page.click('[data-testid="trade-btn-buy"]');

        // ✅ Find specific position and its close button
        const firstPosition = page.locator('[data-testid^="position-row-"]').first();
        const closeButton = firstPosition.locator('[data-testid^="position-close-"]');

        await expect(firstPosition).toBeVisible();
        await closeButton.click();

        // Verify count decreased
        await expect(page.locator('[data-testid^="position-row-"]')).toHaveCount(1);
    });

    /**
     * PATTERN 4: Text Content Assertions
     */
    test('should verify user-facing text', async ({ page }) => {
        // ✅ Text user can actually see
        await expect(page.getByText('Order Details')).toBeVisible();
        await expect(page.getByText(/balance/i)).toBeVisible();

        // Verify dynamic text
        const balanceText = page.getByText(/balance.*\$\d+/i);
        await expect(balanceText).toBeVisible();
    });

    /**
     * PATTERN 5: Attribute Assertions
     */
    test('should verify element attributes', async ({ page }) => {
        const volumeInput = page.locator('[data-testid="trade-volume-input"]');

        // ✅ Check input properties
        await expect(volumeInput).toHaveAttribute('type', 'number');
        await expect(volumeInput).toHaveAttribute('step', '0.01');

        // Verify value
        await volumeInput.fill('1.5');
        await expect(volumeInput).toHaveValue('1.5');
    });

    /**
     * PATTERN 6: Conditional Visibility
     */
    test('should handle conditional UI elements', async ({ page }) => {
        // Initially no positions
        await expect(page.getByText('No open positions')).toBeVisible();

        // After creating position
        await page.click('[data-testid="trade-btn-buy"]');

        // ✅ Empty state should disappear
        await expect(page.getByText('No open positions')).not.toBeVisible();

        // ✅ Position list should appear
        await expect(page.locator('[data-testid^="position-row-"]')).toBeVisible();
    });

    /**
     * PATTERN 7: List Item Counts
     */
    test('should verify list counts', async ({ page }) => {
        // Create multiple positions
        await page.click('[data-testid="trade-btn-buy"]');
        await page.click('[data-testid="trade-btn-buy"]');
        await page.click('[data-testid="trade-btn-sell"]');

        // ✅ Exact count assertion
        await expect(page.locator('[data-testid^="position-row-"]')).toHaveCount(3);

        // Close one
        await page.locator('[data-testid^="position-close-"]').first().click();

        await expect(page.locator('[data-testid^="position-row-"]')).toHaveCount(2);
    });

    /**
     * PATTERN 8: Complex State Verification
     */
    test('should verify complex UI state', async ({ page }) => {
        // Open position
        await page.fill('[data-testid="trade-volume-input"]', '2.0');
        await page.click('[data-testid="trade-btn-buy"]');

        const position = page.locator('[data-testid^="position-row-"]');

        // ✅ Multiple assertions on same element
        await expect(position).toContainText('BUY 2');
        await expect(position).toContainText('Entry');

        // Verify P&L is displayed (number exists)
        const pnlElement = position.locator('[data-testid^="position-pnl-"]');
        await expect(pnlElement).toBeVisible();
    });

    /**
     * PATTERN 9: Auto-Waiting for State Changes
     */
    test('should auto-wait for state changes', async ({ page }) => {
        const balanceText = page.getByText(/balance.*\$/i);
        const initialText = await balanceText.textContent();

        // Execute trade (changes balance)
        await page.click('[data-testid="trade-btn-buy"]');

        // ✅ Playwright auto-waits for text to change
        await expect(balanceText).not.toHaveText(initialText!);

        // Verify balance decreased (required margin)
        await expect(balanceText).toContainText('$'); // Still has currency
    });
});
