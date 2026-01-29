---
name: enforcing-headless-architecture
description: Audits, refactors, and enforces strict headless architecture in software projects. Use when the user mentions headless design, separating UI from logic, extracting engines, architectural refactors, or concerns about coupling between interface and core logic.
---

# Enforcing Headless Architecture

## When to use this skill
- The user is unsure whether a project is headless.
- The user wants to refactor an existing project to be headless.
- The user reports logic mixed with UI or framework code.
- The user wants reusable core logic that can run without a UI.
- The user mentions engines, state machines, backtesting logic, or human-in-the-loop systems.

## Workflow
- [ ] Perform a headless audit
- [ ] Classify architectural violations
- [ ] Define the target headless boundary
- [ ] Plan incremental refactors
- [ ] Enforce strict interfaces
- [ ] Validate headless compliance

## Instructions

### 1. Headless Audit
Analyze the project and determine whether it is:
- Headless
- Partially headless
- Not headless

Identify and list all violations. Classify each as:
- **UI responsibility leak** (logic inside UI components)
- **State ownership leak** (UI owns business state)
- **Control-flow leak** (UI controls execution flow)

Do not refactor during this step.

### 2. Violation Reporting
For each violation:
- Quote or summarize the offending pattern
- Explain why it violates headless principles
- Describe the architectural risk if left unchanged

Produce a concise audit report.

### 3. Target Architecture Definition
Define the target headless engine with:
- Zero awareness of UI or frameworks
- Deterministic execution
- Explicit state ownership
- Serializable state
- Step-based or event-driven progression

Explicitly list:
- Engine responsibilities
- Engine non-responsibilities
- Public API surface

### 4. Incremental Refactor Plan
Refactor toward headless architecture incrementally:
- No full rewrites
- One extraction at a time
- Each step must be reversible
- UI behavior must remain unchanged

For each step, specify:
- What is extracted
- Where it moves
- The new boundary created
- How correctness is verified

### 5. Boundary Enforcement
After extraction:
- Prevent UI from accessing internal engine logic
- Enforce access through explicit interfaces
- Prefer compile-time constraints where possible

Flag future scaling risks.

### 6. Headless Validation
Apply the litmus test:

> If the entire UI is deleted and replaced with a CLI, the core logic must run unchanged.

If the test fails, explain exactly why.

## Resources
- `examples/` for audit reports and refactor plans
- `scripts/` for optional static analysis or validation helpers
