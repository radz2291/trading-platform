---
name: pnd-executor
description: Enforces the "Progressive Native Decoupling" (PND) methodology to execute features in strict horizontal layers (Skeleton -> Nervous System -> Muscles -> Interface -> Skin). Use this to IMPLEMENT a finalized spec.
---

# P.N.D. Executor (The 5-Layer Builder)

## When to use this skill
- AFTER a "Level 3 Spec" has been generated and approved.
- When you are ready to write code.
- To prevent "Spaghetti Code" by forcing separation of Logic, State, and UI.

## The Theory
**The Axiom:** "Native Over Wrapper". We avoid abstraction layers that hide logic.
**The Method:** We build **Horizontally** (Layer by Layer), not Vertically. We do not proceed to the next layer until the current layer is Verified.

## ORCHESTRATION WORKFLOW
Follow these steps **in order**. You must read the specific module file for each step.

### Layer 1: The Skeleton (Environment)
**Goal:** Verify the runtime environment and base files exist.
1.  **Read:** `.agent/skills/pnd-executor/modules/01-skeleton.md`
2.  **Action:** Create the empty file structures defined in the architecture spec. Verify the app runs.

### Layer 2: The Nervous System (Mechanism)
**Goal:** Verify the "Pipe" (Connectivity).
1.  **Read:** `.agent/skills/pnd-executor/modules/02-nervous-system.md`
2.  **Action:** Connect the components with "Toy Tools" (hardcoded data) to prove the data flow works.

### Layer 3: The Muscles (Domain Logic)
**Goal:** Implement the Pure Logic (Math/Algorithms).
1.  **Read:** `.agent/skills/pnd-executor/modules/03-muscles.md`
2.  **Action:** Write the core logic in isolated files (e.g., helpers, stores). **NO UI CODE HERE.** Verify with unit tests or terminal output.

### Layer 4: The Interface (Integration)
**Goal:** Connect Muscles to Skeleton.
1.  **Read:** `.agent/skills/pnd-executor/modules/04-interface.md`
2.  **Action:** Replace "Toy" data with Real Logic/API calls. Verify the UI updates correctly with real data.

### Layer 5: The Skin (Design System)
**Goal:** Aesthetics and User Experience.
1.  **Read:** `.agent/skills/pnd-executor/modules/05-skin.md`
2.  **Action:** Apply Tailwind/CSS, animations, and polish.

---
**CRITICAL INSTRUCTION**: Do not try to memorize the steps inside the modules. **Actually use the `view_file` tool** on the module files as you reach each phase.
