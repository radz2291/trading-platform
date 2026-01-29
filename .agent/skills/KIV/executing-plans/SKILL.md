---
name: executing-plans
description: Use when you have a written implementation plan to execute with review checkpoints
---

# Executing Plans

## When to use this skill
- When you have a written implementation plan in `docs/plans/`
- After brainstorming and planning are complete
- When implementing multi-step features systematically

## Workflow

### Step 1: Load and Review Plan
- [ ] Read the plan file from `docs/plans/YYYY-MM-DD-<feature-name>.md`
- [ ] Review critically - identify any questions or concerns
- [ ] If concerns: Raise them with the user before starting
- [ ] If no concerns: Create or update `task.md` with task list and proceed

### Step 2: Set Task Boundary
- [ ] Call `task_boundary` with appropriate TaskName and Mode (EXECUTION)
- [ ] Update TaskStatus to describe what you're about to do
- [ ] Set PredictedTaskSize based on complexity

### Step 3: Execute Batch
**Default: First 3 tasks**

For each task:
- [ ] Mark task as `[/]` in-progress in `task.md`
- [ ] Follow each step exactly (plan has bite-sized steps)
- [ ] Run verifications as specified
- [ ] Update task boundary with progress
- [ ] Mark task as `[x]` completed in `task.md`

### Step 4: Report
When batch complete:
- [ ] Update TaskSummary with what was implemented
- [ ] Show verification output
- [ ] Use `notify_user` to request feedback

### Step 5: Continue
Based on feedback:
- [ ] Apply changes if needed
- [ ] Update task boundary for next batch
- [ ] Execute next batch
- [ ] Repeat until complete

### Step 6: Complete
After all tasks verified:
- [ ] Run full test suite
- [ ] Verify all requirements met
- [ ] Commit all changes
- [ ] Create `walkthrough.md` documenting the work
- [ ] Report completion to user

## Instructions

### When to Stop and Ask
**STOP executing immediately when:**
- Hit a blocker mid-batch (missing dependency, test fails unexpectedly)
- Plan has critical gaps preventing starting
- You don't understand an instruction
- Verification fails repeatedly

**Ask for clarification rather than guessing.**

### Batch Size Guidelines
- **Default**: 3 tasks per batch
- **Complex tasks**: 2 tasks per batch
- **Simple tasks**: 4-5 tasks per batch
- **Always stop** at logical checkpoints for review

### Following the Plan
- **Follow steps exactly**: Don't skip or reorder
- **Don't skip verifications**: Each verification proves the step worked
- **Reference skills when plan says to**: Use TDD, debugging skills as specified
- **One change at a time**: Don't bundle multiple tasks

### Reporting Between Batches
\`\`\`
[Update task.md]
- [x] Task 1: Added validation function
- [x] Task 2: Integrated with form handler
- [x] Task 3: Added error UI component
- [/] Task 4: Add tests for validation

[Update TaskSummary]
"Completed Tasks 1-3: validation function, form integration, and error UI. All tests passing (8/8)."

[Call notify_user]
"Batch 1 complete. Ready for feedback before proceeding to Task 4."
\`\`\`

### Antigravity Integration
**Use task boundaries effectively:**
- Start with `task_boundary` when beginning execution
- Update TaskSummary after each batch
- Update TaskStatus before starting next actions
- Use `notify_user` for review checkpoints

**Update task.md consistently:**
- `[ ]` for pending tasks
- `[/]` for in-progress tasks
- `[x]` for completed tasks

### When to Revisit Earlier Steps
**Return to Review (Step 1) when:**
- User updates the plan based on your feedback
- Fundamental approach needs rethinking
- You discover the plan has critical gaps

**Don't force through blockers** - stop and ask.

## Key Principles
- **Review Plan Critically First**: Identify issues before starting.
- **Follow Plan Exactly**: Don't improvise or skip steps.
- **Batch with Checkpoints**: Enable review before too much work accumulates.
- **Stop When Blocked**: Don't guess - ask for help.

## Example

\`\`\`
[Load plan from docs/plans/2026-01-19-data-validation.md]

Plan review:
- 12 tasks total
- Uses TDD pattern (good)
- Requires new dependency 'zod' (noted)
- Clear verification steps

No concerns. Creating task.md and starting execution.

[Call task_boundary]
TaskName: "Implementing Data Validation"
Mode: EXECUTION
TaskSummary: "Reviewed plan. Starting Batch 1 (Tasks 1-3)."
TaskStatus: "Installing dependencies and setting up validation framework"
PredictedTaskSize: 12

[After 3 tasks, update task.md]
- [x] Task 1: Install zod dependency
- [x] Task 2: Write failing validation tests (3 tests failing as expected)
- [x] Task 3: Implement email validator (3 tests passing)
- [ ] Task 4: Implement phone validator
...

[Update task_boundary]
TaskSummary: "Completed Batch 1 (Tasks 1-3): zod installed, email validation with TDD. All tests passing (45/45)."

[Call notify_user]
"Batch 1 complete. Ready for feedback before proceeding to phone validation."
\`\`\`
