---
name: feature-development-pipeline
description: Use when starting any new feature involving multiple components, unsure of development workflow sequence, or coordinating brainstorming → planning → execution → verification stages
---

# Feature Development Pipeline

## When to use this skill
- Starting any new feature or component
- Beginning multi-step implementation work
- Unsure which skill to invoke first

## Using This Pipeline

When starting a new feature, **FIRST create task.md** with pipeline stages:

```markdown
# Feature: [Name]

## Development Pipeline

- [ ] **1. Brainstorming** - Design approved and documented
- [ ] **2. Integration Analysis** - Five Wheres answered, UI truthfulness verified
- [ ] **3. Planning** - Step-by-step plan in `docs/plans/`
- [ ] **4. Execution** - All implementation tasks complete
- [ ] **4.5 E2E Testing** (if UI feature) - E2E tests pass
- [ ] **5. Verification** - Tests pass, build succeeds, walkthrough created

## Implementation Tasks
(Add task breakdown here during planning)
```

**Mark stages as `[/]` when in-progress, `[x]` when complete.**

This prevents pipeline drift and ensures all gate conditions are met.

## The Pipeline

```
┌─────────────────┐
│  BRAINSTORMING  │  ← "What should we build?"
└────────┬────────┘
         │ Design approved
         ▼
┌─────────────────┐
│  INTEGRATION    │  ← "How does it fit the system?"
│  FIRST DESIGN   │
└────────┬────────┘
         │ Five Wheres answered
         ▼
┌─────────────────┐
│    PLANNING     │  ← "What are the exact steps?"
└────────┬────────┘
         │ Plan documented
         ▼
┌─────────────────┐
│   EXECUTING     │  ← "Build it (TDD)"
│     PLANS       │
└────────┬────────┘
         │ All tasks complete
         ▼
┌─────────────────┐
│  VERIFICATION   │  ← "Prove it works"
└─────────────────┘
```

## Stage Gates

| Stage | Skill | Gate Condition |
|-------|-------|----------------|
| 1. Brainstorming | `brainstorming` | Design approved and documented |
| 2. Integration | `integration-first-design` | Five Wheres answered, UI truthfulness verified |
| 3. Planning | `planning` | Step-by-step plan in `docs/plans/` |
| 4. Execution | `executing-plans` | All tasks in `task.md` marked complete |
| 4.5 E2E Testing* | `e2e-testing-strategies` | E2E tests pass (if UI feature) |
| 5. Verification | `verification-before-completion` | Tests pass, build succeeds, walkthrough created |

**Rule:** Do not proceed to the next stage until the gate condition is met.

**\*E2E Testing applies to:**
- Any feature with user-facing UI
- Third-party library integrations (charts, maps, video, etc.)
- User interaction workflows

**E2E Testing Pattern:**
1. Write E2E test using DOM assertions (not console logs)
2. Test library state via `page.evaluate()` for third-party integrations
3. Use visual regression for complex UI states
4. See `.agent/skills/e2e-testing-strategies` and `.agent/skills/third-party-integration`

## Quick Reference

**Skipping stages is the root cause of architectural debt.**

- Skip brainstorming → Build wrong thing
- Skip integration → Build disconnected thing (stale UI, orphaned data)
- Skip planning → Chaotic implementation
- Skip execution discipline → Untested code
- Skip verification → False completion claims

## Key Principles
- **Sequence Matters**: Each stage builds on the previous.
- **Gates Enforce Quality**: Don't rush through gates.
- **Integration is Mandatory**: The most commonly skipped stage. Never skip it.
