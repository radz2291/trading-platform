---
name: graph-os-visualizer
description: A specialized toolkit for building and orchestrating "Detached" visual node-based editors and real-time telemetry dashboards for Graph-OS.
---

# Graph-OS Visualizer (The Toolsmith)

## When to use this skill
- When you need to build a "Visual Editor" or "Control Room" for a Graph-OS application.
- To implement real-time signal telemetry (live pulsing wires).
- To create a "Detached Entry Point" (e.g., `/admin` or `visualizer.html`) for architectural debugging.
- To enable "No-Code" cartridge editing through a GUI.

## ORCHESTRATION WORKFLOW

### Phase 1: Detached Architecture (The Architect)
**Goal:** Setup the multi-entry or sidecar environment.
1. **Read:** `.agent/skills/graph-os-visualizer/modules/01-architecture.md`
2. **Action:** Configure Vite/React routes for a clean separation between the "Main App" and the "Visualizer Tool".
3. **Output:** A boilerplate `src/visualizer/` directory and routing configuration.

### Phase 2: Topological Rendering (The Cartographer)
**Goal:** Map the JSON Cartridge to a visual Graph.
1. **Read:** `.agent/skills/graph-os-visualizer/modules/02-topography.md`
2. **Action:** Implement the conversion logic (Cartridge -> React Flow/SVG Nodes) and auto-layout algorithms.
3. **Output:** An interactive node-canvas displaying the current application topology.

### Phase 3: Telemetry & Live-Wire (The Electrician)
**Goal:** Connect the physical Graph to the logical Runtime.
1. **Read:** `.agent/skills/graph-os-visualizer/modules/03-telemetry.md`
2. **Action:** Hook into `GraphRuntime.onSignal` via a Broadcast Channel or shared State to animate signal flow in real-time.
3. **Output:** Animated "Pulses" moving along the visual wires during app execution.

### Phase 4: Hot-Reloading & Serialization (The Weaver)
**Goal:** Enable visual editing of the underlying code.
1. **Read:** `.agent/skills/graph-os-visualizer/modules/04-serialization.md`
2. **Action:** Implement drag-and-drop wiring and a "Save" function that writes the visual state back to `cartridge.ts`.
3. **Output:** Full visual editing loop (Edit Graph -> Generate Code -> Hot Reload Runtime).
