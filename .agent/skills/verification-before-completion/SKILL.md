---
name: verification-before-completion
description: Use when about to claim work is complete, fixed, or passing, before committing or creating PRs - requires running verification commands and confirming output before making any success claims
---

# Verification Before Completion

## When to use this skill
- Before claiming tests pass
- Before saying a bug is fixed
- Before committing code
- Before creating a PR
- Before moving to the next task
- Before ANY claim of success or completion

## The Iron Law
```
NO COMPLETION CLAIMS WITHOUT FRESH VERIFICATION EVIDENCE
```

If you haven't run the verification command in THIS message, you cannot claim it passes.

## Workflow

### The Gate Function
Before claiming any status:

1. **IDENTIFY**: What command proves this claim?
2. **RUN**: Execute the FULL command (fresh, complete).
3. **READ**: Full output, check exit code, count failures.
4. **VERIFY**: Does output confirm the claim?
   - If NO: State actual status with evidence.
   - If YES: State claim WITH evidence.
5. **ONLY THEN**: Make the claim.

Skip any step = lying, not verifying.

## Instructions

### Common Verification Patterns

**Tests:**
```
✅ [Run test command] [See: 34/34 pass] "All tests pass"
❌ "Should pass now" / "Looks correct"
```

**Build:**
```
✅ [Run build] [See: exit 0] "Build passes"
❌ "Linter passed" (linter doesn't check compilation)
```

**Bug Fix:**
```
✅ Write test → Run (fail) → Fix → Run (pass) "Bug fixed, regression test added"
❌ "Code changed, assumed fixed"
```

**E2E Tests (Playwright):**
```
❌ NOT Verification:
  - Console logs showing expected behavior
  - Browser screenshots (unless visual regression test)
  - Manual testing via UI
  - "Position appeared, so test should pass"

✅ Actual Verification:
  - Run: npx playwright test [spec]
  - See: "1 passed" in output
  - Check: Exit code 0
  - Read: Full test output for errors

Tests must actually PASS, not just "look like they would pass"
```

### Red Flags - STOP
- Using "should", "probably", "seems to"
- Expressing satisfaction before verification ("Great!", "Perfect!", "Done!")
- About to commit/push/PR without verification
- Trusting partial verification
- Thinking "just this once"
- Being tired and wanting work over
- **ANY wording implying success without having run verification**

### Rationalization Prevention
| Excuse | Reality |
|--------|---------| 
| "Should work now" | RUN the verification |
|"I'm confident" | Confidence ≠ evidence |
| "Just this once" | No exceptions |
| "Linter passed" | Linter ≠ compiler |
| "I'm tired" | Exhaustion ≠ excuse |
| "Partial check is enough" | Partial proves nothing |

## Key Principles
- **Evidence Before Claims, Always**: No shortcuts.
- **Fresh Verification**: Previous runs don't count.
- **Complete Output**: Read the full output, not just exit code.
- **No Exceptions**: Never skip verification, even for "simple" changes.

## Example

❌ **Wrong:**
\`\`\`
"I've fixed the bug. The tests should pass now."
\`\`\`

✅ **Correct:**
\`\`\`
Let me verify:

$ npm test
✓ all tests passed (34/34)

All tests pass. Bug is fixed.
\`\`\`
