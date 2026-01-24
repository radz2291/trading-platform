---
name: refactoring-pipeline
description: Use when fixing tech debt, refactoring existing code, or addressing architectural problems identified in reviews. Orchestrates diagnosis → design → execution → verification for improving existing systems.
---

# Refactoring Pipeline

## When to use this skill
- Fixing tech debt or architectural problems
- Refactoring existing code that's poorly designed
- Implementing recommendations from architectural review
- User says "this code is broken/bad" vs. "let's build something new"
- After identifying systemic issues in code review

## When NOT to use this skill
- Building new features (use `feature-development-pipeline`)
- Fixing isolated bugs (use `systematic-debugging` + `test-driven-development`)
- Quick extractions (just do it with TDD)

## Using This Pipeline

When starting a refactoring effort, **FIRST create task.md** with pipeline stages:

```markdown
# Refactor: [Name]

## Refactoring Pipeline

- [ ] **1. Diagnosis** - Root cause documented in `docs/architectural-reviews/`
- [ ] **2. Design** - Fix plan in `docs/plans/`
- [ ] **3. Execution** - All refactoring tasks complete, tests pass
- [ ] **4. Verification** - Original problem resolved, no regressions

## Refactoring Tasks
(Add task breakdown here during planning)
```

**Mark stages as `[/]` when in-progress, `[x]` when complete.**

This prevents skipping diagnosis and ensures systematic execution.

---

## The Pipeline

```
┌─────────────────┐
│   DIAGNOSIS     │  ← "What's actually wrong?"
│ (Arch Review)   │
└────────┬────────┘
         │ Root cause documented
         ▼
┌─────────────────┐
│     DESIGN      │  ← "How should we fix it?"
│ (Integration +  │
│   Planning)     │
└────────┬────────┘
         │ Fix plan approved
         ▼
┌─────────────────┐
│   EXECUTION     │  ← "Fix it (TDD)"
│ (Execute Plans) │
└────────┬────────┘
         │ All changes complete
         ▼
┌─────────────────┐
│  VERIFICATION   │  ← "Prove it's fixed"
└─────────────────┘
```

---

## Stage Gates

| Stage | Skill | Gate Condition |
|-------|-------|----------------|
| 1. Diagnosis | `architectural-review` | Root cause documented in `docs/architectural-reviews/NNN-topic.md` |
| 2. Design | `integration-first-design` (if data flow) + `planning` | Fix plan in `docs/plans/YYYY-MM-DD-topic.md` |
| 3. Execution | `executing-plans` + `test-driven-development` | All tasks in `task.md` complete, tests pass |
| 4. Verification | `verification-before-completion` | Original problem resolved, no regressions |

**Rule:** Do not proceed to the next stage until the gate condition is met.

---

## Key Differences: Feature vs. Refactoring

### Feature Development Pipeline
- **Starts with:** Brainstorming ("What should we build?")
- **Creates:** NEW functionality
- **Use when:** Adding features, new components
- **Skill:** `feature-development-pipeline`

### Refactoring Pipeline (This Skill)
- **Starts with:** Diagnosis ("What's wrong with existing code?")
- **Improves:** EXISTING code
- **Use when:** Fixing tech debt, refactoring, architectural problems
- **Skill:** `refactoring-pipeline`

---

## When to Skip Diagnosis

Only skip `architectural-review` if ALL of these are true:
- [ ] Problem is already well-understood and documented
- [ ] Simple, isolated refactor (e.g., extract helper function)
- [ ] No systemic architectural issues
- [ ] Change affects <3 files

**Otherwise, ALWAYS start with diagnosis.**

Skipping diagnosis leads to:
- Fixing symptoms instead of root causes
- Creating new problems while "fixing" old ones
- Incomplete understanding of scope

---

## Stage Details

### Stage 1: Diagnosis (Architectural Review)

**Goal:** Understand what's wrong and why

**Required Skill:** `architectural-review`

**Deliverable:** `docs/architectural-reviews/NNN-topic.md`

**What to document:**
- Root cause of the problem
- Architectural decisions that led to this
- Scope of impact (what files/components affected)
- Recommendations for fixing (high-level)

**Don't skip to fixes!** Resist the urge to start coding.

---

### Stage 2: Design (Integration + Planning)

**Goal:** Design the fix with system coherence in mind

