# E2E Test Debugging Guide

## Quick Diagnostic Checklist

When a test fails, check these in order:

- [ ] Is the element actually visible to the user?
- [ ] Is the test waiting for the right condition?
- [ ] Are you using a stable selector (testid, role)?
- [ ] Is the library properly initialized?
- [ ] Is there a race condition (async rendering)?
- [ ] Is localStorage/sessionStorage polluted from previous test?

---

## Common Failure Patterns

### 1. "Element not found" / "Timeout"

**Symptoms:**
```
Error: Timed out 5000ms waiting for expect(locator).toBeVisible()
```

**Likely Causes:**
- Element doesn't exist yet (async rendering)
- Wrong selector
- Element is hidden/disabled
- Previous test didn't clean up

**Debug Steps:**
```typescript
// 1. Take screenshot at failure point
await page.screenshot({ path: 'debug-failure.png', fullPage: true });

// 2. Print DOM state
const html = await page.content();
console.log(html); // Check if element exists at all

// 3. Check element state
const element = page.locator('[data-testid="my-element"]');
console.log('Visible:', await element.isVisible());
console.log('Enabled:', await element.isEnabled());
console.log('Count:', await element.count());

// 4. Try more general selector
await page.pause(); // Opens inspector
```

**Fix:**
```typescript
// ✅ Increase timeout
await expect(element).toBeVisible({ timeout: 10000 });

// ✅ Wait for prerequisite
await page.waitForSelector('[data-testid="app-loaded"]');

// ✅ Use correct selector
// Check in browser inspector what the actual attribute is
```

---

### 2. "Flaky Test" (Passes Sometimes)

**Symptoms:**
- Test passes locally, fails in CI
- Test passes when run alone, fails in suite
- Test passes on retries

**Likely Causes:**
- Race condition (async state)
- Timing assumptions (setTimeout)
- Test pollution (previous test state)
- Network/API mocking inconsistency

**Debug Steps:**
```typescript
// 1. Run test 10 times
// npx playwright test --repeat-each=10 path/to/test.spec.ts

// 2. Enable trace
// playwright.config.ts: use: { trace: 'on' }
// npx playwright show-trace trace.zip

// 3. Add verbose logging
test('flaky test', async ({ page }) => {
  page.on('console', msg => console.log('BROWSER:', msg.text()));
  page.on('pageerror', err => console.log('ERROR:', err));
  
  console.log('Step 1: Navigate');
  await page.goto('/');
  
  console.log('Step 2: Click button');
  await page.click('[data-testid="btn"]');
  
  console.log('Step 3: Wait for result');
  await expect(page.getByTestId('result')).toBeVisible();
});
```

**Fix:**
```typescript
// ✅ Remove setTimeout, use waitForFunction
await page.waitForFunction(() => {
  return (window as any).chartInstance !== undefined;
});

// ✅ Clean state between tests
test.beforeEach(async ({ page }) => {
  await page.evaluate(() => localStorage.clear());
  await page.goto('/');
});

// ✅ Wait for specific condition, not arbitrary time
await expect(page.getByTestId('loaded')).toBeVisible();
```

---

### 3. "Console Log Not Captured"

**Symptoms:**
```typescript
const logs = [];
page.on('console', msg => logs.push(msg.text()));
// logs array is empty even though code runs
```

**Likely Causes:**
- Log fires before listener attached (React async rendering)
- Log is in different context (iframe, worker)
- Log is filtered by browser (e.g., CORS errors)

**Fix:**
```typescript
// ❌ Don't test via console logs
// ✅ Test via library API or DOM

// Instead of checking for log:
await page.waitForFunction(() => {
  const chart = (window as any).chartInstance;
  return chart?.getMarkers()?.length > 0;
});
```

---

### 4. "Library State Not Updated"

**Symptoms:**
```typescript
const markers = await page.evaluate(() => 
  window.chartInstance.getMarkers()
);
// markers is empty but should have data
```

