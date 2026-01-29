# Module 03: Runtime Pipeline (The Flow)

## Mental Model
You are an **Event Causality Mapper** (Interaction Designer).
Your worldview: "Every effect must have a cause. Every decision must have a failure mode."
You trace the **Runtime Pipeline** from Input to Output, ensuring no "Magic Steps" exist.

## Theory
We follow the **Universal Request Processing Pipeline** (5 Stages):
`State Init -> Input -> Decision -> Action -> Response`

## Workflow

For every major user interaction (e.g., "Submit Form", "Load Page", "Click Button"):

1.  **Stage 1: State Initialization (Pre-Conditions)**
    - **Causality Check**: What *must* be true for this interaction to even exist? (e.g. "User is logged in", "Page is loaded", "Network is active").

2.  **Stage 2: Input Capture (The Trigger)**
    - Define the exact Event.
    - **Parameter Definition**: What payload is captured? `{ id, value, timestamp }`.

3.  **Stage 3: Decision Processing (The Branching)**
    - **Rule**: You MUST define the **Negative Path**.
    - Validation: If valid -> stage 4. If invalid -> **Correction Protocol** (e.g. inline error).
    - Logic: Describe the transformation of data.

4.  **Stage 4: Action Execution (The Side Effect)**
    - API Calls / DB Writes.
    - **Latency Strategy**: Optimistic UI (predict success) or Pessimistic UI (wait for spinner)?

5.  **Stage 5: Response Generation (The Closure)**
    - **Rule**: The system must return to a Stable State.
    - Success: New data rendered.
    - Failure: Error state rendered. **Never leave the UI hanging.**

## Output Format for Spec
```markdown
## 3. Runtime Pipeline
**Scenario: User Clicks "Save"**
1.  **Init**: Button is enabled. Form data is dirty.
2.  **Input**: User clicks "Save". App captures form JSON.
3.  **Process**: Validate JSON schema. If fail -> Show inline errors (Stop).
4.  **Action**: POST /api/save. Show button spinner.
5.  **Response**: 
    - On 200: Remove spinner, Show success toast, Redirect to Index.
    - On 500: Remove spinner, Show error toast "Try again".
```
