---
name: planning
description: Creates comprehensive implementation plans before touching code. Use when you have a spec or requirements for a multi-step task.
---

# Writing Implementation Plans

## When to use this skill
- After brainstorming and design approval.
- Before implementing any multi-step feature or system.
- When you need a detailed roadmap for complex code changes.

## Workflow
1.  **Analyze the Spec**: Review the approved design document.
2.  **Break Down Into Tasks**: Create bite-sized tasks (2-5 minutes each).
3.  **Document the Plan**: Save to `docs/plans/YYYY-MM-DD-<feature-name>.md`.
4.  **Commit the Plan**: Commit the plan document to git.

## Instructions

### 1. Bite-Sized Task Granularity
Each step should be one action taking 2-5 minutes:
- "Write the failing test" - step
- "Run it to make sure it fails" - step
- "Implement the minimal code to make the test pass" - step
- "Run the tests and make sure they pass" - step
- "Commit" - step

### 2. Plan Document Header
Every plan MUST start with this header:

```markdown
# [Feature Name] Implementation Plan

**Goal:** [One sentence describing what this builds]

**Architecture:** [2-3 sentences about approach]

**Tech Stack:** [Key technologies/libraries]

---
```

### 3. Task Structure Template
For each task, provide:

```markdown
### Task N: [Component Name]

**Files:**
- Create: `exact/path/to/file.tsx`
- Modify: `exact/path/to/existing.ts:123-145`
- Test: `tests/exact/path/to/test.ts`

**Step 1: Write the failing test**

\`\`\`typescript
test('specific behavior', () => {
    const result = function(input);
    expect(result).toBe(expected);
});
\`\`\`

**Step 2: Run test to verify it fails**

Run: `npm test -- path/test.ts`
Expected: FAIL with "function not defined"

**Step 3: Write minimal implementation**

\`\`\`typescript
export function function(input: InputType): ReturnType {
    return expected;
}
\`\`\`

**Step 4: Run test to verify it passes**

Run: `npm test -- path/test.ts`
Expected: PASS

**Step 5: Commit**

\`\`\`bash
git add tests/path/test.ts src/path/file.ts
git commit -m "feat: add specific feature"
\`\`\`
```

### 4. Key Principles
- **Exact file paths always**: Never use placeholders like "path/to/file".
- **Complete code in plan**: Don't write "add validation"—show the exact code.
- **Exact commands with expected output**: Specify what the user should run and what they should see.
- **DRY, YAGNI, TDD**: Enforce these principles ruthlessly.
- **Frequent commits**: One logical change per commit.

### 5. Execution Handoff
After saving the plan, ask the user:

> "Plan complete and saved to `docs/plans/<filename>.md`. Ready to execute this plan step-by-step?"

## Resources
- Example plans should be stored in `examples/` if this skill is used frequently.
