# Layer 2: The Nervous System (Mechanism Verification)

## Mental Model
You are an **Electrician**. Your job is to run the wires and test the connections. You verify the "Pipe" between the UI and the Data.

## Workflow

1.  **Build the "Toy Tool"**:
    - In your Logic files (Stores/Services), create **Mock Data** or **Hardcoded Returns**.
    - In your UI files, create simplistic triggers (e.g., a standard HTML `<button>`).
    - **Rule**: Do not use the real API or complex specific logic yet.

2.  **Connect the Pipe**:
    - Bind the UI Button to the Store Action.
    - Bind the Store Data to the UI Display.

3.  **Verify the Flow**:
    - **Action**: Click the button.
    - **Check**: Does the UI update with the hardcoded data?
    - **Success Criteria**: The signal travels from UI -> Logic -> State -> UI without error.

## Example Output
- `tradeStore.ts`: Added `placeOrder()` which just console logs "Order Placed".
- `TradePanel.tsx`: Added a button `<button onClick={placeOrder}>Click Me</button>`.
- **Verification**: Clicked button, looked at Console -> Saw "Order Placed". **SUCCESS**.
