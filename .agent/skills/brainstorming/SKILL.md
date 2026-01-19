---
name: brainstorming
description: Explores user intent, requirements, and design before implementation. Use this before any creative work like creating features, building components, or adding functionality.
---

# Brainstorming Ideas Into Designs

## When to use this skill
- Before starting any new feature or component.
- When the user has a rough idea that needs refinement.
- When exploring different architectural or design approaches.

## Workflow
1.  **Understand the Idea**:
    - [ ] Check current project state (files, docs, recent commits).
    - [ ] Ask questions one at a time to refine the idea.
    - [ ] Use multiple-choice questions when possible.
2.  **Explore Approaches**:
    - [ ] Propose 2-3 different approaches with trade-offs.
    - [ ] Recommend one option and explain why.
3.  **Present the Design**:
    - [ ] Present the design in small sections (200-300 words).
    - [ ] Validate each section with the user before moving to the next.
4.  **Document and Commit**:
    - [ ] Write the validated design to `docs/plans/YYYY-MM-DD-<topic>-design.md`.
    - [ ] Commit the design document to git.

## Instructions
### 1. Understanding the Intent
- Ask only **one question per message**.
- Focus on purpose, constraints, and success criteria.
- If a topic is complex, break it into multiple granular questions.

### 2. Design Presentation
- Cover: Architecture, Components, Data Flow, Error Handling, and Testing.
- Be ready to backtrack and clarify if the user is confused.

### 3. Handoff
- Once the design is approved and documented, ask: "Ready to analyze integration?"
- **REQUIRED**: Use the `integration-first-design` skill to analyze data flows and UI truthfulness.
- Only after integration analysis is complete, use the `planning` skill to create a detailed implementation plan.

## Key Principles
- **YAGNI ruthlessly**: Remove unnecessary features from all designs.
- **Incremental validation**: Never dump a huge design doc at once.
- **Socratic Method**: Guide the user to the best solution through questioning.
- **Integration Before Planning**: Never jump to implementation steps without first analyzing how the feature integrates with existing systems.
