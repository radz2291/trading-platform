
import { test, expect } from '@playwright/test';

test.describe('Chart Interactions: Price Picking & Levels', () => {

    test.use({ viewport: { width: 1280, height: 720 } });

    test.beforeEach(async ({ page }) => {
        await page.goto('/');
        // Wait for app to initialize
        await page.waitForSelector('canvas');

        // Ensure we are on the Trade tab
        const tradeTab = page.getByRole('button', { name: 'TRADE' });
        await tradeTab.click();
    });

    test('Cycle P: SL/TP Price Picking from Chart', async ({ page }) => {
        // 1. Setup predictable market state
        await page.evaluate(() => {
            const Engine = (window as any).__ARA_ENGINE__;
            const candles = [
                { time: 1000, open: 1.1000, high: 1.1100, low: 1.0900, close: 1.1050, volume: 100, symbol: 'EURUSD' }
            ];
            Engine.loadData('EURUSD', '1m', candles);
            Engine.tick(1000);
            Engine.setMasterSymbol('EURUSD');
        });

        // 2. Verify Order Ticket is visible
        await expect(page.getByLabel('Volume (Lots)')).toBeVisible();

        // 3. Picking Stop Loss
        const slPickBtn = page.getByTitle('Pick stop loss from chart');
        await slPickBtn.click();

        // Verify "picking mode" visual state (glowing border)
        await expect(page.locator('.border-\\[\\#C1B4FF\\]')).toBeVisible();

        // 4. Simulate click on chart via Event
        const targetPrice = 1.0950;
        await page.evaluate((price) => {
            window.dispatchEvent(new CustomEvent('chart-price-selected', { detail: { price } }));
        }, targetPrice);

        // 5. Verify Stop Loss input updated
        const slInput = page.getByLabel('Stop Loss');
        await expect(slInput).toHaveValue(targetPrice.toFixed(5));

        // 6. Verify picking mode deactivated
        await expect(page.locator('.border-\\[\\#C1B4FF\\]')).not.toBeVisible();

        // 7. Same for Take Profit
        const tpPickBtn = page.getByTitle('Pick take profit from chart');
        await tpPickBtn.click();

        const targetTP = 1.1080;
        await page.evaluate((price) => {
            window.dispatchEvent(new CustomEvent('chart-price-selected', { detail: { price } }));
        }, targetTP);

        const tpInput = page.getByLabel('Take Profit');
        await expect(tpInput).toHaveValue(targetTP.toFixed(5));
    });

    test('Cycle L: Visual Order Levels Rendering', async ({ page }) => {
        await page.evaluate(() => {
            const Engine = (window as any).__ARA_ENGINE__;
            const candles = [
                { time: 1000, open: 1.1000, high: 1.1000, low: 1.1000, close: 1.1000, volume: 100, symbol: 'EURUSD' }
            ];
            Engine.loadData('EURUSD', '1m', candles);
            Engine.tick(1000);
            Engine.setMasterSymbol('EURUSD');
        });

        // Place a Buy Market order with SL/TP
        await page.getByLabel('Stop Loss').fill('1.0900');
        await page.getByLabel('Take Profit').fill('1.1100');
        await page.getByRole('button', { name: 'BUY MARKET' }).click();

        // Verify Position appears in Portfolio (using generic test id or role)
        const posRow = page.getByTestId('position-row').first();
        await expect(posRow).toBeVisible();

        // Verify Chart Levels are created
        // Expect 3 lines: Entry, SL, TP
        const linesCount = await page.evaluate(() => (window as any).__CHART_DEBUG__.priceLinesCount);
        expect(linesCount).toBe(3);

        // Now test Pending Order Level (Limit Order)
        await page.getByRole('button', { name: 'LIMIT' }).click();
        await page.getByLabel('Order Price').fill('1.0800');
        await page.getByRole('button', { name: /PLACE LIMIT/ }).click();

        // Wait for update
        await page.waitForTimeout(200);

        const newLinesCount = await page.evaluate(() => (window as any).__CHART_DEBUG__.priceLinesCount);
        expect(newLinesCount).toBe(4); // 3 (Pos) + 1 (Limit)
    });

});
