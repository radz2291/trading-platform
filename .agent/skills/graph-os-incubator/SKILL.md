---
name: graph-os-incubator
description: Translates vague user app requests into verified "Graph-OS" (Atomic Flow) concepts before handoff to technical specification.
---

# Graph-OS Incubator (The Graph-OS Architect)

## When to use this skill
- When a user has a "Level 1" or "Level 2" idea (e.g., "I want a crypto tool").
- To explore if an idea can be mapped into Nodes and Wires.
- Before using `spec-generator` to ensure the core logic is feasible.

## The Theory: "Graph-Native Thinking"
Every application is a collection of **Nodes** (Data, Logic, Visual) and **Wires** (Signals). This skill forces the user's idea into this Atomic Flow ontology from the start.

## ORCHESTRATION WORKFLOW

### Phase 1: Expansion & Ontology Mapping
**Goal:** Decompose the idea into "Bricks".
1.  **Read:** `.agent/skills/graph-os-incubator/modules/01-expansion.md`
2.  **Action:** Interview the user to identify the Logic Nodes and Visual Nodes required.

### Phase 2: Feasibility & Engine Research
**Goal:** Verify the "Muscles" exist.
1.  **Read:** `.agent/skills/graph-os-incubator/modules/02-feasibility.md`
2.  **Action:** Inspect `src/services` and `src/engine/NodeRegistry.ts`. Check if new Node types are needed.

### Phase 3: Tracer Cartridge (The Draft)
**Goal:** Design the JSON Flow.
1.  **Read:** `.agent/skills/graph-os-incubator/modules/03-tracer.md`
2.  **Action:** Draft a mock JSON Cartridge following the `Cartridge` type in `src/engine/types.ts`.

### Phase 4: Handoff to Synthesis
**Goal:** Finalize the "Level 2" Spec.
1.  **Read:** `.agent/skills/graph-os-incubator/modules/04-handoff.md`
2.  **Action:** Compile findings into the `concept-validation.md` template.
3.  **Handoff:** Use the `graph-os-synthesis` skill next to design the topology.
