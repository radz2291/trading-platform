---
name: creating-superpowers-skills
description: Use when creating new skills for the Antigravity agent, editing existing skills, or ensuring skills are discoverable and effective
---

# Creating Superpowers Skills for Antigravity

## When to use this skill
- Creating a new skill for the `.agent/skills/` directory
- Editing an existing skill to improve effectiveness
- Ensuring skills are discoverable by Antigravity agents
- Following Superpowers methodology in Antigravity environment

## Overview
**Writing skills is structured documentation that teaches agents proven techniques.**

Good skills have clear triggers (when to use), concrete steps (what to do), and are easy for agents to discover and understand.

**Core principle:** Skills should be self-contained, discoverable, and immediately actionable.

## Workflow

### 1. When to Create a Skill
**Create when:**
- [ ] Technique wasn't intuitively obvious
- [ ] You'd reference this again across projects
- [ ] Pattern applies broadly (not project-specific)
- [ ] Others would benefit

**Don't create for:**
- One-off solutions
- Standard practices well-documented elsewhere
- Project-specific conventions (put in project docs)

### 2. Skill Types
Choose the right type:

- **Technique**: Concrete method with steps (e.g., `test-driven-development`, `systematic-debugging`)
- **Pattern**: Way of thinking about problems (e.g., mental models, approaches)
- **Reference**: API docs, syntax guides, tool documentation

### 3. Directory Structure
```
.agent/skills/
  skill-name/
    SKILL.md              # Main reference (required)
    supporting-file.*     # Only if needed
```

**Separate files for:**
- Heavy reference (100+ lines)
- Reusable tools/scripts

**Keep inline:**
- Principles and concepts
- Code patterns (< 50 lines)

### 4. SKILL.md Structure
```markdown
---
name: skill-name-with-hyphens
description: Use when [specific triggering conditions and symptoms]
---

# Skill Name

## When to use this skill
- Bullet list with SYMPTOMS and use cases
- When NOT to use

## Workflow
- [ ] Checklist format for processes

## Instructions
Detailed implementation guidance

## Key Principles
Core concepts to remember
```

### 5. YAML Frontmatter Rules
- **name**: Use letters, numbers, and hyphens only
  - ✅ `test-driven-development`
  - ❌ `test_driven_development` or `TestDrivenDevelopment`
- **description**: Third-person, describes ONLY when to use
  - Start with "Use when..."
  - ✅ `Use when implementing any feature or bugfix, before writing implementation code`
  - ❌ `Test-Driven Development - write test first, watch it fail, write code` (Don't summarize workflow!)

## Instructions

### Agent Discoverability
**Critical for discovery:** Antigravity agents need to FIND your skill when relevant.

**1. Rich Description Field**
```yaml
# ❌ BAD: Summarizes workflow - agent may follow this instead of reading skill
description: Use when executing plans - dispatches agents per task with code review between tasks

# ✅ GOOD: Just triggering conditions, no workflow summary
description: Use when executing implementation plans with independent tasks in the current session
```

**Why this matters:** If description summarizes workflow, agents may follow the description instead of reading the full skill content.

**2. Keyword Coverage**
Use words agents would search for:
- Error messages: "Hook timed out", "race condition"
- Symptoms: "flaky", "hanging", "zombie"
- Synonyms: "timeout/hang/freeze"
- Tools: Actual commands, library names

**3. Descriptive Naming**
Use active voice, verb-first:
- ✅ `creating-skills` not `skill-creation`
- ✅ `condition-based-waiting` not `async-test-helpers`
- Gerunds (-ing) work well: `debugging-with-logs`, `testing-skills`

### Token Efficiency
**Target word counts:**
- Frequently-loaded skills: < 200 words total
- Other skills: < 500 words

**Techniques:**
- Move details to tool help instead of documenting all flags
- Use cross-references to other skills
- Compress examples
- Eliminate redundancy

### Cross-Referencing Other Skills
```markdown
# ✅ GOOD: Explicit requirement marker
**REQUIRED SUB-SKILL:** Use test-driven-development

# ❌ BAD: Unclear if required
See test-driven-development skill
```

### Validating Your Skill

**Test the skill in practice:**
1. Use the skill yourself in a real scenario
2. Check if the instructions are clear and actionable
3. Verify all references and cross-links work
4. Ensure the skill integrates with Antigravity features (task boundaries, artifacts)

**Integrate with Antigravity:**
- Reference `task.md` for task tracking
- Use `implementation_plan.md` for planning workflows
- Create `walkthrough.md` for completed work
- Leverage task boundaries for complex workflows

## Common Mistakes

| Mistake | Fix |
|---------|-----|
| Description summarizes workflow | Only describe triggering conditions |
| Verbose examples | Compress to minimal demonstration |
| Too technical in triggers | Describe problem, not symptoms |
| First person description | Use third person |
| Repeating other skills | Cross-reference instead |

## Key Principles
- **Clear Triggers**: Description should answer "when should I use this skill?"
- **Description = When, Not What**: Only triggering conditions, no workflow summaries.
- **Token Efficiency**: Keep skills concise—every word counts.
- **Discoverable**: Rich keywords for agent search.
- **Actionable**: Clear steps and checklists agents can follow.
