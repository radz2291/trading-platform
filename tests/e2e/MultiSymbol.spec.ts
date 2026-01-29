
import { test, expect } from '@playwright/test';

test.describe('Multi-Symbol & Multi-Exit Logic', () => {

    test('Cycle M: Mixed SL/TP Hits Across Symbols', async ({ page }) => {
        await page.goto('/');
        await page.waitForTimeout(500);

        // 1. Setup Data for both symbols
        await page.evaluate(async () => {
            const Engine = (window as any).__ARA_ENGINE__;

            // Mock available assets so they show up in UI menus
            const mockedAssets = [
                { id: 'EURUSD', name: 'Euro / US Dollar', symbol: 'EURUSD', price: 1.1000, change: 0 },
                { id: 'GBPUSD', name: 'Great Britain Pound / US Dollar', symbol: 'GBPUSD', price: 1.3000, change: 0 }
            ];

            // Bruteforce private property access for the mockup
            (Engine.dataInventory as any).availableAssets = mockedAssets;
            (Engine.dataInventory as any).notifySubscribers();

            const eurusdCandles = [
                { time: 1000, open: 1.1000, high: 1.1000, low: 1.1000, close: 1.1000, volume: 100, symbol: 'EURUSD' },
                { time: 2000, open: 1.1000, high: 1.1010, low: 1.1000, close: 1.1010, volume: 100, symbol: 'EURUSD' },
                { time: 3000, open: 1.1010, high: 1.1030, low: 1.1010, close: 1.1030, volume: 100, symbol: 'EURUSD' }
            ];

            const gbpusdCandles = [
                { time: 1000, open: 1.3000, high: 1.3000, low: 1.3000, close: 1.3000, volume: 100, symbol: 'GBPUSD' },
                { time: 2000, open: 1.3000, high: 1.3000, low: 1.2990, close: 1.2990, volume: 100, symbol: 'GBPUSD' },
                { time: 3000, open: 1.2990, high: 1.2990, low: 1.2970, close: 1.2970, volume: 100, symbol: 'GBPUSD' }
            ];

            Engine.loadData('EURUSD', '1m', eurusdCandles);
            Engine.loadData('GBPUSD', '1m', gbpusdCandles);

            // Ensure they are in watchlist for UI
            Engine.dataInventory.addToWatchlist('EURUSD');
            Engine.dataInventory.addToWatchlist('GBPUSD');

            Engine.tick(1000);
            Engine.setMasterSymbol('EURUSD');
        });

        await page.getByRole('button', { name: 'Trade' }).click();

        // --- TRADE 1: EURUSD BUY (Hits TP) ---
        const symbolBtn = page.locator('button').filter({ hasText: /EURUSD|GBPUSD/ }).first();
        await symbolBtn.click();
        await page.locator('button').filter({ hasText: /^EURUSD/ }).first().click();
        await expect(symbolBtn).toContainText('EURUSD');

        const volInput = page.locator('input').first();
        await volInput.fill('1');

        // TP 1.1020
        const tpInput = page.locator('input').nth(2);
        await tpInput.fill('1.1020');

        await page.getByRole('button', { name: /BUY MARKET/ }).click();

        // --- TRADE 2: GBPUSD BUY (Hits SL) ---
        await symbolBtn.click();
        await page.locator('button').filter({ hasText: /^GBPUSD/ }).first().click();
        await expect(symbolBtn).toContainText('GBPUSD');

        await volInput.fill('1');

        // SL 1.2980
        const slInput = page.locator('input').nth(1);
        await slInput.fill('1.2980');

        await page.getByRole('button', { name: /BUY MARKET/ }).click();

        // Verify both are present
        const positions = page.getByTestId('position-row');
        await expect(positions).toHaveCount(2, { timeout: 10000 });

        // 2. Advance to T=2000
        await page.evaluate(async () => {
            const Engine = (window as any).__ARA_ENGINE__;
            Engine.tick(2000);
        });

        // EURUSD PROFIT: (1.1010 - 1.1000) * 100,000 = +100.00
        // GBPUSD LOSS: (1.2990 - 1.3000) * 100,000 = -100.00
        await expect(positions.filter({ hasText: 'EURUSD' })).toContainText('+100.00');
        await expect(positions.filter({ hasText: 'GBPUSD' })).toContainText('-100.00');

        // 3. Advance to T=3000
        // EURUSD hits TP 1.1020 @ Price 1.1030
        // GBPUSD hits SL 1.2980 @ Price 1.2970
        await page.evaluate(async () => {
            const Engine = (window as any).__ARA_ENGINE__;
            Engine.tick(3000);
        });

        // Both should be closed
        await expect(positions).toHaveCount(0, { timeout: 10000 });

        // Balance check (Initial 10k + Profit 200 - Loss 200 = 10k)
        await expect(page.locator('span').filter({ hasText: /^Balance: \$/ })).toContainText('$10,000.00');
    });

    test('Cycle S: Sequential Overlapping Lifecycles', async ({ page }) => {
        await page.goto('/');
        await page.waitForTimeout(500);

        await page.evaluate(async () => {
            const Engine = (window as any).__ARA_ENGINE__;

            const mockedAssets = [
                { id: 'EURUSD', name: 'Euro / US Dollar', symbol: 'EURUSD', price: 1.1000, change: 0 },
                { id: 'GBPUSD', name: 'Great Britain Pound / US Dollar', symbol: 'GBPUSD', price: 1.3000, change: 0 }
            ];

            (Engine.dataInventory as any).availableAssets = mockedAssets;
            (Engine.dataInventory as any).notifySubscribers();

            const eurusdCandles = [
                { time: 1000, open: 1.1000, high: 1.1000, low: 1.1000, close: 1.1000, volume: 100, symbol: 'EURUSD' },
                { time: 2000, open: 1.1000, high: 1.1010, low: 1.1000, close: 1.1010, volume: 100, symbol: 'EURUSD' },
                { time: 3000, open: 1.1010, high: 1.1050, low: 1.1010, close: 1.1050, volume: 100, symbol: 'EURUSD' },
                { time: 4000, open: 1.1050, high: 1.1050, low: 1.1050, close: 1.1050, volume: 100, symbol: 'EURUSD' }
            ];

            const gbpusdCandles = [
                { time: 1000, open: 1.3000, high: 1.3000, low: 1.3000, close: 1.3000, volume: 100, symbol: 'GBPUSD' },
                { time: 2000, open: 1.3000, high: 1.3000, low: 1.3000, close: 1.3000, volume: 100, symbol: 'GBPUSD' },
                { time: 3000, open: 1.3000, high: 1.3010, low: 1.3000, close: 1.3010, volume: 100, symbol: 'GBPUSD' },
                { time: 4000, open: 1.3010, high: 1.3050, low: 1.3010, close: 1.3050, volume: 100, symbol: 'GBPUSD' }
            ];

            Engine.loadData('EURUSD', '1m', eurusdCandles);
            Engine.loadData('GBPUSD', '1m', gbpusdCandles);
            Engine.dataInventory.addToWatchlist('EURUSD');
            Engine.dataInventory.addToWatchlist('GBPUSD');

            Engine.tick(1000);
            Engine.setMasterSymbol('EURUSD');
        });

        await page.getByRole('button', { name: 'Trade' }).click();

        // 1. T=1000: EURUSD Buy (TP 1.1040)
        const volInput = page.locator('input').first();
        await volInput.fill('1');

        const tpInput = page.locator('input').nth(2);
        await tpInput.fill('1.1040');
        await page.getByRole('button', { name: /BUY MARKET/ }).click();

        // 2. T=2000: Advance and then GBPUSD Buy (TP 1.3040)
        await page.evaluate(() => (window as any).__ARA_ENGINE__.tick(2000));

        const symbolBtn = page.locator('button').filter({ hasText: /EURUSD|GBPUSD/ }).first();
        await symbolBtn.click();
        await page.locator('button').filter({ hasText: /^GBPUSD/ }).first().click();
        await expect(symbolBtn).toContainText('GBPUSD');

        // Volume is reset to 0.10 if we use default, let's set to 1
        await volInput.fill('1');
        await tpInput.fill('1.3040');
        await page.getByRole('button', { name: /BUY MARKET/ }).click();

        const positions = page.getByTestId('position-row');
        await expect(positions).toHaveCount(2);

        // 3. T=3000: EURUSD hits TP 1.1040 (closes). GBPUSD stays open.
        await page.evaluate(() => (window as any).__ARA_ENGINE__.tick(3000));
        await expect(positions).toHaveCount(1);
        await expect(positions).toContainText('GBPUSD');

        // 4. T=4000: GBPUSD hits TP 1.3040 (closes).
        await page.evaluate(() => (window as any).__ARA_ENGINE__.tick(4000));
        await expect(positions).toHaveCount(0);

        // Balance check: 10,000 + 400 (EURUSD) + 400 (GBPUSD) = 10,800
        await expect(page.locator('span').filter({ hasText: /^Balance: \$/ })).toContainText('$10,800.00');
    });

    test('Cycle P: Multi-Symbol Pending & Fill', async ({ page }) => {
        await page.goto('/');
        await page.waitForTimeout(500);

        await page.evaluate(async () => {
            const Engine = (window as any).__ARA_ENGINE__;
            const mockedAssets = [
                { id: 'EURUSD', name: 'Euro / US Dollar', symbol: 'EURUSD', price: 1.1000, change: 0 },
                { id: 'GBPUSD', name: 'Great Britain Pound / US Dollar', symbol: 'GBPUSD', price: 1.3000, change: 0 }
            ];
            (Engine.dataInventory as any).availableAssets = mockedAssets;
            (Engine.dataInventory as any).notifySubscribers();

            // Use 60s intervals for 1m timeframe
            const eurusdCandles = [
                { time: 1000, open: 1.1000, high: 1.1000, low: 1.1000, close: 1.1000, volume: 100, symbol: 'EURUSD' },
                { time: 61000, open: 1.1000, high: 1.1000, low: 1.0400, close: 1.0400, volume: 100, symbol: 'EURUSD' },
                { time: 121000, open: 1.0400, high: 1.0800, low: 1.0300, close: 1.0800, volume: 100, symbol: 'EURUSD' }
            ];

            const gbpusdCandles = [
                { time: 1000, open: 1.3000, high: 1.3000, low: 1.3000, close: 1.3000, volume: 100, symbol: 'GBPUSD' },
                { time: 61000, open: 1.3000, high: 1.3100, low: 1.2800, close: 1.2800, volume: 100, symbol: 'GBPUSD' },
                { time: 121000, open: 1.2800, high: 1.2800, low: 1.2400, close: 1.2400, volume: 100, symbol: 'GBPUSD' },
                { time: 181000, open: 1.2400, high: 1.2700, low: 1.2300, close: 1.2700, volume: 100, symbol: 'GBPUSD' }
            ];

            Engine.loadData('EURUSD', '1m', eurusdCandles);
            Engine.loadData('GBPUSD', '1m', gbpusdCandles);
            Engine.dataInventory.addToWatchlist('EURUSD');
            Engine.dataInventory.addToWatchlist('GBPUSD');
            Engine.tick(1000);
            Engine.setMasterSymbol('EURUSD');
        });

        await page.getByRole('button', { name: 'Trade' }).click();

        // 1. Place BUY LIMIT on EURUSD at 1.0500 (Current 1.1000)
        await page.getByRole('button', { name: 'LIMIT', exact: true }).click();
        await page.locator('input').nth(1).fill('1.0500'); // Price
        await page.locator('input').nth(3).fill('1.0700'); // TP
        await page.getByRole('button', { name: /PLACE LIMIT/ }).click();

        // 2. Place SELL STOP on GBPUSD at 1.2500 (Current 1.3000)
        const symbolBtn = page.locator('button').filter({ hasText: /EURUSD|GBPUSD/ }).first();
        await symbolBtn.click();
        await page.locator('button').filter({ hasText: /^GBPUSD/ }).first().click();
        await expect(symbolBtn).toContainText('GBPUSD');

        await page.getByRole('button', { name: 'SELL' }).click();
        await page.getByRole('button', { name: 'STOP', exact: true }).click();
        await page.locator('input').nth(1).fill('1.2500'); // Price
        await page.locator('input').nth(2).fill('1.2650'); // SL
        await page.getByRole('button', { name: /PLACE STOP/ }).click();

        // Verify Pending Display
        await expect(page.locator('text=BUY LIMIT')).toBeVisible();
        await expect(page.locator('text=SELL STOP')).toBeVisible();

        // 3. T=61000: EURUSD hits Low 1.0400 (Fills 1.0500). TP is 1.0700 (High 1.1000 but same candle fill prioritizes entry)
        // Actually, checkExits is called AFTER processPriceUpdate.
        // In candle T=61000, High is 1.1000. TP is 1.0700. It WILL exit.
        // Let's lower High to 1.0600 in T=61000 to keep it open.
        await page.evaluate(async () => {
            const Engine = (window as any).__ARA_ENGINE__;
            // Patch candle T=61000 to keep EURUSD open
            const data = Engine.marketEngine.data.get('EURUSD').get('1m');
            data[1].high = 1.0600;
            Engine.tick(61000);
        });

        await expect(page.getByTestId('position-row')).toHaveCount(1);
        await expect(page.getByTestId('position-row')).toContainText('EURUSD');
        await expect(page.locator('text=SELL STOP')).toBeVisible();

        // 4. T=121000: EURUSD hits High 1.0800 (Hits TP 1.0700). GBPUSD hits Low 1.2400 (Fills 1.2500).
        // For GBPUSD to not hit SL 1.2650, High must be below it. T=121000 High is 1.2800? 
        // Let's patch GBPUSD T=121000 high to 1.2550.
        await page.evaluate(async () => {
            const Engine = (window as any).__ARA_ENGINE__;
            const data = Engine.marketEngine.data.get('GBPUSD').get('1m');
            data[2].high = 1.2550;
            Engine.tick(121000);
        });

        await expect(page.getByTestId('position-row')).toHaveCount(1);
        await expect(page.getByTestId('position-row')).toContainText('GBPUSD');
        await expect(page.getByTestId('position-row')).not.toContainText('EURUSD');

        // 5. T=181000: GBPUSD hits High 1.2700 (Hits SL 1.2650).
        await page.evaluate(() => (window as any).__ARA_ENGINE__.tick(181000));
        await expect(page.getByTestId('position-row')).toHaveCount(0);

        // Final Balance Check: $10,050.00
        await expect(page.locator('span').filter({ hasText: /^Balance: \$/ })).toContainText('$10,050.00');
    });


});
