
import { test, expect } from '@playwright/test';

test.describe('Market Mechanics: Director Mode', () => {

    test('Cycle A: Off-Grid Execution (The 12:00:30 Trade)', async ({ page }) => {
        await page.goto('/');
        await page.evaluate(async () => {
            const Engine = (window as any).__ARA_ENGINE__;
            const candles = [
                { time: 1000, open: 1.10, high: 1.10, low: 1.10, close: 1.10, volume: 100, symbol: 'EURUSD' },
                { time: 2000, open: 1.20, high: 1.20, low: 1.20, close: 1.20, volume: 100, symbol: 'EURUSD' }
            ];
            Engine.loadData('EURUSD', '1m', candles);
            Engine.tick(1500);
            Engine.setMasterSymbol('EURUSD');
        });

        await page.getByRole('button', { name: 'Trade' }).click();
        await page.getByRole('button', { name: 'BUY MARKET' }).click();

        const posRow = page.getByTestId('position-row').first();
        await expect(posRow).toBeVisible();
    });

    test('Cycle E: Full Life Experience (Moving PnL & TP Closure)', async ({ page }) => {
        await page.goto('/');
        await page.waitForTimeout(500);

        await page.evaluate(async () => {
            const Engine = (window as any).__ARA_ENGINE__;
            const candles = [
                { time: 1000, open: 100, high: 100, low: 100, close: 100, volume: 100, symbol: 'EURUSD' },
                { time: 2000, open: 100, high: 102, low: 98, close: 102, volume: 100, symbol: 'EURUSD' },
                { time: 3000, open: 102, high: 106, low: 95, close: 106, volume: 100, symbol: 'EURUSD' }
            ];
            Engine.loadData('EURUSD', '1m', candles);
            Engine.tick(1000);
            Engine.setMasterSymbol('EURUSD');
        });

        await page.getByRole('button', { name: 'Trade' }).click();

        // Enter Volume 1.0
        const volInput = page.locator('input').first();
        await volInput.fill('1');

        // Enter TP 105
        const tpField = page.locator('input').last();
        await tpField.fill('105');

        await page.getByRole('button', { name: 'BUY MARKET' }).click();

        const posRow = page.getByTestId('position-row').first();
        await expect(posRow).toBeVisible();

        // Move to T=2000 (Price 102) 
        // Logic: Diff 2.0 * Mult 100,000 * Vol 1.0 = +200,000
        await page.evaluate(async () => {
            const Engine = (window as any).__ARA_ENGINE__;
            Engine.tick(2000);
        });
        await expect(posRow).toContainText('+200000');

        // Move to T=3000 (Hits TP 105 at High 106)
        // Profit = 5.0 * 100,000 = 500,000
        await page.evaluate(async () => {
            const Engine = (window as any).__ARA_ENGINE__;
            Engine.tick(3000);
        });

        await expect(posRow).not.toBeVisible();
        await expect(page.locator('span').filter({ hasText: /^Balance: \$/ })).toContainText('$510,000.00'); // 10k + 500k
    });

    test('Cycle R: Replay Mode Instant Fill While Paused', async ({ page }) => {
        await page.goto('/');
        await page.waitForTimeout(500);

        await page.evaluate(async () => {
            const Engine = (window as any).__ARA_ENGINE__;
            const candles = [
                { time: 1000, open: 100, high: 100, low: 100, close: 100, volume: 100, symbol: 'EURUSD' },
                { time: 2000, open: 110, high: 110, low: 110, close: 110, volume: 100, symbol: 'EURUSD' }
            ];
            Engine.loadData('EURUSD', '1m', candles);
            Engine.tick(2000);
            Engine.pause();
            Engine.setMasterSymbol('EURUSD');
        });

        await page.getByRole('button', { name: 'Trade' }).click();

        // Use 1 Lot
        const volInput = page.locator('input').first();
        await volInput.fill('1');

        await page.getByRole('button', { name: 'BUY MARKET' }).click();

        // Expect immediate appearance in Portfolio Monitor
        const posRow = page.getByTestId('position-row').first();
        await expect(posRow).toBeVisible();

        // PnL should be 0.00 because current price is 110 and entry is 110
        await expect(posRow).toContainText('0.00');
    });

    test('Cycle C: Manual Closure', async ({ page }) => {
        await page.goto('/');
        await page.waitForTimeout(500);

        await page.evaluate(async () => {
            const Engine = (window as any).__ARA_ENGINE__;
            const candles = [
                { time: 1000, open: 1.1000, high: 1.1000, low: 1.1000, close: 1.1000, volume: 100, symbol: 'EURUSD' }
            ];
            Engine.loadData('EURUSD', '1m', candles);
            Engine.tick(1000);
            Engine.setMasterSymbol('EURUSD');
        });

        await page.getByRole('button', { name: 'Trade' }).click();
        await page.getByRole('button', { name: 'BUY MARKET' }).click();

        const posRow = page.getByTestId('position-row').first();
        await expect(posRow).toBeVisible();

        // Hover to show close button (it's hidden by default with opacity-0)
        await posRow.hover();
        const closeBtn = posRow.getByTitle('Close Position');
        await expect(closeBtn).toBeVisible();
        await closeBtn.click();

        // Position should disappear
        await expect(posRow).not.toBeVisible();
    });

    test('Cycle X: Cancel Pending Order', async ({ page }) => {
        await page.goto('/');
        await page.waitForTimeout(500);

        await page.evaluate(async () => {
            const Engine = (window as any).__ARA_ENGINE__;
            const candles = [{ time: 1000, open: 1.1000, high: 1.1000, low: 1.1000, close: 1.1000, volume: 100, symbol: 'EURUSD' }];
            Engine.loadData('EURUSD', '1m', candles);
            Engine.tick(1000);
            Engine.setMasterSymbol('EURUSD');
        });

        await page.getByRole('button', { name: 'Trade' }).click();
        await page.getByRole('button', { name: 'LIMIT' }).click();
        await page.locator('input').nth(1).fill('1.0500'); // Price away from market
        await page.getByRole('button', { name: /PLACE LIMIT/ }).click();

        // Should appear in Portfolio Monitor as pending
        await expect(page.locator('text=BUY LIMIT')).toBeVisible();

        // Cancel it
        const cancelBtn = page.getByTitle('Cancel Order').first();
        await cancelBtn.click({ force: true });

        // Should disappear
        await expect(page.locator('text=BUY LIMIT')).not.toBeVisible();
    });

});