**Skills:**
- `integration-first-design` (if data flow or state management issues)
- `planning` (always)

**Deliverable:** `docs/plans/YYYY-MM-DD-fix-topic.md`

**What to plan:**
1. Files to modify
2. Order of changes (dependencies first)
3. Tests to add/update
4. Verification strategy

**Integration check:**
- Where does data flow?
- What components observe this state?
- Will UI stay truthful after changes?

---

### Stage 3: Execution (Execute Plans + TDD)

**Goal:** Implement the fix systematically

**Skills:**
- `executing-plans` (orchestration)
- `test-driven-development` (implementation discipline)
- `third-party-integration` (if refactoring library code)

**Deliverable:** Updated codebase with passing tests

**Discipline:**
- RED-GREEN-REFACTOR for every change
- One task at a time from `task.md`
- Commit after each completed task
- Keep tests passing throughout

---

### Stage 4: Verification (Prove It's Fixed)

**Goal:** Confirm the original problem is resolved

**Required Skill:** `verification-before-completion`

**Checklist:**
- [ ] Run all tests (unit, integration, E2E)
- [ ] Original problem no longer occurs
- [ ] No regressions introduced
- [ ] Performance hasn't degraded
- [ ] Documentation updated

**Create walkthrough:**
- Document what was fixed
- Show before/after comparison
- Include test evidence
- Link to architectural review and plan

---

## Quick Decision Guide

```
What's the situation?
├─ "Add new feature" → feature-development-pipeline
├─ "Fix isolated bug" → systematic-debugging + test-driven-development
├─ "Code is badly designed" → refactoring-pipeline (this skill)
├─ "Tech debt in X" → refactoring-pipeline (this skill)
└─ "Architectural problems" → refactoring-pipeline (this skill)
```

---

## Common Anti-Patterns

### ❌ Skip Diagnosis, Jump to Code
**Symptom:** "I already know what's wrong, let's just fix it"

**Problem:** You fix symptoms, not root causes. New bugs emerge.

**Fix:** Force yourself through `architectural-review` first.

---

### ❌ Mix Feature + Refactor
**Symptom:** "While adding feature X, let's also refactor Y"

**Problem:** Scope creep, hard to verify, risky changes.

**Fix:** Separate into two efforts:
1. Refactor Y (refactoring-pipeline)
2. Add feature X (feature-development-pipeline)

---

### ❌ "Cowboy Refactoring"
**Symptom:** Large refactors without tests or plan

**Problem:** Breaks things, creates new tech debt, hard to review.

**Fix:** Follow the pipeline. Always TDD. Always plan.

---

## Integration with Other Skills

**After completing refactoring:**
- `requesting-code-review` - Get feedback before merging
- `meta-learning-capture` - If refactoring revealed patterns worth capturing

**If refactoring reveals deeper issues:**
- Return to `architectural-review` with new findings
- May need to split into multiple refactoring efforts

---

## Key Principles

- **Diagnosis Before Prescription**: Understand the full scope before fixing
- **Systematic Execution**: No cowboy refactoring, always use TDD
- **Verify Root Cause Fixed**: Don't just make tests pass, fix the actual problem
- **Integration Awareness**: Refactors affect data flow, verify UI truthfulness

---

## Example Flow

**Scenario:** "Our chart doesn't update when positions change"

1. **Diagnosis** (architectural-review):
   - Document: "Sticky Chart problem - chart doesn't observe portfolio state"
   - Root cause: Chart initialized once, doesn't subscribe to updates
   - Save to: `docs/architectural-reviews/003-sticky-chart.md`

2. **Design** (integration-first-design + planning):
   - Plan: Subscribe chart to portfolio context
   - Files: `TradingViewChart.tsx`, `PortfolioContext.tsx`
   - Tests: E2E test verifying chart updates on position close
   - Save to: `docs/plans/2026-01-23-fix-sticky-chart.md`

3. **Execution** (executing-plans + test-driven-development):
   - Write failing E2E test
   - Add `useEffect` to subscribe to portfolio changes
   - Update chart when data changes
   - All tests pass

4. **Verification** (verification-before-completion):
   - Run E2E tests: ✅ Pass
   - Manual test: Chart updates correctly
   - No regressions: Other tests still pass
   - Create walkthrough with before/after screenshots
