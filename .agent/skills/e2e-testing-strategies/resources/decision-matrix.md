# E2E Testing Decision Matrix - Quick Reference

## Test Strategy Selection

| What You're Testing | Use This Method | Why? | Example Code |
|---------------------|-----------------|------|--------------|
| **User can see it** | DOM assertion | Stable, reflects UX | `expect(button).toBeVisible()` |
| **Data in UI** | DOM + data-testid | Reliable selector | `getByTestId('position-row')` |
| **Library state** | Browser API | Direct contract | `page.evaluate(() => chart.getMarkers())` |
| **Visual appearance** | Screenshot | Actual pixels | `expect(page).toHaveScreenshot()` |
| **API call** | Route intercept | Actual HTTP | `page.route('**/api/*', ...)` |
| **File created** | fs.existsSync | Actual output | `existsSync('export.csv')` |

## What to AVOID

| ❌ Method | Why It's Bad | ✅ Use Instead |
|-----------|--------------|----------------|
| Console logs | Race conditions | `page.waitForFunction()` + API |
| setTimeout | Flaky timing | `expect().toBeVisible({ timeout })` |
| CSS classes | Breaks on refactor | `getByRole()`, `getByTestId()` |
| Internal state | Implementation detail | User-facing behavior |

## Locator Priority (Most → Least Stable)

1. **Role-based**: `page.getByRole('button', { name: 'Buy' })`
2. **Test ID**: `page.getByTestId('trade-btn-buy')`
3. **Text**: `page.getByText('Open Positions')`  
4. **CSS** (avoid): `page.locator('.btn-primary')`

## Quick Decision Flowchart

```
What are you testing?
├─ Visible to user? → DOM assertion (getByRole, getByTestId)
├─ Library internal? → page.evaluate() + library API
├─ Looks correct? → Screenshot comparison
├─ Network call? → Route interception
└─ File output? → fs.existsSync
```

## Common Patterns

### Wait for Element
```typescript
// ✅ Auto-waits
await expect(page.getByTestId('element')).toBeVisible({ timeout: 5000 });
```

### Wait for Library State
```typescript
// ✅ Wait for library API to return true condition
await page.waitForFunction(() => {
  return (window as any).chartInstance?.getMarkers()?.length > 0;
}, { timeout: 5000 });
```

### Visual Regression
```typescript
// ✅ Screenshot proves visual state
await expect(page).toHaveScreenshot('page.png', { maxDiffPixels: 100 });
```

### Network Mocking
```typescript
// ✅ Mock external API
await page.route('**/api/orders', route => {
  route.fulfill({ status: 200, body: JSON.stringify({ success: true }) });
});
```

## Debug When Tests Fail

```typescript
// Interactive debugging
await page.pause();

// Trace for CI
// playwright.config.ts: use: { trace: 'on-first-retry' }

// Screenshot on failure
test.afterEach(async ({ page }, testInfo) => {
  if (testInfo.status !== 'passed') {
    await page.screenshot({ path: `failure-${testInfo.title}.png` });
  }
});
```

## Key Principles

1. **Test the contract**, not the implementation
2. **Use auto-waiting**, avoid manual timeouts
3. **DOM over logs**, always
4. **Screenshot for visual** features
5. **One test, one concern**
