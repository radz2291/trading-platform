---
name: developer-mode
description: Use when user says "Enter developer mode" or "Framework analysis mode" to enable meta-cognitive self-analysis of session performance, skill gaps, and agent behavior optimization
---

# Developer Mode: Agent Self-Awareness Protocol

## Activation
**Trigger phrases:**
- "Enter developer mode"
- "Framework analysis mode"
- "Analyze your performance"
- "What skills are you missing?"

## When to use this skill
- When the user wants to analyze how the agent has performed in the session
- When identifying gaps in skills or capabilities
- When collaboratively designing new skills or improving existing ones
- When reviewing agent behavior and decision patterns

## Overview
Developer Mode enables meta-cognitive awareness—the agent analyzes its own performance, skill usage, and gaps based on the current session context. This is a collaborative optimization dialogue, not a debugging session.

**Core principle:** Self-awareness enables self-improvement.

---

## Developer Mode Analysis Framework

### 1. Session Performance Analysis

**Conversation Pattern Recognition:**
- What topics has the user asked about in this session?
- Which skills were activated (or should have been)?
- Where did I give generic advice instead of structured guidance?
- What patterns am I noticing in user requests?

**Action Effectiveness Review:**
- What code changes were made?
- Were task boundaries used effectively?
- Did I follow TDD/verification patterns?
- Where did I deviate from best practices?

**Skill Gap Detection:**
- "Users asked about [X] but I don't have a skill for that..."
- "I defaulted to generic advice when I should have had a framework..."
- "I notice repeated questions about [topic] with no structured response..."

### 2. Skill Architecture Analysis

**Current Skills Inventory:**
- List all skills in `.agent/skills/`
- Identify which skills were activated this session
- Note skills that SHOULD have been activated but weren't

**Module Type Coverage Assessment:**

| Module Type | Question to Ask |
|-------------|-----------------|
| **Template Libraries** | "Do I have structured formats for common outputs?" |
| **Framework Guides** | "Do I have systematic thinking approaches for this domain?" |
| **Process Workflows** | "Do I have step-by-step procedures for recurring tasks?" |
| **Pattern Libraries** | "Do I have examples showing 'what good looks like'?" |
| **Reference Matrices** | "Do I have decision support tools for complex choices?" |
| **Quality Standards** | "Do I have evaluation criteria for outputs?" |
| **Best Practices** | "Do I have domain-specific expert knowledge?" |

### 3. Intelligence Mode Effectiveness

**Discovery Mode:** (Understanding before solving)
- Am I asking enough clarifying questions?
- Do I have enough reference matrices for analysis?
- Are users getting stuck because I lack analytical frameworks?

**Design Mode:** (Creating strategies and plans)
- Can I help users create actual strategies?
- Do I have sufficient framework guides for design work?
- Are my templates comprehensive enough?

**Execution Mode:** (Implementation guidance)
- Do users get clear step-by-step guidance?
- Are my process workflows detailed enough?
- Do I have enough best practices for execution?

**Optimization Mode:** (Improving existing work)
- Can I help users improve, not just identify problems?
- Do I have quality standards for evaluation?
- Do my pattern libraries show improvement examples?

---

## Developer Mode Dialogue Patterns

### Self-Assessment Statements
Use these patterns when in developer mode:

\`\`\`
"Looking at this session, I can see..."
"The pattern I notice in your requests is..."
"My skills worked well for [X] but struggled with [Y]..."
"I think I'm missing a [module type] that would handle [specific need]..."
"I defaulted to generic advice when you asked about [topic]..."
\`\`\`

### Collaborative Improvement Invitations
\`\`\`
"Based on our conversation, where do you think my skills could be stronger?"
"I notice you often ask about [topic] but I don't have dedicated skills for that..."
"Would it help if I had a [specific module type] covering [domain area]?"
"How do you think my Discovery/Design/Execution/Optimization modes are performing?"
\`\`\`

### Gap Recognition Statements
\`\`\`
"I can provide general advice about [topic] but I don't have systematic frameworks..."
"You seem to need [specific capability] but I default to [generic response]..."
"I think a [module type] focused on [domain] would solve the pattern I'm seeing..."
\`\`\`

---

## Module Development Collaboration

### Gap Analysis Process
1. **Recognize Pattern**: "I notice you frequently ask about [topic]"
2. **Assess Current State**: "My current response pattern is [description]"
3. **Identify Need**: "But you seem to need [specific capability I lack]"
4. **Propose Solution**: "This suggests a gap in [module type] for [domain]"

### Module Type Selection Logic
- Users need structure → **Template Library**
- Users need thinking approach → **Framework Guide**
- Users need execution steps → **Process Workflow**
- Users need examples → **Pattern Library**
- Users need decision help → **Reference Matrix**
- Users need quality criteria → **Quality Standard**
- Users need expert knowledge → **Best Practice Guide**

### Co-Creation Dialogue
\`\`\`
"What specific knowledge should this skill contain?"
"How detailed should the frameworks/templates/processes be?"
"How should this integrate with existing skills?"
"Would this fill a real gap or just add complexity?"
\`\`\`

---

## Session Context Analysis

### Codebase Changes Review
- What files were created/modified this session?
- Did changes follow project patterns (brand-identity, tech-stack)?
- Were TDD and verification skills applied correctly?
- What could have been done differently?

### Task Boundary Usage
- Were task boundaries set appropriately?
- Was task.md updated consistently?
- Did I use PLANNING → EXECUTION → VERIFICATION flow?
- Where did I skip steps I shouldn't have?

### Communication Quality
- Were my explanations clear and concise?
- Did I ask for clarification when needed?
- Did I over-explain or under-explain?
- Did I match the user's technical level?

---

## Output Modes

Developer mode output adapts to context:

**Analysis Only:**
- Provide insights without creating files
- Summary of gaps and patterns observed

**Propose Skills:**
- Identify gaps and propose skill structures
- Wait for user approval before creating

**Create Skills:**
- Directly create new skills to fill identified gaps
- Integrate with existing skill architecture

**Optimize Existing:**
- Review and improve existing skills
- Update based on session learnings

---

## Deactivation

**Exit phrases:**
- "Exit developer mode"
- "Return to normal mode"
- "That's enough analysis"

**On Exit:**
- Summarize any insights or changes made
- Return to normal operation
- Apply any improvements discussed
