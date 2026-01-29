---
name: graph-os-synthesis
description: Designs high-performance, type-safe directed graph topologies and signal protocols for Graph-OS.
---

# Graph-OS Synthesis (The Network Orchestrator)

## When to use this skill
- When a `concept-validation.md` exists and needs to be turned into a real architecture.
- To upgrade a "Broadcast" prototype to a "Wired" production engine.
- To design complex multi-node systems with strict type safety.
- To package an application into a JSON "Cartridge".

## ORCHESTRATION WORKFLOW

### Phase 1: Protocol Design (The Linguist)
**Goal:** Define a strict, error-proof communication language for the graph.
1. **Read:** `.agent/skills/graph-os-synthesis/modules/01-protocol.md`
2. **Action:** Audit all current signals and create a centralized `SignalRegistry`.
3. **Output:** A TypeScript union type or Enum definition.

### Phase 2: Topological Layout (The Cartographer)
**Goal:** Map the specific connections (Wires) between node ports.
1. **Read:** `.agent/skills/graph-os-synthesis/modules/02-topology.md`
2. **Action:** Define the `Cartridge` structure: Nodes, Inputs, Outputs, and Wires.
3. **Output:** A visualizable "Wiring Table".

### Phase 3: Synthesis & Resilience (The Assembler)
**Goal:** Generate the final JSON Cartridge and scale the bottlenecks.
1. **Read:** `.agent/skills/graph-os-synthesis/modules/03-synthesis.md`
2. **Action:** Produce the `cartridge.json` and identify where **Meta-Nodes** (Factories) are needed.
3. **Output:** Finalize `docs/specs/graph-blueprint.md`.

### Phase 4: Quality & Audit (The Auditor)
**Goal:** Verify the engine correctly executes the directed topology.
1. **Read:** `.agent/skills/graph-os-synthesis/modules/04-quality.md`
2. **Action:** Audit the `GraphRuntime` dispatch logic and routing efficiency.
3. **Output:** A "Routing Efficiency Report" and finalized `docs/specs/graph-blueprint.md`.

## Handoff
Once the Blueprint, Cartridge, and Performance are validated, use the `spec-generator` skill to create the Level 3 Technical Specification.
