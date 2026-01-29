---
name: e2e-testing-strategies
description: Playwright-focused E2E testing framework with decision matrices for test strategy selection, async patterns, and visual regression. Use when writing E2E tests, debugging test failures, or choosing between DOM assertions vs logs vs screenshots.
---

# E2E Testing Strategies (Playwright)

## When to use this skill
- Writing new E2E tests for UI features
- Debugging flaky or failing E2E tests
- Choosing between testing approaches (DOM vs. logs vs. API)
- Testing third-party library integrations (charts, maps, etc.)
- Implementing visual regression testing

## Core Testing Philosophy

> **Test the CONTRACT, not the IMPLEMENTATION**
> 
> Prefer: User-facing behavior, DOM state, API responses
> Avoid: Console logs, implementation details, timing assumptions

---

## Test Strategy Decision Matrix

Use this matrix to choose the right testing approach:

| What You're Testing | Best Method | Why? | Example |
|---------------------|-------------|------|---------|
| **User Interaction** | DOM assertions | Stable, reflects UX | `expect(button).toBeVisible()` |
| **Data Display** | DOM + data-testid | Reliable selector | `getByTestId('position-row')` |
| **Library State** | Browser API query | Direct contract | `page.evaluate(() => chart.getMarkers())` |
| **Visual Appearance** | Screenshot comparison | Actual pixels | `expect(page).toHaveScreenshot()` |
| **Network Requests** | Route interception | Actual HTTP | `page.route('**/api/*', ...)` |
| **File System** | fs.existsSync | Actual output | `existsSync('export.csv')` |

### Anti-Patterns (What to Avoid)

| Method | Why It's Bad | Better Alternative |
|--------|--------------|-------------------|
| **Console logs** | Race conditions, not contract | `page.waitForFunction()` + API query |
| **setTimeout** | Flaky, non-deterministic | `expect().toBeVisible({ timeout })` |
| **CSS selectors** | Fragile, breaks on refactor | `getByRole()`, `getByTestId()` |
| **Implementation details** | Couples test to code | Test user-facing behavior |

---

## Async Handling Patterns

### Pattern 1: Auto-Waiting (Preferred)
Playwright auto-waits for elements. No manual waits needed.

```typescript
// ✅ Auto-waits for visible + enabled
await page.click('[data-testid="buy-btn"]');

// ✅ Auto-waits for element to appear
await expect(page.locator('[data-testid="position-row"]'))
  .toBeVisible({ timeout: 5000 });
```

### Pattern 2: Wait for Specific State
```typescript
// ✅ Wait for specific condition
await page.waitForSelector('[data-testid="chart-loaded"]');

// ✅ Wait for count
await expect(page.locator('[data-testid^="position-row-"]'))
  .toHaveCount(3);
```

### Pattern 3: Poll for Dynamic State
```typescript
// ✅ Poll with expect.poll (Playwright >= 1.35)
await expect.poll(async () => {
  return await page.locator('[data-testid="position-row"]').count();
}, {
  timeout: 10000,
  intervals: [500, 1000]
}).toBeGreaterThan(0);
```

### Pattern 4: Browser Context Queries (Library State)
**Best for testing third-party libraries (charts, maps, etc.)**

```typescript
// ✅ Query library state directly in browser
const markerCount = await page.waitForFunction(() => {
  const chart = (window as any).chartInstance;
  return chart?.getMarkers()?.length > 0;
}, { timeout: 5000 });

// Extract value
const markers = await page.evaluate(() => {
  const chart = (window as any).chartInstance;
  return chart.getMarkers();
});
expect(markers).toHaveLength(3);
```

### ❌ Anti-Pattern: Console Log Verification
```typescript
// ❌ AVOID - Race conditions, not part of contract
const logs: string[] = [];
page.on('console', msg => logs.push(msg.text()));

await page.click('[data-testid="buy-btn"]');

// This is FLAKY!
expect(logs).toContain('[Chart] Created price line');
```

---

## Playwright Locator Best Practices

### Priority Order (Most → Least Stable)

1. **Role-based** (Semantic, accessible)
   ```typescript
   page.getByRole('button', { name: 'Buy' })
   page.getByRole('heading', { level: 1 })
   ```

2. **Test ID** (Explicit testing hooks)
   ```typescript
   page.getByTestId('trade-btn-buy')
   page.getByTestId('position-row-123')
   ```

3. **Text content** (User-facing)
   ```typescript
   page.getByText('Open Positions')
   page.getByLabel('Volume')
   ```

4. **CSS selectors** (Last resort, fragile)
   ```typescript
   // ❌ Avoid if possible
   page.locator('.btn-primary:nth-child(2)')
   ```

### Locator Chaining
```typescript
// ✅ Build complex locators
const positionRow = page.getByTestId('position-row-123');
const closeBtn = positionRow.getByRole('button', { name: 'Close' });
await closeBtn.click();
```

---

## Visual Regression Testing

### When to Use Screenshots
- Visual features (charts, graphs, layouts)
- Cross-browser rendering differences
- CSS/styling changes
- Complex UI states that are hard to assert via DOM

### Basic Screenshot Test
```typescript
test('chart renders correctly with position lines', async ({ page }) => {
  await page.goto('/trading-chart');
  
  // Wait for chart to load
  await page.waitForSelector('[data-testid="chart-container"]');
  
  // Take screenshot
  await expect(page).toHaveScreenshot('chart-with-position.png', {
    maxDiffPixels: 100  // Allow minor rendering differences
  });
});
```

### Element-Specific Screenshots
```typescript
// Screenshot a specific element
const chart = page.locator('[data-testid="chart-container"]');
await expect(chart).toHaveScreenshot('chart-only.png');
```

