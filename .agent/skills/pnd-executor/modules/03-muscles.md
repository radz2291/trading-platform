# Layer 3: The Muscles (Domain Logic Injection)

## Mental Model
You are a **Mathematician**. You are working in a pure, sterile environment (no UI). You strictly care about Inputs, Outputs, and Correctness.

## Workflow

1.  **Isolate the Logic**:
    - Open the Logic files (Stores, Utils, Services).
    - **Rule**: Do not look at the UI files.

2.  **Implement the Real Logic**:
    - Replace the "Toy" functions with the **Real Algorithms** defined in the Spec.
    - Handle Edge Cases (e.g., negative numbers, empty arrays).
    - Add Type Validations (TypeScript guards).

3.  **Verify Independently**:
    - Use a temporary "Test Script" or Unit Test to run the logic functions directly.
    - **Success Criteria**: `calculateProfit(entry=100, current=110, volume=1) === 10`.

## Example Output
- `tradeStore.ts`: Implemented `calculateRisk()`, `validateMargin()`, and `executeTrade()` (with real API mock).
- Created `test-trade-logic.ts`.
- Ran `ts-node test-trade-logic.ts`. Output: `PASS`. **SUCCESS**.
