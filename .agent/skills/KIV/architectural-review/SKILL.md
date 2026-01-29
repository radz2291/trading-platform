---
name: architectural-review
description: Conducts critical analysis of existing systems to identify design debt, architectural flaws, and integration gaps. Use when the user asks to review, critique, or investigate an existing architecture rather than build new features.
---

# Architectural Review: Critical Systems Analysis

## When to use this skill
- User asks to "review" or "critique" existing code/architecture
- User reports bugs that suggest systemic issues (not isolated bugs)
- User wants to understand "why" something is broken, not just how to fix it
- User mentions "tech debt," "design debt," or "architectural problems"
- Before major refactors to document current state

## The Iron Law
```
ARCHITECTURAL REVIEWS ARE DIAGNOSIS, NOT PRESCRIPTION.
DO NOT WRITE OR MODIFY APPLICATION CODE DURING A REVIEW.
```
The goal is to understand and document the problem. If you feel the urge to "fix it," you must STOP and document the root cause instead.

---

## 2. Directory Structure
All architectural reviews MUST be saved to:
`docs/architectural-reviews/NNN-<topic-name>.md`

- **NNN**: A 3-digit zero-padded sequence number (e.g., 001, 002).
- **topic-name**: A kebab-case description of the review topic.

---

## Workflow

### Phase 1: Scope Definition
- [ ] **Identify the Subject**: What system, component, or layer is being reviewed?
- [ ] **Gather Context**: What symptoms is the user observing? (Stale UI, missing updates, etc.)
- [ ] **Define Boundaries**: What is IN scope for this review? What is explicitly OUT?

### Phase 2: Evidence Collection
- [ ] **Read Relevant Code**: Use `view_file` to understand the implementation.
- [ ] **Map Data Flows**: Where does data originate, transform, and terminate?
- [ ] **Identify State Holders**: List all components holding related state (React, Context, DB).
- [ ] **Note Inconsistencies**: Where do behaviors diverge from expectations?

### Phase 3: Root Cause Analysis
- [ ] **Name the Pattern**: Give the problem a clear name (e.g., "Sticky Chart," "Session Amnesia").
- [ ] **Trace the Failure**: What architectural decision caused this symptom?
- [ ] **Distinguish Symptoms from Causes**: Don't just list bugs—identify the design choice that enabled them.

### Phase 4: Document the Review
- [ ] **Create Review Document**: Save to `docs/architectural-reviews/NNN-<topic>.md`
- [ ] **Follow Review Template**: Use the structure below.
- [ ] **Link Evidence**: Reference specific file paths and line numbers.

---

## Review Document Template

```markdown
# Architectural Review NNN: [Descriptive Title]
**Status:** [ANALYSIS | CRITICAL ADDENDUM | DESIGN PROPOSAL]
**Category:** [Data Flow | State Management | UI/UX | Integration | Other]
**Date:** YYYY-MM-DD

---

## 1. Executive Summary
[2-3 sentences describing the core finding.]

## 2. Root Cause Analysis
### A. [First Issue Name]
*   **Observation:** [What you saw in the code.]
*   **The Gap:** [What is missing or broken.]
*   **Impact:** [How this affects the user or system.]

### B. [Second Issue Name]
[Repeat pattern as needed.]

## 3. Structural Analysis
[Explain the architectural decision that led to these issues.]

## 4. Recommendations
[High-level suggestions. NOT an implementation plan.]

---
*Documented by Antigravity*
```

---

## Key Principles

1. **Diagnose Before Prescribing**: Understand the full scope before suggesting fixes.
2. **Name the Problem**: A problem without a name is hard to discuss. ("Sticky Chart" > "UI doesn't update")
3. **Trace to Architecture**: Bugs are symptoms. Design decisions are causes.
4. **Document Incrementally**: Each review should stand alone but can reference related reviews.
5. **Preserve Evidence**: Link to code with file paths and line numbers.

---

## Integration with Other Skills

| After Review | Next Skill | Purpose |
| :--- | :--- | :--- |
| Identified data flow issues | `integration-first-design` | Design the fix with UI truthfulness in mind |
| Identified logic-heavy UI | `identifying-headless-candidates` | Diagnose if logic must be extracted to a headless engine |
| Identified bugs | `systematic-debugging` | Form hypotheses and test fixes |
| Ready to implement | `planning` | Create step-by-step implementation plan |

---

## Red Flags - STOP and Investigate

- Jumping to fixes without understanding scope
- Writing code during a review phase
- Conflating multiple unrelated issues into one review
- Skipping evidence collection ("I already know what's wrong")
