---
name: version-planner
description: Transforms a "Level 3 Spec" into a series of Iterative Versions (v0.1, v0.2, etc.). Use this to create the ROADMAP before starting the PND Executor.
---

# Version Planner (The Roadmap Architect)

## When to use this skill
- AFTER `spec-generator` has created a full technical specification.
- BEFORE `pnd-executor` starts building code.
- To break a large feature into "Shippable Versions".

## The Theory
**"Gall's Law":** A complex system that works is invariably found to have evolved from a simple system that worked. A complex system designed from scratch never works.
Therefore, we do not build the Spec. We build **Version 0.1** of the Spec, then evolve it.

## ORCHESTRATION WORKFLOW
Follow these steps **in order**. You must read the specific module file for each step.

### Phase 1: Milestone Partitioning (The Strategy)
**Goal:** Slice the Final Spec into 3-5 logical "Versions".
1.  **Read:** `.agent/skills/version-planner/modules/01-partitioning.md`
2.  **Action:** Define v0.1 (Skeleton), v0.2 (Mock Interaction), v0.3 (Real Data).
3.  **Output:** Update `docs/plans/roadmap.md`.

### Phase 2: Atomic Checklisting (The Tactics)
**Goal:** Create the immediate "To-Do List" for the *Current Version* only.
1.  **Read:** `.agent/skills/version-planner/modules/02-atomic-checklist.md`
2.  **Action:** Explode the current version's requirements into tiny, testable PND tasks.
3.  **Output:** Create `docs/plans/current_iteration.md`.

### Phase 3: Complexity Guard (The Review)
**Goal:** Ensure no task is too big.
1.  **Read:** `.agent/skills/version-planner/modules/03-complexity-guard.md`
2.  **Action:** Review `current_iteration.md`. Split any task that involves *both* Logic and UI into two separate tasks.

---
**CRITICAL INSTRUCTION**: Use `view_file` on the modules to execute the logic.