### Update Snapshots
```bash
# Update baseline screenshots
npx playwright test --update-snapshots
```

---

## Test Isolation & Setup

### Clean State Between Tests
```typescript
test.beforeEach(async ({ page }) => {
  // Clear storage
  await page.evaluate(() => {
    localStorage.clear();
    sessionStorage.clear();
  });
  
  // Set E2E flag if needed
  await page.evaluate(() => {
    (window as any).IS_E2E = true;
  });
  
  // Navigate fresh
  await page.goto('/');
});
```

### Shared Setup with Fixtures
```typescript
// tests/fixtures.ts
import { test as base } from '@playwright/test';

type Fixtures = {
  authenticatedPage: Page;
};

export const test = base.extend<Fixtures>({
  authenticatedPage: async ({ page }, use) => {
    // Setup
    await page.goto('/login');
    await page.fill('[name="username"]', 'test-user');
    await page.click('[type="submit"]');
    
    // Use
    await use(page);
    
    // Teardown (if needed)
  }
});
```

---

## Debugging Failed Tests

### Interactive Debugging
```typescript
// Pause test execution
await page.pause();  // Opens Playwright Inspector
```

### Trace Recording (for CI)
```typescript
// playwright.config.ts
export default {
  use: {
    trace: 'on-first-retry',  // Record on retry
  }
};

// View trace
// npx playwright show-trace trace.zip
```

### Screenshot on Failure
```typescript
test.afterEach(async ({ page }, testInfo) => {
  if (testInfo.status !== 'passed') {
    await page.screenshot({ 
      path: `test-results/failure-${testInfo.title}.png`,
      fullPage: true
    });
  }
});
```

### Debug Logging
```typescript
// Enable verbose logging
test('debug test', async ({ page }) => {
  page.on('console', msg => console.log('BROWSER:', msg.text()));
  page.on('pageerror', err => console.log('ERROR:', err));
  
  await page.goto('/');
});
```

---

## Real-World Example: Chart Testing

### ❌ Bad (Console Log Verification)
```typescript
test('BAD - flaky console log test', async ({ page }) => {
  const logs: string[] = [];
  page.on('console', msg => logs.push(msg.text()));
  
  await page.click('[data-testid="trade-btn-buy"]');
  
  // RACE CONDITION: Log may fire before listener attached
  await expect.poll(() => 
    logs.some(l => l.includes('[Chart] Created price line'))
  ).toBeTruthy();
});
```

### ✅ Good (Browser API Query)
```typescript
test('GOOD - stable library state test', async ({ page }) => {
  await page.goto('/trading-chart');
  
  // Create position
  await page.click('[data-testid="trade-btn-buy"]');
  
  // Wait for position to appear in UI
  await expect(page.getByTestId('position-row-1')).toBeVisible();
  
  // Verify chart state via library API
  const hasMarkers = await page.evaluate(() => {
    const chart = (window as any).chartInstance;
    return chart?.getMarkers()?.length > 0;
  });
  
  expect(hasMarkers).toBe(true);
});
```

### ✅ Best (Visual Regression)
```typescript
test('BEST - visual proof', async ({ page }) => {
  await page.goto('/trading-chart');
  await page.click('[data-testid="trade-btn-buy"]');
  
  // Wait for chart to stabilize
  await page.waitForTimeout(500); // Short wait for animations
  
  // Screenshot proves lines/markers exist
  await expect(page.locator('[data-testid="chart-container"]'))
    .toHaveScreenshot('chart-with-position-lines.png');
});
```

---

## Network Testing Patterns

### Mock API Responses
```typescript
test('handles API error gracefully', async ({ page }) => {
  // Intercept and mock
  await page.route('**/api/orders', route => {
    route.fulfill({
      status: 500,
      body: JSON.stringify({ error: 'Server error' })
    });
  });
  
  await page.goto('/');
  await page.click('[data-testid="trade-btn-buy"]');
  
  // Verify error handling
  await expect(page.getByText('Order Failed')).toBeVisible();
});
```

### Verify Request Payload
```typescript
test('sends correct order payload', async ({ page }) => {
  let requestBody: any;
  
  await page.route('**/api/orders', route => {
    requestBody = route.request().postDataJSON();
    route.continue();
  });
  
  await page.fill('[data-testid="volume-input"]', '0.5');
  await page.click('[data-testid="trade-btn-buy"]');
  
  expect(requestBody).toMatchObject({
    symbol: 'EURUSD',
    volume: 0.5,
    direction: 'BUY'
  });
});
```

---

## Resources

- [Decision Matrix](resources/decision-matrix.md) - Quick reference
- [Debugging Guide](resources/debugging-guide.md) - Troubleshooting
- [DOM Assertions Examples](examples/dom-assertions.spec.ts) - Best practices
- [Anti-Patterns](examples/anti-patterns.spec.ts) - What to avoid
- [Refactored Chart Test](examples/chart-visuals-refactored.spec.ts) - Real fix

## Common Gotchas

1. **Race Conditions**: Console logs fire before listeners attach → Use `page.waitForFunction()`
2. **Stale Elements**: Re-query DOM after page changes → Use Playwright's auto-waiting
3. **Timeouts**: Default 30s may be too short for slow operations → Set explicit `timeout` option
4. **Flaky Selectors**: CSS classes change often → Use `data-testid` or semantic locators
5. **Implementation Testing**: Testing internals breaks on refactor → Test user-facing behavior

---

## Quick Decision Guide

```
Need to test...
├─ User can see it? → DOM assertion (getByRole, getByTestId)
├─ Library internal state? → page.evaluate() + API query
├─ Visual appearance? → Screenshot comparison
├─ Network call? → Route interception
└─ File output? → fs.existsSync
```

**Never test via:** Console logs, setTimeout, implementation details
