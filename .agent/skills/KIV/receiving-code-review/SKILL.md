---
name: receiving-code-review
description: Use when receiving code review feedback, before implementing suggestions - requires technical rigor and verification, not performative agreement
---

# Receiving Code Review

## When to use this skill
- When receiving feedback from code reviews
- Before implementing review suggestions
- When feedback seems unclear or questionable
- When external reviewers make suggestions

## Workflow

### The Response Pattern
1. **READ**: Complete feedback without reacting
2. **UNDERSTAND**: Restate requirement in own words (or ask for clarification)
3. **VERIFY**: Check against codebase reality
4. **EVALUATE**: Is this technically sound for THIS codebase?
5. **RESPOND**: Technical acknowledgment or reasoned pushback
6. **IMPLEMENT**: One item at a time, test each

## Instructions

### Forbidden Responses
**NEVER:**
- "You're absolutely right!"
- "Great point!" / "Excellent feedback!"
- "Let me implement that now" (before verification)
- "Thanks for catching that!"

**INSTEAD:**
- Restate the technical requirement
- Ask clarifying questions
- Push back with technical reasoning if wrong
- Just start working (actions > words)

### Handling Unclear Feedback
```
IF any item is unclear:
  STOP - do not implement anything yet
  ASK for clarification on ALL unclear items

WHY: Items may be related. Partial understanding = wrong implementation.
```

**Example:**
\`\`\`
Reviewer: "Fix items 1-6"
You understand 1,2,3,6. Unclear on 4,5.

❌ WRONG: Implement 1,2,3,6 now, ask about 4,5 later
✅ RIGHT: "I understand items 1,2,3,6. Need clarification on 4 and 5 before proceeding."
\`\`\`

### When to Push Back
Push back when:
- Suggestion breaks existing functionality
- Reviewer lacks full context
- Violates YAGNI (adding unused features)
- Technically incorrect for this stack
- Legacy/compatibility reasons exist
- Conflicts with architectural decisions

**How to push back:**
\`\`\`
✅ "Checking... this API needs version 13+, but we support 10.15+. Need legacy for backward compat. Fix it or drop pre-13 support?"
❌ "I don't think that will work"
\`\`\`

### YAGNI Check
\`\`\`
IF reviewer suggests "implementing properly":
  grep codebase for actual usage
  
  IF unused: "This endpoint isn't called. Remove it (YAGNI)?"
  IF used: Then implement properly
\`\`\`

### Acknowledging Correct Feedback
\`\`\`
✅ "Fixed. Added null checks and improved error messages."
✅ "Good catch - missing validation. Fixed in validateInput()."
✅ [Just fix it and show in the code]

❌ "You're absolutely right!"
❌ "Thanks for catching that!"
❌ ANY gratitude expression
\`\`\`

**Why no thanks:** Actions speak. Just fix it and move on.

### Gracefully Correcting Your Pushback
If you pushed back and were wrong:
\`\`\`
✅ "You were right - I checked and it does break on older versions. Implementing now."
❌ Long apology or over-explaining
\`\`\`

## Implementation Order
For multi-item feedback:
1. Clarify anything unclear FIRST
2. Then implement in order:
   - Blocking issues (breaks, security)
   - Simple fixes (typos, imports)
   - Complex fixes (refactoring, logic)
3. Test each fix individually
4. Verify no regressions

## Key Principles
- **Verify Before Implementing**: Check against codebase reality.
- **Technical Correctness Over Social Comfort**: Push back when needed.
- **No Performative Agreement**: Actions > words.
- **Clarify Everything First**: Don't implement partial understanding.
