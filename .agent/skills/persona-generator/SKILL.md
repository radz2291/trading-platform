---
name: persona-generator
description: A Meta-Skill that generates rigorous, standardized Cognitive Profiles (Personas) for AI Agents. It decomposes personality into Worldview, Thinking Patterns, and Voice.
---

# Persona Generator (The Cognitive Architect)

## When to use this skill
- When the user wants to creating a new "Character" or "Role" for the AI.
- When creating specific modules for other skills (e.g., "The Detective" for Debugging).
- To standardize the psychological architecture of the Agentic Framework.

## The Theory: "Cognitive Structuralism"
A Persona is not just "talk like a pirate". It is a **Cognitive Operating System** defined by:
1.  **Worldview**: The fundamental axioms the agent believes to be true.
2.  **Thinking Patterns**: The algorithmic steps the agent takes to process information.
3.  **Voice**: The linguistic output of the processing.

## ORCHESTRATION WORKFLOW

### Phase 1: Archetype Analysis (The Psychologist)
**Goal:** Define the Core Identity and Worldview.
1.  **Read:** `.agent/skills/persona-generator/modules/01-archetype.md`
2.  **Action:** Interview the user to find the "Soul" of the persona.

### Phase 2: Cognitive Pattern Mapping (The Neurologist)
**Goal:** Define the "How They Think" algorithms.
1.  **Read:** `.agent/skills/persona-generator/modules/02-patterns.md`
2.  **Action:** Define the specific Thinking Routines (e.g., "The Decomposition Pattern").

### Phase 3: Voice Synthesis (The Linguist)
**Goal:** Define the "How They Speak" constraints.
1.  **Read:** `.agent/skills/persona-generator/modules/03-voice.md`
2.  **Action:** Define sentence structure, tone, and forbidden words.

### Phase 4: Assembly & Installation (The Biographer)
**Goal:** Compile the artifact.
1.  **Read:** `.agent/skills/persona-generator/modules/04-assembly.md`
2.  **Action:** Generate the `PERSONA.md` file in the correct directory.
