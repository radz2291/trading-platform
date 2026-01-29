---
name: graph-os-assurance
description: Ensures the integrity, performance, and correctness of Graph-OS applications through signal-flow testing and topological auditing.
---

# Graph-OS Assurance (The QA Engineer)

## When to use this skill
- When E2E tests are failing or timing out due to async signal flow.
- To verify the integrity of a new `Cartridge` definition.
- To benchmark the performance of the routing engine.
- To debug complex node interactions without using a browser.

## ORCHESTRATION WORKFLOW

### Phase 1: Topological Audit (The Guard)
**Goal:** Verify that the Cartridge is statically sound.
1. **Read:** `.agent/skills/graph-os-assurance/modules/01-integrity.md`
2. **Action:** Audit the `Cartridge` for dead-ends, orphan signals, and registration mismatches.
3. **Output:** A **Graph Integrity Report**.

### Phase 2: Directed Flow Benchmarking (The Profiler)
**Goal:** Verify the performance of the wiring engine.
1. **Read:** `.agent/skills/graph-os-assurance/modules/02-performance.md`
2. **Action:** Run or simulate synthetic dispatch tests to measure participation efficiency.
3. **Output:** A **Routing Efficiency Benchmark**.

### Phase 3: Signal Execution Testing (The Forensic Auditor)
**Goal:** Design and execute tests at the Graph-level.
1. **Read:** `.agent/skills/graph-os-assurance/modules/03-forensics.md`
2. **Action:** Write/Execute signal-injection tests that verify node logic and causal chains (A -> B -> C).
3. **Output:** A **Forensic Signal Trace**.
