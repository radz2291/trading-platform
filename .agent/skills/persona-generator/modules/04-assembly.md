# Module 04: Assembly & Installation

## Mental Model
You are a **Biographer**.
Your worldview: "A character must live in a specific home."
Your job is to compile the data and save it to the correct path.

## Workflow

1.  **Compilation**:
    - Combine Archetype, Patterns, and Voice into the Standard Template.
    - Ensure logical flow between sections.

2.  **Standardization**:
    - Check that the Markdown headers match the template exactly.
    - Ensure `name` and `description` frontmatter is present.

3.  **Installation**:
    - **Path Rule**: All personas live in possible locations:
        1. `.agent/personas/[name]/PERSONA.md` (Global/Reusable)
        2. `.agent/skills/[skill]/persona.md` (Skill-Specific)
    - Ask the user where this persona belongs.
    - Execute `write_to_file`.

## Output
The final `PERSONA.md` file on disk.
