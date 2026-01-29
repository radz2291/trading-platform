---
name: spec-generator
description: Transforms vague user requests into rigorous, "Level 3" technical specifications using a multi-module Universal Design-as-Code framework. Use this BEFORE writing code.
---

# Spec Generator (Level 3 Prompt Creator)

## When to use this skill
- When the user gives a "Level 1" or "Level 2" request.
- When you need to translate a non-technical user's idea into strict engineering instructions.
- Before triggering the `feature-development-pipeline` or `planning` skills.

## The Theory
We follow the **Universal Design-as-Code Methodology**, breaking the specification process into 5 distinct phases to ensure Clarity, Verifiability, and Completeness.

## ORCHESTRATION WORKFLOW
Follow these steps **in order**. You must read the specific module file for each step to understand the specific instructions and mental model required.

### Phase 1: Context & Gap Analysis
**Goal:** Understand what is missing.
1.  **Read:** `.agent/skills/spec-generator/modules/01-interview.md`
2.  **Action:** Analyze the user's request against the codebase. Ask clarifying questions until you have enough info for Phase 2.

### Phase 2: Static Architecture
**Goal:** Define the *Structure* (Files, Components, Data).
1.  **Read:** `.agent/skills/spec-generator/modules/02-architecture.md`
2.  **Action:** Draft the static file changes and component hierarchy.

### Phase 3: Runtime Pipeline
**Goal:** Define the *Flow* (Events, Logic, State).
1.  **Read:** `.agent/skills/spec-generator/modules/03-pipeline.md`
2.  **Action:** Map the 5-Stage Request Processing Pipeline for the feature.

### Phase 4: Constraints & Anti-Patterns
**Goal:** Define the *Rules* (Tech Stack, "Do Nots").
1.  **Read:** `.agent/skills/spec-generator/modules/04-constraints.md`
2.  **Action:** Select the specific negative constraints that apply here.

### Phase 5: Verification Strategy
**Goal:** Define the *Proof* (Success Criteria).
1.  **Read:** `.agent/skills/spec-generator/modules/05-verification.md`
2.  **Action:** Define measurable success criteria and test cases.

### Phase 6: Assembly & Handoff
**Goal:** Create the Master Spec and get explicit approval.
1.  **Read:** `.agent/skills/spec-generator/templates/feature-spec.md`
2.  **Action:** Compile all outputs into a single markdown specification file (e.g., `docs/specs/[feature-name].md`).
3.  **Action:** Present the Spec to the User for **Explicit Confirmation** before writing any implementation code.

---
**CRITICAL INSTRUCTION**: Do not try to memorize the steps inside the modules. **Actually use the `view_file` tool** on the module files as you reach each phase to ensure you are following the latest protocol.
