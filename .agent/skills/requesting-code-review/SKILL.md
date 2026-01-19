---
name: requesting-code-review
description: Use when completing tasks, implementing major features, or before merging to verify work meets requirements
---

# Requesting Code Review

## When to use this skill
- After completing a major feature
- Before merge to main
- When stuck (need fresh perspective)
- Before refactoring (baseline check)
- After fixing complex bug

## Workflow

### 1. Get Git Commit References
\`\`\`bash
BASE_SHA=$(git rev-parse HEAD~1)  # or origin/main
HEAD_SHA=$(git rev-parse HEAD)
\`\`\`

### 2. Prepare Review Context
Document what was implemented:
- **What:** Brief description of the change
- **Plan/Requirements:** What it should accomplish
- **Base/Head SHAs:** Commit range to review
- **Description:** Summary of the implementation

### 3. Act on Feedback
- **Critical** issues: Fix immediately
- **Important** issues: Fix before proceeding
- **Minor** issues: Note for later
- **Questionable** feedback: Push back with technical reasoning

## Instructions

### Review Checklist
Before requesting review, verify:
- [ ] All tests pass
- [ ] Code follows project patterns
- [ ] Edge cases handled
- [ ] Error handling in place
- [ ] No debug code or console.logs
- [ ] Documentation updated if needed

### Integration with Workflows

**After Major Features:**
- Request review before merge
- Address feedback
- Re-test after changes

**During Development:**
- Request review at logical checkpoints
- Catch issues before they compound

### When to Push Back
Push back when feedback:
- Breaks existing functionality
- Violates project conventions
- Lacks full context
- Is technically incorrect
- Conflicts with architectural decisions

**How to push back:**
- Use technical reasoning
- Reference working tests/code
- Ask specific clarifying questions
- Involve stakeholders if architectural

## Key Principles
- **Review Early, Review Often**: Catch issues before they cascade.
- **One Item at a Time**: Test each fix individually.
- **Technical Correctness**: Don't blindly implement suggestions.
- **Verify Against Codebase**: Check if suggestions break things.

## Example

\`\`\`
[Just completed: Add data validation function]

BASE_SHA=$(git log --oneline | head -2 | tail -1 | awk '{print $1}')
HEAD_SHA=$(git rev-parse HEAD)

Review request:
- What: Added input validation with sanitization
- Requirements: Must validate email, phone, and postal code formats
- Base: a7981ec
- Head: 3df7661
- Description: Added validateInput() with regex patterns and XSS prevention

[After review feedback]:
- Fixed: Added missing null checks (Critical)
- Fixed: Improved error messages (Important)
- Noted: Extract regex to constants (Minor - will do in refactor)
\`\`\`
