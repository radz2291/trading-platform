# [Feature Name] Technical Specification

## 1. Objective
[One sentence: What does success look like? What problem are we solving?]

## 2. Static Context (Architecture)
*Defined by `02-architecture.md`*
- **Tech Stack**: [List relevant libs found in package.json]
- **New Files**:
    - `path/to/file.ts`: [Description]
- **Modified Files**:
    - `path/to/existing.ts`: [Description of change]
- **Component Hierarchy**:
    ```
    ParentComponent
    ├── ChildComponent A
    └── ChildComponent B
    ```

## 3. Runtime Pipeline (The Flow)
*Defined by `03-pipeline.md`*
*For each primary user interaction:*

**Scenario: [Interaction Name]**
1.  **State Initialization**: [Pre-conditions]
2.  **Input Capture**: [User Action / Event]
3.  **Decision Processing**: [Validation / Logic]
4.  **Action Execution**: [API Call / Side Effect]
5.  **Response Generation**: [UI Update / Notification]

## 4. Constraints & Anti-Patterns ("The Do Nots")
*Defined by `04-constraints.md`*
- [Constraint 1]
- [Constraint 2]
- [Constraint 3]

## 5. Verification Strategy
*Defined by `05-verification.md`*
- **Success Criteria**:
    - [ ] [Measurable outcome 1]
    - [ ] [Measurable outcome 2]
- **Test Plan**:
    - [ ] [Step-by-step manual verification instruction]
