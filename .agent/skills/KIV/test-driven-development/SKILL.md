---
name: test-driven-development
description: Use when implementing any feature or bugfix, before writing implementation code
---

# Test-Driven Development (TDD)

## When to use this skill
- Implementing new features
- Fixing bugs
- Refactoring existing code
- Adding new behavior to existing components

## The Iron Law
```
NO PRODUCTION CODE WITHOUT A FAILING TEST FIRST
```

If you write code before the test, delete it and start over. No exceptions.

## Workflow
1. **RED - Write Failing Test**
   - [ ] Write one minimal test showing what should happen.
   - [ ] Test one specific behavior.
   - [ ] Use clear, descriptive test name.

2. **Verify RED - Watch It Fail**
   - [ ] Run the test.
   - [ ] Confirm it fails (not errors) with expected message.
   - [ ] Verify failure is because feature is missing, not typos.

3. **GREEN - Minimal Code**
   - [ ] Write simplest code to make test pass.
   - [ ] Don't add extra features or "improvements".
   - [ ] Just enough to turn the test green.

4. **Verify GREEN - Watch It Pass**
   - [ ] Run the test again.
   - [ ] Confirm it passes.
   - [ ] Verify other tests still pass.

5. **REFACTOR - Clean Up**
   - [ ] Remove duplication.
   - [ ] Improve names.
   - [ ] Extract helpers if needed.
   - [ ] Keep tests green throughout.

6. **Repeat** for next feature.

## E2E Tests (Playwright)

E2E tests follow the same RED-GREEN-REFACTOR cycle but with specific patterns:

**Test Strategy:**
- **DOM assertions** over console logs (stable, reflects UX)
- **Library API queries** for third-party integrations (`page.evaluate()`)
- **Visual regression** for complex UI states (screenshot comparison)

**Common E2E TDD Pattern:**
```typescript
// RED - Write failing E2E test
test('should render chart markers', async ({ page }) => {
  await page.click('[data-testid="trade-btn-buy"]');
  
  const hasMarkers = await page.waitForFunction(() => {
    return (window as any).chartInstance?.getMarkers()?.length > 0;
  });
  expect(hasMarkers).toBeTruthy(); // FAILS
});

// GREEN - Implement feature
// Add marker rendering logic in component

// REFACTOR - Clean up
// Extract helper functions, improve naming
```

See `.agent/skills/e2e-testing-strategies` for E2E-specific TDD patterns and testing strategies.

## Instructions

### Good Tests
- **Minimal**: One thing. If you see "and" in the name, split it.
- **Clear**: Test name describes the behavior.
- **Shows Intent**: Demonstrates desired API, not obscure implementation.

### Example: Bug Fix
**Bug:** Empty email accepted

**RED**
\`\`\`typescript
test('rejects empty email', async () => {
  const result = await submitForm({ email: '' });
  expect(result.error).toBe('Email required');
});
\`\`\`

**Verify RED**
\`\`\`bash
$ npm test
FAIL: expected 'Email required', got undefined
\`\`\`

**GREEN**
\`\`\`typescript
function submitForm(data: FormData) {
  if (!data.email?.trim()) {
    return { error: 'Email required' };
  }
  // ...
}
\`\`\`

**Verify GREEN**
\`\`\`bash
$ npm test
PASS
\`\`\`

### Red Flags - STOP and Start Over
- Code written before test
- Test passes immediately (means you're testing existing behavior)
- Can't explain why test failed
- Thinking "skip TDD just this once"
- "I already manually tested it"
- "Tests after achieve the same purpose"
- "Keep as reference" (delete means delete)

### Common Rationalizations
| Excuse | Reality |
|--------|---------|
| "Too simple to test" | Simple code breaks. Test takes 30 seconds. |
| "I'll test after" | Tests passing immediately prove nothing. |
| "Deleting X hours is wasteful" | Sunk cost fallacy. Unverified code is technical debt. |
| "Manual test faster" | Manual doesn't prove edge cases. You'll re-test every change. |
| "TDD will slow me down" | TDD is faster than debugging. |

## Key Principles
- **Test First, Always**: No code without a failing test.
- **Watch It Fail**: Proves the test actually catches the bug.
- **Minimal Implementation**: Don't over-engineer.
- **Delete Code Written Before Tests**: No exceptions.
