---
name: meta-learning-capture
description: Use after debugging sessions lasting >1 hour, when discovering patterns that should become permanent knowledge, or when recognizing repeated mistakes that need systematic prevention
---

# Meta-Learning Capture

## When to use this skill
- After debugging sessions that took >1 hour
- When you notice yourself repeating the same mistake pattern
- After discovering an anti-pattern or gotcha
- When a problem required non-obvious solution
- After creating workarounds that others might need

## Core Principle

> **Every painful lesson should become permanent knowledge.**

If you debugged something for hours, that knowledge should be captured so neither you nor future agents repeat the work.

---

## Workflow

### 1. Recognize Learning Opportunity

Ask yourself after completing work:
- [ ] Did this take >1 hour to debug?
- [ ] Was the solution non-obvious?
- [ ] Did I make assumptions that turned out wrong?
- [ ] Would I benefit from having this knowledge upfront next time?
- [ ] Would this help others facing similar problems?

**If YES to 2+ questions:** Proceed to capture the learning.

### 2. Classify the Learning

Determine what type of knowledge was gained:

| Learning Type | Example | Skill Type to Create |
|---------------|---------|---------------------|
| **Testing Pattern** | "Don't test via console logs" | Testing strategy skill |
| **Integration Pattern** | "Library requires time alignment" | Integration pattern skill |
| **Debugging Method** | "Use trace instead of logs for E2E" | Debugging technique skill |
| **Anti-Pattern** | "setTimeout makes tests flaky" | Best practices skill |
| **Tool Usage** | "Playwright inspector reveals selectors" | Tool reference skill |

### 3. Check Existing Skills First

Before creating a new skill:
- [ ] Search existing skills for related topics
- [ ] Could this be ADDED to an existing skill?
- [ ] Is this a sub-pattern of existing knowledge?

**Decision Tree:**
```
Learning fits in existing skill?
├─ YES → Update that skill with new section
└─ NO  → Is it broadly applicable?
          ├─ YES → Create new skill
          └─ NO  → Document in project-specific docs
```

### 4. Decide: New Skill vs. Update vs. Project Doc

**Create NEW skill when:**
- Pattern applies across multiple projects
- Technique is non-obvious and reusable
- Anti-pattern is common and costly
- No existing skill covers this domain

**UPDATE existing skill when:**
- New pattern fits within existing skill's scope
- Adds a new example to existing framework
- Fills a gap in current skill

**Document in project when:**
- Project-specific convention
- One-off solution
- Technology specific to this codebase

### 5. Use Developer Mode for Analysis

```markdown
# Before creating skill, ask:
1. What problem did I face? (Concrete description)
2. What was my initial (wrong) approach?
3. What was the root cause?
4. What's the correct approach?
5. How can I prevent this in the future?
```

See `.agent/skills/developer-mode` for meta-cognitive analysis.

---

## Skill Creation Template

When creating a new skill from learnings:

```markdown
---
name: [problem-domain-solution]
description: Use when [specific symptoms and triggering conditions]
---

# [Skill Name]

## When to use this skill
- [Specific symptom 1]
- [Specific symptom 2]
- [When NOT to use]

## The Problem (What We Learned)
Brief description of the costly mistake or debugging session

## The Solution
Concrete steps or patterns that solve it

## Anti-Patterns (What to Avoid)
Common mistakes with corrections

## Key Principles
- Core concepts distilled
```

Use `.agent/skills/creating-superpowers-skills` for full skill creation guidelines.

---

## Real Example: Today's Session

**Problem:** `chart-visuals.spec.ts` failed for 2 hours

**Root Cause:** Testing via console logs (race conditions)

**Learnings:**
1. Console log verification is unreliable in E2E tests
2. Library state should be queried via `page.evaluate()`
3. Visual regression provides bulletproof evidence

**Action Taken:**
- Created `e2e-testing-strategies` skill (new domain)
- Created `third-party-integration` skill (new domain)
- Updated `systematic-debugging` with E2E section (added to existing)

**Why this worked:**
- Both are broadly applicable (not project-specific)
- Both solve common, costly problems
- Both provide systematic frameworks

---

## Decision Matrix

| Criteria | New Skill | Update Skill | Project Doc |
|----------|-----------|--------------|-------------|
| Applies to multiple projects? | ✅ Yes | ✅ Yes | ❌ No |
| Non-obvious solution? | ✅ Yes | ⚠️ Maybe | ⚠️ Maybe |
| Prevents >1hr debugging? | ✅ Yes | ✅ Yes | ⚠️ Maybe |
| Fits in existing skill scope? | ❌ No | ✅ Yes | N/A |
| Project-specific tech? | ❌ No | ❌ No | ✅ Yes |

---

## Common Meta-Learning Patterns

### Pattern 1: Testing Anti-Pattern
**Symptom:** Tests are flaky, pass/fail inconsistently  
**Action:** Create testing strategy skill or update existing TDD skill

### Pattern 2: Library Integration Gotcha
**Symptom:** Library methods don't work as expected, data format issues  
**Action:** Create integration pattern skill or add example to existing

### Pattern 3: Debugging Technique
**Symptom:** Spent hours with wrong debugging approach  
**Action:** Add section to `systematic-debugging` skill

### Pattern 4: Tool Discovery
**Symptom:** Found powerful tool/feature you didn't know existed  
**Action:** Create tool reference or add to existing skill

---

## Validation Checklist

Before finalizing a new skill:
- [ ] Skill has clear triggering conditions
- [ ] Instructions are actionable (checklists, steps)
- [ ] Examples are concrete and minimal
- [ ] Cross-references to related skills are included
- [ ] Skill is <500 words (token efficient)
- [ ] Description field only has triggers, not workflow summary

---

## Integration with Existing Skills

**This skill works with:**
- `developer-mode` - For meta-cognitive analysis
- `creating-superpowers-skills` - For skill creation mechanics
- `systematic-debugging` - Debugging generates many learnings
- `verification-before-completion` - Verify skill is useful before claiming complete

---

## Key Principles

- **Pain → Permanent Knowledge**: Every debugging session >1hr should yield a skill
- **Reactive, Not Proactive**: Create skills from real pain, not speculation
- **Update Before Create**: Check if existing skills can be extended first
- **Broadly Applicable**: Project-specific knowledge goes in project docs
- **Token Conscious**: Keep skills concise and cross-reference liberally

---

## Red Flags

❌ **Don't create skills for:**
- One-off solutions
- Well-documented standard practices
- Project-specific conventions
- Speculative "might be useful" patterns

✅ **Do create skills for:**
- Non-obvious solutions that took >1hr to find
- Anti-patterns that are common and costly
- Techniques that prevent recurring problems
- Patterns applicable across projects
