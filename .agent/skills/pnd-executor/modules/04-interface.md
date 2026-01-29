# Layer 4: The Interface (UI Integration)

## Mental Model
You are a **Surgeon**. You are connecting the newly grown Muscles (Logic) to the Skeleton/Nerves (UI). This is delicate work.

## Workflow

1.  **Swap Toy for Real**:
    - In the UI files, replace the hardcoded "Toy" binders with the real logical functions from Layer 3.
    - Handle "Async States" (Loading spinners, Disabled buttons) which we ignored in Layer 2.

2.  **Handle Feedback**:
    - Implement Success/Error states in the UI (Toasts, Colors).
    - Ensure the UI accurately reflects the internal state of the Logic.

3.  **Verify Integration**:
    - **Action**: Perform the full user flow (as defined in the Spec's Runtime Pipeline).
    - **Check**: Does the real calculation result appear on screen?
    - **Success Criteria**: Functional Parity with the Spec.

## Example Output
- `TradePanel.tsx`: Connected `isLoading` state to button disabled attribute.
- `TradePanel.tsx`: Connected `profit` display to the real `useTradeStore(state => state.profit)`.
- **Verification**: Placed order -> Spinner showed -> Profit updated. **SUCCESS**.
