# AI Collaboration & Workflow Management Guide

This guide contains the best practices and specific prompts for managing the relationship with AI agents across multiple sessions. Use these commands to ensure continuity of design, logic, and technical standards.

## 1. Ending a Session (Capture Knowledge)
Before closing a chat, use these prompts to "summarize" and "save" the intelligence gained:

- **Style Preservation**: "Final check: Extract any new design principles or style rules we established today and update `design-language.md`."
- **Philosophy & First Principles**: "Based on our collaboration today, can you extract the 'Meta-Philosophy' or 'Core Principles' we used? Summarize our mental model and save it to `philosophy.md`."
- **Process Automation**: "Can we extract the steps we took today into a new workflow file in `.agent/workflows/`?"
- **Logic Codification**: "What new coding patterns or 'skills' did we use today that we should codify for future sessions?"
- **General Persistence**: "Do a quick audit of our session: What did we change, and how do we ensure you remember this logic in our next chat?"

## 2. Starting a Session (Load Knowledge)
At the beginning of a fresh chat, use these prompts to align the new agent:

- **Design Alignment**: "Read `.agent/workflows/design-language.md` and make sure everything we build follows that philosophy."
- **Context Loading**: "Review the recent changes in `DataReadinessHub.tsx` and the corresponding design specs before we start today's task."
- **Workflow Execution**: "Follow the instructions in `.agent/workflows/[filename].md` to perform the [task name]."

## 3. Maintenance of Project "DNA"
- **Design Language (`design-language.md`)**: This is the "Constitution" of the UI. It should be updated whenever a new visual pattern is finalized.
- **Workflow Files**: These are the "SOPs" (Standard Operating Procedures). If a task takes more than 5 steps, it should be a workflow file.
- **Corpus Metadata**: The AI knows your files, but it doesn't always know your *intent*. These docs bridge that gap.

---
*Last Updated: 2026-01-19*
