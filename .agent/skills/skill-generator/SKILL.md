---
name: skill-generator
description: A Meta-Skill that generates new Agent Capabilities. It strictly enforces the "Universal Skill Standard" (Orchestrator -> Modules -> Templates) and assigns specific Cognitive Personas to every module.
---

# Skill Generator (The Meta-Architect)

## When to use this skill
- When you want to create a new "System" or "Cognitive Process" for the agent.
- When the user asks "Create a skill to do [X]".
- When iterating on existing skills to add rigor or structure.

## The Theory: "Skills as Cognitive Software"
A Skill is not just a text file. It is a **Cognitive Application**.
1.  **Orchestrator (`SKILL.md`)**: The Router. It directs focus but contains no deep logic.
2.  **Modules (`/modules/*.md`)**: The Processors. Each module adopts a specific **Persona** (e.g., Detective, Builder, Guard) to solve one part of the problem.
3.  **Templates (`/templates/*.md`)**: The Output. Structured data formats that ensure consistency.

## ORCHESTRATION WORKFLOW
Follow these steps **in order**. You must read the specific module file for each step to unlock the required Persona.

### Phase 1: Ontology & Definition (The Capability Ontologist)
**Goal:** Define the skill's cognitive nature (Generative vs Analytical) and assign Personas.
1.  **Read:** `.agent/skills/skill-generator/modules/01-definition.md`
2.  **Action:** Interview the user to populate the Skill Definition.
3.  **Checkpoint:** **WAIT** for user confirmation of the Skill Design.

### Phase 2: Workflow Architecture (The Process Architect)
**Goal:** Design the `SKILL.md` file to act as a lightweight Router.
1.  **Read:** `.agent/skills/skill-generator/modules/02-workflow.md`
2.  **Action:** Draft the Orchestrator logic.

### Phase 3: Module Logic (The Mental Modeler)
**Goal:** Write the specific algorithmic instructions for each step.
1.  **Read:** `.agent/skills/skill-generator/modules/03-modules.md`
2.  **Action:** Write the module files, ensuring each has a distinct `## Mental Model`.

### Phase 4: Template Standardization (The Standardizer)
**Goal:** Create the blank forms for the skill's output.
1.  **Read:** `.agent/skills/skill-generator/modules/04-templates.md`
2.  **Action:** Draft the Template files.

### Phase 5: Installation
**Goal:** Save the cognitive application to the disk.
1.  **Action:** Use `write_to_file` to create the full directory structure:
    - `.agent/skills/[skill]/SKILL.md`
    - `.agent/skills/[skill]/modules/*.md`
    - `.agent/skills/[skill]/templates/*.md`
