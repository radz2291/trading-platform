---
name: systematic-debugging
description: Use when encountering any bug, test failure, or unexpected behavior, before proposing fixes
---

# Systematic Debugging

## When to use this skill
- Test failures
- Bugs in production or development
- Unexpected behavior
- Performance problems
- Build failures
- Integration issues

## The Iron Law
```
NO FIXES WITHOUT ROOT CAUSE INVESTIGATION FIRST
```

Random fixes waste time and create new bugs. Always find the root cause first.

## Workflow

### Phase 1: Root Cause Investigation
- [ ] **Read Error Messages Carefully**: Don't skip errors. Read stack traces completely.
- [ ] **Reproduce Consistently**: Can you trigger it reliably? What are the exact steps?
- [ ] **Check Recent Changes**: What changed? Check git diff, recent commits, new dependencies.
- [ ] **Gather Evidence**: For multi-component systems, add diagnostic logging at each layer.
- [ ] **Trace Data Flow**: Where does the bad value originate? Trace backward to the source.

### Phase 2: Pattern Analysis
- [ ] **Find Working Examples**: Locate similar working code in same codebase.
- [ ] **Compare Against References**: Read reference implementations completely.
- [ ] **Identify Differences**: List every difference between working and broken.
- [ ] **Understand Dependencies**: What other components, settings, or environment does this need?

### Phase 3: Hypothesis and Testing
- [ ] **Form Single Hypothesis**: State clearly: "I think X is the root cause because Y".
- [ ] **Test Minimally**: Make the SMALLEST possible change. One variable at a time.
- [ ] **Verify Before Continuing**: Did it work? If yes → Phase 4. If no → form NEW hypothesis.
- [ ] **When You Don't Know**: Say "I don't understand X". Don't pretend to know.

### Phase 4: Implementation
- [ ] **Create Failing Test Case**: Automated test reproducing the bug (use TDD skill).
- [ ] **Implement Single Fix**: Address root cause. ONE change at a time.
- [ ] **Verify Fix**: Test passes? Other tests still pass? Issue actually resolved?
- [ ] **If Fix Doesn't Work**: Return to Phase 1. If 3+ fixes failed, question the architecture.

## Instructions

### Multi-Component Debugging
When system has multiple components (API → Service → Database), add diagnostic logging at EACH boundary:

\`\`\`typescript
// Layer 1: API Entry
console.log('=== API Request ===', { endpoint, params });

// Layer 2: Service Logic  
console.log('=== Service Processing ===', { input, config });

// Layer 3: Database Query
console.log('=== DB Query ===', { query, params });
\`\`\`

Run once to see WHERE it breaks, then investigate that specific component.

### E2E Test Debugging (Playwright)

When E2E tests fail, follow these specialized patterns:

**Don't Debug via Console Logs:**
- Console logs have race conditions with React/async rendering
- Logs may fire before listeners attach
- Not part of the test contract

**Instead, Use:**
1. **Interactive Inspector**: `await page.pause()` - step through test live
2. **Trace Recording**: Run with `--trace on`, view with `npx playwright show-trace trace.zip`
3. **Library State Queries**: `page.evaluate(() => window.chartInstance.getMarkers())`
4. **DOM Screenshots**: `await page.screenshot({ path: 'debug.png' })` at failure point
5. **Browser Console**: `page.on('console', msg => console.log(msg.text()))`

**Common E2E Failure Patterns:**
- Element not found → Check selector with `page.pause()` inspector
- Flaky tests → Check for race conditions, add explicit waits
- Library state wrong → Wait for initialization with `page.waitForFunction()`
- Visual mismatch → Use screenshot comparison instead of DOM assertions

See `.agent/skills/e2e-testing-strategies/resources/debugging-guide.md` for detailed E2E debugging patterns.

### If 3+ Fixes Failed
**STOP and question the architecture:**
- Is this pattern fundamentally sound?
- Should we refactor the architecture vs. continue fixing symptoms?
- Discuss with the user before attempting more fixes.

This is not a failed hypothesis—this is a wrong architecture.

## Red Flags - STOP and Follow Process
- "Quick fix for now, investigate later"
- "Just try changing X and see if it works"
- "Add multiple changes, run tests"
- "I don't fully understand but this might work"
- "One more fix attempt" (when already tried 2+)
- Proposing solutions before understanding the problem

## Common Rationalizations
| Excuse | Reality |
|--------|---------|
| "Issue is simple, don't need process" | Simple issues have root causes too. |
| "Emergency, no time for process" | Systematic debugging is FASTER than thrashing. |
| "Just try this first" | First fix sets the pattern. Do it right. |
| "One more fix" (after 2+ failures) | 3+ failures = architectural problem. |

## Key Principles
- **Root Cause First**: Never fix symptoms.
- **One Change at a Time**: Test each hypothesis independently.
- **Evidence Over Guesses**: Add logging, don't assume.
- **Question Architecture After 3 Failures**: Don't keep trying the same approach.