**Likely Causes:**
- Library not initialized yet
- Wrong instance reference
- Data not committed to library (batching)
- Library method called before data loaded

**Debug Steps:**
```typescript
// 1. Check if library exists
const exists = await page.evaluate(() => 
  (window as any).chartInstance !== undefined
);
console.log('Chart exists:', exists);

// 2. Check library methods
const methods = await page.evaluate(() => {
  const chart = (window as any).chartInstance;
  return chart ? Object.keys(chart) : [];
});
console.log('Available methods:', methods);

// 3. Try calling method directly
await page.evaluate(() => {
  const chart = (window as any).chartInstance;
  console.log('Markers:', chart?.getMarkers?.());
});
```

**Fix:**
```typescript
// ✅ Wait for library to initialize
await page.waitForFunction(() => {
  const chart = (window as any).chartInstance;
  return chart && typeof chart.getMarkers === 'function';
}, { timeout: 5000 });

// ✅ Then query state
const markers = await page.evaluate(() => 
  (window as any).chartInstance.getMarkers()
);
```

---

### 5. "Screenshot Doesn't Match"

**Symptoms:**
```
Error: Screenshot comparison failed: 523 pixels differ
```

**Likely Causes:**
- Font rendering differences (OS, browser version)
- Animation not finished
- Dynamic data (timestamps, random IDs)
- Window size difference

**Debug Steps:**
```bash
# View the diff
npx playwright show-report

# Update baseline if change is intentional
npx playwright test --update-snapshots
```

**Fix:**
```typescript
// ✅ Wait for animations to finish
await page.waitForTimeout(500);

// ✅ Allow pixel threshold
await expect(page).toHaveScreenshot('page.png', {
  maxDiffPixels: 100
});

// ✅ Mask dynamic content
await expect(page).toHaveScreenshot('page.png', {
  mask: [page.locator('[data-testid="timestamp"]')]
});
```

---

## Interactive Debugging Tools

### 1. Playwright Inspector
```typescript
await page.pause(); // Opens interactive debugger
```
- Step through actions
- Try selectors live
- Inspect page state

### 2. Trace Viewer
```bash
# Record trace
npx playwright test --trace on

# View trace
npx playwright show-trace trace.zip
```
- See every action
- Network requests
- Console logs
- Screenshots at each step

### 3. Debug Mode
```bash
# Run with headed browser
npx playwright test --headed --debug

# Run specific test with debugging
npx playwright test tests/my-test.spec.ts --headed --debug
```

### 4. Slow Motion
```typescript
// playwright.config.ts
export default {
  use: {
    launchOptions: {
      slowMo: 1000 // 1 second delay between actions
    }
  }
};
```

---

## CI-Specific Debugging

### Save Artifacts on Failure
```typescript
// playwright.config.ts
export default {
  use: {
    screenshot: 'only-on-failure',
    trace: 'retain-on-failure'
  }
};
```

### View CI Failures
```bash
# Download playwright-report/ from CI artifacts

# Open locally
npx playwright show-report playwright-report/
```

---

## Checklist: Before Asking for Help

- [ ] Ran test with `--headed` to see what happens
- [ ] Checked if selector is correct (page.pause inspector)
- [ ] Verified element actually exists in DOM (screenshot)
- [ ] Checked for race conditions (added explicit waits)
- [ ] Cleaned up state (beforeEach clears localStorage)
- [ ] Ran test 10 times to check for flakiness
- [ ] Captured trace file showing failure
- [ ] Checked browser console for errors (page.on('pageerror'))

---

## Quick Fixes Reference

| Problem | Quick Fix |
|---------|-----------|
| Element not found | Increase timeout, check selector |
| Flaky test | Remove setTimeout, add beforeEach cleanup |
| Console log missing | Use library API instead |
| Library state wrong | Wait for initialization |
| Screenshot mismatch | Update baseline or increase threshold |
| Test pollution | Clear localStorage in beforeEach |
| Slow test | Remove unnecessary waitForTimeout |
